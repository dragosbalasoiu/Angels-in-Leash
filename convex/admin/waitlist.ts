import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { notFound, optionalText } from "../lib/validate";
import { buyerProfile, matchPuppy, puppyLevel } from "../shared/match";
import { sexPrefV, sexV, waitlistStatusV, type WaitlistStatus } from "../shared/validators";
import { dogSummary } from "./helpers";

function conflict(message: string): never {
  throw new ConvexError({ code: "CONFLICT", message });
}

async function getEntry(ctx: QueryCtx, id: Id<"waitlist">): Promise<Doc<"waitlist">> {
  const entry = await ctx.db.get("waitlist", id);
  if (!entry) notFound("Rezervarea");
  return entry;
}

async function entryRow(ctx: QueryCtx, entry: Doc<"waitlist">, buyerQs: Doc<"buyerQuestions">[]) {
  const [litter, puppy, user, contracts] = await Promise.all([
    entry.litter ? ctx.db.get("litters", entry.litter) : null,
    entry.puppy ? ctx.db.get("dogs", entry.puppy) : null,
    entry.user ? ctx.db.get("users", entry.user) : null,
    ctx.db.query("contracts").withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id)).take(10),
  ]);
  const contract = contracts.find((c) => c.status !== "anulat") ?? null;
  const profile = buyerProfile(
    entry.buyerAnswers ?? {},
    buyerQs.map((q) => ({ id: q._id, section: q.section, label: q.label })),
  );
  return {
    _id: entry._id,
    name: entry.guestName ?? user?.name ?? "Fără nume",
    email: entry.guestEmail ?? user?.email ?? null,
    phone: entry.guestPhone ?? user?.phone ?? null,
    city: entry.guestCity ?? user?.city ?? null,
    hasAccount: user !== null && !user.tokenIdentifier?.startsWith("import|"),
    hasOwnerUser: user !== null,
    status: entry.status,
    sexPref: entry.sexPref,
    colorPref: entry.colorPref ?? null,
    message: entry.message ?? null,
    depositPaid: entry.depositPaid,
    breederNote: entry.breederNote ?? null,
    puppySex: entry.puppySex ?? null,
    requestedAt: entry.requestedAt,
    litter: litter ? { _id: litter._id, name: litter.name } : null,
    puppy: puppy ? await dogSummary(ctx, puppy) : null,
    contractStatus: contract?.status ?? null,
    profile: profile.profile,
    profileCounts: profile.counts,
    answers: entry.answers,
    buyerAnswers: buyerQs
      .filter((q) => entry.buyerAnswers?.[q._id])
      .map((q) => {
        const letter = entry.buyerAnswers?.[q._id];
        return {
          _id: q._id,
          label: q.label,
          letter: letter ?? null,
          text: q.options.find((o) => o.key === letter)?.text ?? "",
        };
      }),
  };
}

export type WaitlistRow = Awaited<ReturnType<typeof entryRow>>;

async function allBuyerQuestions(ctx: QueryCtx) {
  return await ctx.db.query("buyerQuestions").withIndex("by_position").take(100);
}

/** Reservations filtered by status and litter, newest first. */
export const list = query({
  args: {
    status: v.optional(waitlistStatusV),
    litter: v.optional(v.id("litters")),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const { status, litter } = args;
    const entries = litter
      ? await ctx.db.query("waitlist").withIndex("by_litter", (q) => q.eq("litter", litter)).take(300)
      : status
        ? await ctx.db.query("waitlist").withIndex("by_status", (q) => q.eq("status", status)).take(300)
        : await ctx.db.query("waitlist").order("desc").take(300);
    const filtered = entries.filter((e) => !status || e.status === status);
    const buyerQs = await allBuyerQuestions(ctx);
    const rows = await Promise.all(filtered.map((e) => entryRow(ctx, e, buyerQs)));
    return rows.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  },
});

/** Litter choices and per-status counts for the filters. */
export const filters = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const litters = await ctx.db.query("litters").withIndex("by_birthDate").order("desc").take(100);
    return {
      litters: litters.map((l) => ({ _id: l._id, name: l.name, status: l.status })),
    };
  },
});

/** Reservation made by the breeder for an owner who never filled in the waitlist form. */
export const createForOwner = mutation({
  args: {
    owner: v.id("users"),
    litter: v.optional(v.id("litters")),
    sexPref: sexPrefV,
    colorPref: v.optional(v.string()),
    breederNote: v.optional(v.string()),
    depositPaid: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const owner = await ctx.db.get("users", args.owner);
    if (!owner || owner.role !== "owner") notFound("Proprietarul");
    if (args.litter && !(await ctx.db.get("litters", args.litter))) notFound("Fătarea");
    return await ctx.db.insert("waitlist", {
      user: owner._id,
      litter: args.litter,
      sexPref: args.sexPref,
      colorPref: optionalText(args.colorPref, 80),
      breederNote: optionalText(args.breederNote, 3000),
      status: "confirmat",
      depositPaid: args.depositPaid ?? false,
      answers: [],
      requestedAt: new Date().toISOString(),
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("waitlist"),
    breederNote: v.optional(v.string()),
    depositPaid: v.optional(v.boolean()),
    puppySex: v.optional(v.union(sexV, v.null())),
    litter: v.optional(v.union(v.id("litters"), v.null())),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const entry = await getEntry(ctx, args.id);
    if (entry.status === "arhivat") conflict("Rezervarea este arhivată.");
    const patch: Partial<Doc<"waitlist">> = {};
    if (args.breederNote !== undefined) patch.breederNote = optionalText(args.breederNote, 3000);
    if (args.depositPaid !== undefined) patch.depositPaid = args.depositPaid;
    if (args.puppySex !== undefined) patch.puppySex = args.puppySex ?? undefined;
    if (args.litter !== undefined) {
      if (entry.puppy) conflict("Scoate mai întâi puiul alocat.");
      patch.litter = args.litter ?? undefined;
    }
    await ctx.db.patch("waitlist", entry._id, patch);
    return null;
  },
});

/** Puppy goes back to available when it leaves a reservation. */
async function releasePuppy(ctx: MutationCtx, entry: Doc<"waitlist">) {
  if (!entry.puppy) return;
  const puppy = await ctx.db.get("dogs", entry.puppy);
  if (puppy && puppy.status === "rezervat") {
    await ctx.db.patch("dogs", puppy._id, {
      status: "disponibil",
      ...(entry.user && puppy.owner === entry.user ? { owner: undefined } : {}),
    });
  }
}

const MANUAL_STATUSES: WaitlistStatus[] = ["in_asteptare", "confirmat", "anulat"];

/** Manual status change. Allocation and archiving have their own actions. */
export const setStatus = mutation({
  args: { id: v.id("waitlist"), status: waitlistStatusV },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const entry = await getEntry(ctx, args.id);
    if (entry.status === "arhivat") conflict("Rezervarea arhivată nu mai poate fi modificată.");
    if (!MANUAL_STATUSES.includes(args.status)) {
      conflict("Folosește „Alocă pui” sau „Arhivează” pentru această stare.");
    }
    await releasePuppy(ctx, entry);
    await ctx.db.patch("waitlist", entry._id, { status: args.status, puppy: undefined });
    return null;
  },
});

export const allocate = mutation({
  args: { id: v.id("waitlist"), puppy: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const entry = await getEntry(ctx, args.id);
    if (entry.status === "arhivat" || entry.status === "anulat") {
      conflict("Rezervarea nu este activă.");
    }
    const puppy = await ctx.db.get("dogs", args.puppy);
    if (!puppy || puppy.kind !== "pui") notFound("Puiul");
    if (entry.puppy === puppy._id) return null;
    const taken = await ctx.db
      .query("waitlist")
      .withIndex("by_puppy", (q) => q.eq("puppy", puppy._id))
      .take(10);
    if (taken.some((e) => e._id !== entry._id && e.status !== "anulat")) {
      conflict("Puiul este deja alocat altei rezervări.");
    }
    if (puppy.status !== "disponibil") conflict("Puiul nu este disponibil.");

    await releasePuppy(ctx, entry);
    await ctx.db.patch("dogs", puppy._id, {
      status: "rezervat",
      ...(entry.user ? { owner: entry.user } : {}),
    });
    await ctx.db.patch("waitlist", entry._id, {
      puppy: puppy._id,
      puppySex: puppy.sex,
      litter: puppy.litter ?? entry.litter,
      status: "alocat",
    });

    const user = entry.user ? await ctx.db.get("users", entry.user) : null;
    const ownerEmail = (entry.guestEmail ?? user?.email)?.trim().toLowerCase();
    if (ownerEmail) {
      await ctx.scheduler.runAfter(0, internal.emails.notifyPuppyAssigned, {
        puppyId: puppy._id,
        puppyName: puppy.callName ?? puppy.name,
        ownerEmail,
        ownerName: entry.guestName ?? user?.name ?? undefined,
      });
    }
    return null;
  },
});

export const unallocate = mutation({
  args: { id: v.id("waitlist") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const entry = await getEntry(ctx, args.id);
    if (entry.status === "arhivat") conflict("Rezervarea este arhivată.");
    await releasePuppy(ctx, entry);
    await ctx.db.patch("waitlist", entry._id, { puppy: undefined, status: "confirmat" });
    return null;
  },
});

/** Owner account for the buyer: the linked user, else one matched or created by email. */
async function ownerFor(ctx: MutationCtx, entry: Doc<"waitlist">): Promise<Id<"users">> {
  if (entry.user) return entry.user;
  const email = entry.guestEmail?.trim().toLowerCase();
  if (!email) conflict("Rezervarea nu are email, nu se poate crea proprietarul.");
  const existing = await ctx.db.query("users").withIndex("by_email", (q) => q.eq("email", email)).first();
  if (existing) return existing._id;
  // Placeholder account, claimed when the buyer first signs in with this email.
  return await ctx.db.insert("users", {
    tokenIdentifier: `import|waitlist-${entry._id}`,
    name: entry.guestName,
    email,
    phone: entry.guestPhone,
    city: entry.guestCity,
    role: "owner",
  });
}

/** Links or creates an owner account for a confirmed/allocated reservation without losing reservation data. */
export const convertToOwner = mutation({
  args: { id: v.id("waitlist") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const entry = await getEntry(ctx, args.id);
    if (entry.status !== "confirmat" && entry.status !== "alocat") {
      conflict("Doar rezervările confirmate sau cu pui alocat pot fi transformate în cont de proprietar.");
    }
    const ownerId = await ownerFor(ctx, entry);
    const owner = await ctx.db.get("users", ownerId);
    if (owner) {
      const patch: Partial<Doc<"users">> = {};
      if (!owner.name && entry.guestName) patch.name = entry.guestName;
      if (!owner.phone && entry.guestPhone) patch.phone = entry.guestPhone;
      if (!owner.city && entry.guestCity) patch.city = entry.guestCity;
      if (Object.keys(patch).length > 0) await ctx.db.patch("users", ownerId, patch);
    }
    if (entry.user !== ownerId) {
      await ctx.db.patch("waitlist", entry._id, { user: ownerId });
    }
    if (entry.puppy) {
      const puppy = await ctx.db.get("dogs", entry.puppy);
      if (puppy && !puppy.owner) {
        await ctx.db.patch("dogs", puppy._id, { owner: ownerId });
      }
    }
    return ownerId;
  },
});

/**
 * Handover: the reservation becomes archived, the puppy goes to its owner. Not reversible.
 */
export const archive = mutation({
  args: { id: v.id("waitlist") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const entry = await getEntry(ctx, args.id);
    if (entry.status === "arhivat") return null;
    if (!entry.puppy) conflict("Alocă mai întâi un pui.");
    const puppy = await ctx.db.get("dogs", entry.puppy);
    if (!puppy) notFound("Puiul");
    const owner = await ownerFor(ctx, entry);
    await ctx.db.patch("dogs", puppy._id, { status: "vandut", owner });
    await ctx.db.patch("waitlist", entry._id, { status: "arhivat", user: owner });
    return null;
  },
});

/** Deletes a request that never got a puppy (spam, duplicates). */
export const remove = mutation({
  args: { id: v.id("waitlist") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const entry = await getEntry(ctx, args.id);
    if (entry.puppy || entry.status === "arhivat") {
      conflict("Doar cererile fără pui alocat pot fi șterse. Anulează rezervarea în schimb.");
    }
    const linked = await Promise.all([
      ctx.db.query("contracts").withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id)).first(),
      ctx.db.query("financeEntries").withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id)).first(),
    ]);
    if (linked.some(Boolean)) conflict("Rezervarea are contract sau plăți. Anuleaz-o în schimb.");
    const prices = await ctx.db.query("buyerFinance").withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id)).take(5);
    for (const p of prices) await ctx.db.delete("buyerFinance", p._id);
    await ctx.db.delete("waitlist", entry._id);
    return null;
  },
});

/** Ranked puppy suggestions for one reservation, with compatibility percent. */
export const suggestions = query({
  args: { id: v.id("waitlist") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "waitlist");
    const entry = await getEntry(ctx, args.id);
    const buyerQs = await allBuyerQuestions(ctx);
    const profile = buyerProfile(
      entry.buyerAnswers ?? {},
      buyerQs.map((q) => ({ id: q._id, section: q.section, label: q.label })),
    );

    let puppies: Doc<"dogs">[] = [];
    if (entry.litter) {
      const litterId = entry.litter;
      puppies = await ctx.db.query("dogs").withIndex("by_litter", (q) => q.eq("litter", litterId)).take(40);
    }
    const candidates = puppies.filter(
      (p) =>
        p.kind === "pui" &&
        (p._id === entry.puppy || p.status === "disponibil") &&
        (entry.sexPref === "oricare" || p.sex === entry.sexPref),
    );

    const rows = await Promise.all(
      candidates.map(async (p) => {
        const result = await ctx.db
          .query("temperamentResults")
          .withIndex("by_puppy", (q) => q.eq("puppy", p._id))
          .order("desc")
          .first();
        const scores = result ? Object.values(result.scores) : [];
        return {
          puppy: await dogSummary(ctx, p),
          allocatedHere: p._id === entry.puppy,
          level: puppyLevel(scores),
          match: matchPuppy(profile, scores),
        };
      }),
    );
    const rank = (r: (typeof rows)[number]) =>
      r.match === null ? -1 : r.match.excluded ? -2 : r.match.percent;
    return {
      profile: profile.profile,
      family: profile.family,
      environment: profile.environment,
      counts: profile.counts,
      rows: rows.sort((a, b) => rank(b) - rank(a)),
    };
  },
});

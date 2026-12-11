import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { ownerReservations } from "../lib/owners";
import { notFound, optionalText, requireText } from "../lib/validate";
import { reservationFinance } from "./finance";
import { dogSummary } from "./helpers";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanEmail(raw: string): string {
  const email = raw.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "Adresa de email nu este validă." });
  }
  return email;
}

async function emailTaken(ctx: QueryCtx, email: string, except?: Doc<"users">["_id"]) {
  const rows = await ctx.db.query("users").withIndex("by_email", (q) => q.eq("email", email)).take(5);
  return rows.some((r) => r._id !== except);
}

async function ownerCard(ctx: QueryCtx, user: Doc<"users">) {
  const [allDogs, reservations] = await Promise.all([
    ctx.db.query("dogs").withIndex("by_owner", (q) => q.eq("owner", user._id)).take(30),
    ownerReservations(ctx, user),
  ]);
  const dogs = allDogs.filter((d) => d.kind !== "extern");
  const externalDogs = allDogs.filter((d) => d.kind === "extern");
  const externalPets = await Promise.all(
    externalDogs.map(async (d) => {
      const [health, weights, heats] = await Promise.all([
        ctx.db.query("healthEvents").withIndex("by_dog_and_date", (q) => q.eq("dog", d._id)).take(200),
        ctx.db.query("weightLogs").withIndex("by_dog_and_date", (q) => q.eq("dog", d._id)).take(200),
        ctx.db.query("heatCycles").withIndex("by_dog_and_startDate", (q) => q.eq("dog", d._id)).take(50),
      ]);
      return {
        _id: d._id,
        name: d.name,
        speciesBreed: d.speciesBreed ?? null,
        sex: d.sex,
        birthDate: d.birthDate ?? null,
        healthCount: health.length,
        weightCount: weights.length,
        heatCount: heats.length,
      };
    }),
  );
  const finances = await Promise.all(reservations.map((r) => reservationFinance(ctx, r)));
  const total = finances.reduce((s, f) => s + (f.total ?? 0), 0);
  const paid = finances.reduce((s, f) => s + f.paid, 0);
  const balance = finances.reduce((s, f) => s + (f.balance ?? 0), 0);
  const confirmedReservationCount = reservations.filter(
    (r) => r.status === "confirmat" || r.status === "alocat",
  ).length;
  const litterIds = [
    ...new Set([
      ...dogs.flatMap((d) => (d.litter ? [d.litter] : [])),
      ...reservations.flatMap((r) => (r.litter ? [r.litter] : [])),
    ]),
  ];
  return {
    _id: user._id,
    name: user.name ?? null,
    email: user.email ?? null,
    phone: user.phone ?? null,
    city: user.city ?? null,
    mapsUrl: user.mapsUrl ?? null,
    // Placeholder accounts become real the first time the owner signs in with this email.
    hasAccount: !user.tokenIdentifier?.startsWith("import|"),
    dogs: await Promise.all(dogs.map((d) => dogSummary(ctx, d))),
    externalPets,
    reservationCount: reservations.length,
    confirmedReservationCount,
    litterIds,
    finance: { total, paid, balance, hasPrice: finances.some((f) => f.total !== null) },
  };
}

export type OwnerCard = Awaited<ReturnType<typeof ownerCard>>;

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "ownerPortal");
    const owners = await ctx.db.query("users").withIndex("by_role", (q) => q.eq("role", "owner")).take(300);
    const cards = await Promise.all(owners.map((u) => ownerCard(ctx, u)));
    return cards.sort((a, b) => (a.name ?? a.email ?? "").localeCompare(b.name ?? b.email ?? "", "ro"));
  },
});

const ownerArgs = {
  name: v.string(),
  email: v.string(),
  phone: v.optional(v.string()),
  city: v.optional(v.string()),
  mapsUrl: v.optional(v.string()),
};

function cleanMapsUrl(raw: string | undefined): string | undefined {
  const val = optionalText(raw, 500);
  if (!val) return undefined;
  if (/^https?:\/\//i.test(val)) return val;
  // Plain address text is allowed too (used to build Maps/Waze links).
  if (/^(javascript|data|vbscript):/i.test(val)) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "Adresa Maps nu este validă." });
  }
  return val;
}

/** Adds an owner by email. They claim the account the first time they sign in with that email. */
export const create = mutation({
  args: ownerArgs,
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "ownerPortal");
    const email = cleanEmail(args.email);
    if (await emailTaken(ctx, email)) {
      throw new ConvexError({ code: "CONFLICT", message: "Există deja un cont cu acest email." });
    }
    return await ctx.db.insert("users", {
      tokenIdentifier: `import|manual-${crypto.randomUUID()}`,
      name: requireText(args.name, "Numele", 120),
      email,
      phone: optionalText(args.phone, 40),
      city: optionalText(args.city, 80),
      mapsUrl: cleanMapsUrl(args.mapsUrl),
      role: "owner",
    });
  },
});

export const update = mutation({
  args: { id: v.id("users"), ...ownerArgs },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "ownerPortal");
    const user = await ctx.db.get("users", args.id);
    if (!user || user.role !== "owner") notFound("Proprietarul");
    const email = cleanEmail(args.email);
    const hasAccount = !user.tokenIdentifier?.startsWith("import|");
    // A signed-in owner's email comes from their login; changing it here would break the match.
    if (hasAccount && email !== user.email) {
      throw new ConvexError({ code: "CONFLICT", message: "Emailul unui cont activ nu se poate schimba." });
    }
    if (email !== user.email && (await emailTaken(ctx, email, user._id))) {
      throw new ConvexError({ code: "CONFLICT", message: "Există deja un cont cu acest email." });
    }
    await ctx.db.patch("users", user._id, {
      name: requireText(args.name, "Numele", 120),
      email,
      phone: optionalText(args.phone, 40),
      city: optionalText(args.city, 80),
      mapsUrl: cleanMapsUrl(args.mapsUrl),
    });
    return null;
  },
});

/** Deletes an owner account that has no allocated dogs; unlinks any waitlist entries. */
export const remove = mutation({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "ownerPortal");
    const user = await ctx.db.get("users", args.id);
    if (!user || user.role !== "owner") notFound("Proprietarul");

    const ownedDogs = await ctx.db.query("dogs").withIndex("by_owner", (q) => q.eq("owner", user._id)).take(40);
    if (ownedDogs.some((d) => d.kind !== "extern")) {
      throw new ConvexError({
        code: "CONFLICT",
        message: "Proprietarul are câini alocați. Scoate câinii înainte de a șterge contul.",
      });
    }

    const reservations = await ownerReservations(ctx, user);
    for (const r of reservations) {
      if (r.user === user._id) {
        await ctx.db.patch("waitlist", r._id, { user: undefined });
      }
    }

    for (const ext of ownedDogs.filter((d) => d.kind === "extern")) {
      const [health, weights, heats] = await Promise.all([
        ctx.db.query("healthEvents").withIndex("by_dog_and_date", (q) => q.eq("dog", ext._id)).take(500),
        ctx.db.query("weightLogs").withIndex("by_dog_and_date", (q) => q.eq("dog", ext._id)).take(1000),
        ctx.db.query("heatCycles").withIndex("by_dog_and_startDate", (q) => q.eq("dog", ext._id)).take(200),
      ]);
      for (const row of health) await ctx.db.delete("healthEvents", row._id);
      for (const row of weights) await ctx.db.delete("weightLogs", row._id);
      for (const row of heats) await ctx.db.delete("heatCycles", row._id);
      await ctx.db.delete("dogs", ext._id);
    }

    await ctx.db.delete("users", user._id);
    return null;
  },
});

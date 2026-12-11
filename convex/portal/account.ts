import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { contractView } from "../lib/contracts";
import { reservationFinance } from "../admin/finance";
import { getViewer, requireUser } from "../lib/auth";
import { ownerReservations, ownsReservation } from "../lib/owners";
import { optionalText, requireText } from "../lib/validate";

/** Statuses the owner may still withdraw from themselves. */
const CANCELLABLE = new Set(["in_asteptare", "confirmat"]);

export const reservations = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const entries = await ownerReservations(ctx, viewer);
    const rows = await Promise.all(
      entries.map(async (entry) => {
        const [litter, puppy, contract, finance] = await Promise.all([
          entry.litter ? ctx.db.get("litters", entry.litter) : null,
          entry.puppy ? ctx.db.get("dogs", entry.puppy) : null,
          ctx.db.query("contracts").withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id)).first(),
          reservationFinance(ctx, entry),
        ]);
        return {
          _id: entry._id,
          status: entry.status,
          sexPref: entry.sexPref,
          requestedAt: entry.requestedAt,
          depositPaid: entry.depositPaid,
          message: entry.message ?? null,
          litter: litter
            ? { name: litter.name, birthDate: litter.birthDate ?? null, expectedDate: litter.expectedDate ?? null }
            : null,
          puppy: puppy ? { name: puppy.name, callName: puppy.callName ?? null, sex: puppy.sex } : null,
          contract: contract && contract.status !== "anulat" ? { status: contract.status, token: contract.token } : null,
          finance: { total: finance.total, paid: finance.paid, balance: finance.balance },
          canCancel: CANCELLABLE.has(entry.status) && !entry.puppy,
        };
      }),
    );
    return rows.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  },
});

export const cancelReservation = mutation({
  args: { id: v.id("waitlist") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const entry = await ctx.db.get("waitlist", args.id);
    if (!entry || !ownsReservation(user, entry)) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Rezervarea nu există." });
    }
    if (!CANCELLABLE.has(entry.status) || entry.puppy) {
      throw new ConvexError({
        code: "CONFLICT",
        message: "Rezervarea are deja un pui alocat. Scrie-ne pe pagina de contact ca să o anulăm.",
      });
    }
    await ctx.db.patch("waitlist", entry._id, { status: "anulat" });
    return null;
  },
});

// ---------------------------------------------------------------- account

export const profile = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    return {
      name: user.name ?? null,
      email: user.email ?? null,
      phone: user.phone ?? null,
      city: user.city ?? null,
      role: user.role ?? "owner",
    };
  },
});

export const updateProfile = mutation({
  args: { name: v.string(), phone: v.optional(v.string()), city: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch("users", user._id, {
      name: requireText(args.name, "Numele", 120),
      phone: optionalText(args.phone, 40),
      city: optionalText(args.city, 80),
    });
    return null;
  },
});

/** Everything stored about the signed-in user, for a JSON download (GDPR art. 15/20). */
export const exportData = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const [dogs, reservations, contractsByUser] = await Promise.all([
      ctx.db.query("dogs").withIndex("by_owner", (q) => q.eq("owner", user._id)).take(30),
      ownerReservations(ctx, user),
      ctx.db.query("contracts").withIndex("by_user", (q) => q.eq("user", user._id)).take(50),
    ]);
    const dogRecords = await Promise.all(
      dogs.map(async (d) => {
        const [weights, health, heat] = await Promise.all([
          ctx.db.query("weightLogs").withIndex("by_dog_and_date", (q) => q.eq("dog", d._id)).take(1000),
          ctx.db.query("healthEvents").withIndex("by_dog_and_date", (q) => q.eq("dog", d._id)).take(300),
          ctx.db.query("heatCycles").withIndex("by_dog_and_startDate", (q) => q.eq("dog", d._id)).take(100),
        ]);
        return {
          name: d.name,
          callName: d.callName ?? null,
          sex: d.sex,
          birthDate: d.birthDate ?? null,
          microchip: d.microchip ?? null,
          registrationNo: d.registrationNo ?? null,
          weights: weights.map((w) => ({ date: w.date, weightG: w.weightG, notes: w.notes ?? null })),
          health: health.map((h) => ({ date: h.date, type: h.type, title: h.title, done: h.done, notes: h.notes ?? null })),
          heat: heat.map((c) => ({ startDate: c.startDate, endDate: c.endDate ?? null, notes: c.notes ?? null })),
        };
      }),
    );
    const kennel = (await ctx.db.query("kennel").first())?.name ?? "Canisa";
    const contracts = await Promise.all(contractsByUser.map((c) => contractView(c, kennel)));
    return {
      exportedAt: new Date().toISOString(),
      account: { name: user.name ?? null, email: user.email ?? null, phone: user.phone ?? null, city: user.city ?? null },
      dogs: dogRecords,
      reservations: reservations.map((r) => ({
        requestedAt: r.requestedAt,
        status: r.status,
        sexPref: r.sexPref,
        name: r.guestName ?? null,
        email: r.guestEmail ?? null,
        phone: r.guestPhone ?? null,
        city: r.guestCity ?? null,
        message: r.message ?? null,
        answers: r.answers,
      })),
      contracts: contracts.map((c) => ({ status: c.status, sentAt: c.sentAt, signedAt: c.signedAt, price: c.price })),
    };
  },
});

/**
 * Deletes the owner's account. Dogs and signed contracts stay in the breeder's
 * records (legal obligation) but are detached; open reservations are withdrawn
 * and their contact details erased.
 */
export const deleteAccount = mutation({
  args: { confirm: v.literal("STERGE") },
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    if (user.role === "breeder") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Contul crescătorului nu se poate șterge de aici." });
    }
    const [dogs, reservations, contracts] = await Promise.all([
      ctx.db.query("dogs").withIndex("by_owner", (q) => q.eq("owner", user._id)).take(30),
      ownerReservations(ctx, user),
      ctx.db.query("contracts").withIndex("by_user", (q) => q.eq("user", user._id)).take(50),
    ]);
    for (const d of dogs) await ctx.db.patch("dogs", d._id, { owner: undefined });
    for (const c of contracts) await ctx.db.patch("contracts", c._id, { user: undefined });
    for (const r of reservations) {
      const open = CANCELLABLE.has(r.status) && !r.puppy;
      await ctx.db.patch("waitlist", r._id, {
        user: undefined,
        ...(open
          ? { status: "anulat" as const, guestEmail: undefined, guestPhone: undefined, guestCity: undefined, message: undefined }
          : {}),
      });
    }
    await ctx.db.delete("users", user._id);
    return null;
  },
});

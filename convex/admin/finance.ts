import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { notFound, optionalText, requireAmount, requireDay } from "../lib/validate";
import { balanceOf, categoryMatchesType, costPerPuppyOf, reservationPrice, totalsByLitter, totalsOf } from "../shared/finance";
import { financeCategoryV, financeTypeV } from "../shared/validators";

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

const MAX_ENTRIES = 2000;

/** Total, paid and balance for one reservation, from its price sources and income entries. */
export async function reservationFinance(ctx: QueryCtx, entry: Doc<"waitlist">) {
  const [agreed, contracts, payments, litter, puppy] = await Promise.all([
    ctx.db.query("buyerFinance").withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id)).first(),
    ctx.db.query("contracts").withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id)).take(10),
    ctx.db.query("financeEntries").withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id)).take(100),
    entry.litter ? ctx.db.get("litters", entry.litter) : null,
    entry.puppy ? ctx.db.get("dogs", entry.puppy) : null,
  ]);
  const puppyPrice = puppy
    ? ((await ctx.db.query("puppyFinance").withIndex("by_puppy", (q) => q.eq("puppy", puppy._id)).first())?.price ?? puppy.price)
    : null;
  const contract = contracts.find((c) => c.status === "semnat") ?? contracts.find((c) => c.status === "trimis");
  const price = reservationPrice({
    agreed: agreed?.price,
    contract: contract?.price,
    puppy: puppyPrice,
    litter: litter?.price,
  });
  return {
    priceSource: price?.source ?? null,
    agreedPrice: agreed?.price ?? null,
    litter: litter ? { _id: litter._id, name: litter.name } : null,
    payments: payments
      .filter((p) => p.type === "incasare")
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((p) => ({ _id: p._id, amount: p.amount, date: p.date, category: p.category, description: p.description ?? null })),
    ...balanceOf(price?.price ?? null, payments),
  };
}

async function reservationName(ctx: QueryCtx, entry: Doc<"waitlist">) {
  const user = entry.user ? await ctx.db.get("users", entry.user) : null;
  return {
    name: entry.guestName ?? user?.name ?? "Fără nume",
    email: entry.guestEmail ?? user?.email ?? null,
  };
}

const FINANCE_STATUSES = ["confirmat", "alocat", "arhivat", "in_asteptare"] as const;

/** Every non-cancelled reservation with its money situation, open balances first. */
export const reservations = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "finance");
    const groups = await Promise.all(
      FINANCE_STATUSES.map((s) => ctx.db.query("waitlist").withIndex("by_status", (q) => q.eq("status", s)).take(300)),
    );
    const rows = await Promise.all(
      groups.flat().map(async (e) => ({
        _id: e._id,
        status: e.status,
        requestedAt: e.requestedAt,
        ...(await reservationName(ctx, e)),
        ...(await reservationFinance(ctx, e)),
      })),
    );
    // Hide pure inquiries that have no price and no money moved yet.
    const relevant = rows.filter((r) => r.total !== null || r.paid > 0 || r.status !== "in_asteptare");
    const rank = (r: (typeof relevant)[number]) => (r.balance === null ? 1 : r.settled ? 2 : 0);
    return relevant.sort((a, b) => rank(a) - rank(b) || b.requestedAt.localeCompare(a.requestedAt));
  },
});

/** Ledger entries, overall totals and profit per litter. Filters apply to the list and totals. */
export const overview = query({
  args: {
    litter: v.optional(v.id("litters")),
    // Only entries not tied to any litter (general costs).
    generalOnly: v.optional(v.boolean()),
    type: v.optional(financeTypeV),
    year: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "finance");
    const { litter, generalOnly, type, year } = args;
    const [all, litters] = await Promise.all([
      ctx.db.query("financeEntries").withIndex("by_date").order("desc").take(MAX_ENTRIES),
      ctx.db.query("litters").withIndex("by_birthDate").order("desc").take(100),
    ]);
    const filtered = all.filter(
      (e) =>
        (!litter || e.litter === litter) &&
        (!generalOnly || !e.litter) &&
        (!type || e.type === type) &&
        (!year || e.date.startsWith(year)),
    );

    const litterName = new Map(litters.map((l) => [l._id, l.name]));
    const waitlistIds = [...new Set(filtered.slice(0, 300).flatMap((e) => (e.waitlist ? [e.waitlist] : [])))];
    const waitlists = await Promise.all(waitlistIds.map((id) => ctx.db.get("waitlist", id)));
    const names = await Promise.all(
      waitlists.map(async (w) => (w ? ([w._id, (await reservationName(ctx, w)).name] as const) : null)),
    );
    const buyerName = new Map<Id<"waitlist">, string>(names.filter((n) => n !== null));

    const byLitter = totalsByLitter(all.filter((e) => !year || e.date.startsWith(year)));
    const activeLitters = litters.filter((l) => byLitter.has(l._id));
    const perLitter = await Promise.all(
      activeLitters.map(async (l) => {
        const t = byLitter.get(l._id)!;
        const puppies = await ctx.db
          .query("dogs")
          .withIndex("by_litter", (q) => q.eq("litter", l._id))
          .take(40);
        const puppyCount = puppies.length > 0 ? puppies.length : (l.males ?? 0) + (l.females ?? 0);
        return {
          _id: l._id,
          name: l.name,
          birthDate: l.birthDate ?? null,
          puppyCount,
          costPerPuppy: costPerPuppyOf(t.expenses, puppyCount),
          ...t,
        };
      }),
    );
    const unassigned = byLitter.get(null) ?? null;
    const years = [...new Set(all.map((e) => e.date.slice(0, 4)))].sort().reverse();

    return {
      totals: totalsOf(filtered),
      count: filtered.length,
      truncated: all.length === MAX_ENTRIES,
      years,
      perLitter,
      unassigned,
      entries: filtered.slice(0, 300).map((e) => ({
        _id: e._id,
        type: e.type,
        amount: e.amount,
        date: e.date,
        category: e.category,
        description: e.description ?? null,
        litter: e.litter ?? null,
        litterName: e.litter ? (litterName.get(e.litter) ?? null) : null,
        waitlist: e.waitlist ?? null,
        buyerName: e.waitlist ? (buyerName.get(e.waitlist) ?? null) : null,
      })),
    };
  },
});

/** Litters and reservations the entry form can link to. */
export const formOptions = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "finance");
    const [litters, ...groups] = await Promise.all([
      ctx.db.query("litters").withIndex("by_birthDate").order("desc").take(100),
      ...FINANCE_STATUSES.map((s) => ctx.db.query("waitlist").withIndex("by_status", (q) => q.eq("status", s)).take(300)),
    ]);
    const reservations = await Promise.all(
      groups.flat().map(async (e) => ({ _id: e._id, litter: e.litter ?? null, ...(await reservationName(ctx, e)) })),
    );
    return {
      litters: litters.map((l) => ({ _id: l._id, name: l.name })),
      reservations: reservations.sort((a, b) => a.name.localeCompare(b.name, "ro")),
    };
  },
});

const entryArgs = {
  type: financeTypeV,
  amount: v.number(),
  date: v.string(),
  category: financeCategoryV,
  description: v.optional(v.string()),
  litter: v.optional(v.id("litters")),
  waitlist: v.optional(v.id("waitlist")),
};

type EntryInput = {
  type: Doc<"financeEntries">["type"];
  amount: number;
  date: string;
  category: Doc<"financeEntries">["category"];
  description?: string;
  litter?: Id<"litters">;
  waitlist?: Id<"waitlist">;
};

async function cleanEntry(ctx: QueryCtx, args: EntryInput) {
  const amount = requireAmount(args.amount, "Suma");
  if (amount === 0) bad("Suma trebuie să fie mai mare decât zero.");
  if (!categoryMatchesType(args.type, args.category)) bad("Categoria nu se potrivește cu tipul.");
  if (args.waitlist && args.type !== "incasare") bad("Doar încasările se pot lega de o rezervare.");
  let litter = args.litter;
  if (args.waitlist) {
    const w = await ctx.db.get("waitlist", args.waitlist);
    if (!w) notFound("Rezervarea");
    litter = litter ?? w.litter;
  }
  if (litter && !(await ctx.db.get("litters", litter))) notFound("Fătarea");
  return {
    type: args.type,
    amount,
    date: requireDay(args.date),
    category: args.category,
    description: optionalText(args.description, 300),
    litter,
    waitlist: args.waitlist,
  };
}

export const addEntry = mutation({
  args: entryArgs,
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "finance");
    return await ctx.db.insert("financeEntries", await cleanEntry(ctx, args));
  },
});

export const updateEntry = mutation({
  args: { id: v.id("financeEntries"), ...entryArgs },
  handler: async (ctx, { id, ...args }) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "finance");
    const existing = await ctx.db.get("financeEntries", id);
    if (!existing) notFound("Înregistrarea");
    await ctx.db.replace("financeEntries", id, await cleanEntry(ctx, args));
    return null;
  },
});

export const removeEntry = mutation({
  args: { id: v.id("financeEntries") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "finance");
    const existing = await ctx.db.get("financeEntries", args.id);
    if (!existing) notFound("Înregistrarea");
    await ctx.db.delete("financeEntries", args.id);
    return null;
  },
});

/** Sets or clears the agreed total for a reservation (overrides contract and litter price). */
export const setAgreedPrice = mutation({
  args: { waitlist: v.id("waitlist"), price: v.union(v.number(), v.null()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "finance");
    const entry = await ctx.db.get("waitlist", args.waitlist);
    if (!entry) notFound("Rezervarea");
    const existing = await ctx.db
      .query("buyerFinance")
      .withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id))
      .take(5);
    if (args.price === null) {
      for (const row of existing) await ctx.db.delete("buyerFinance", row._id);
      return null;
    }
    const price = requireAmount(args.price, "Prețul");
    if (price === 0) bad("Prețul trebuie să fie mai mare decât zero.");
    const [first, ...rest] = existing;
    if (first) await ctx.db.patch("buyerFinance", first._id, { price });
    else await ctx.db.insert("buyerFinance", { waitlist: entry._id, price });
    for (const row of rest) await ctx.db.delete("buyerFinance", row._id);
    return null;
  },
});

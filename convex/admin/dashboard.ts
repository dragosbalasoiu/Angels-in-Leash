import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { getViewer, isBreeder, requireBreeder } from "../lib/auth";
import { getKennelConfig } from "../lib/features";
import { cyclesOf, damInterval } from "../lib/heatData";
import { requireDay } from "../lib/validate";
import { DASHBOARD_CARDS, isDashboardCard, normalizeLayout } from "../shared/dashboard";
import { totalsOf } from "../shared/finance";
import { estimatedWhelping, summarizeHeats } from "../shared/heat";
import { addDays } from "../shared/weights";
import { parentLabel } from "./helpers";

// Each card has its own query so a write only refreshes the card it affects.
// Every read is bounded; counts above the cap show as "N+".
const CAP = 50;

export const layout = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!isBreeder(user)) return null;
    const { features } = await getKennelConfig(ctx);
    return normalizeLayout(user?.dashboardLayout).filter((card) => {
      if (card === "rezervari") return features.waitlist;
      if (card === "calduri") return features.heatAndMating;
      if (card === "contracte") return features.contracts;
      if (card === "finante") return features.finance;
      return true;
    });
  },
});

export const saveLayout = mutation({
  args: { order: v.array(v.string()) },
  handler: async (ctx, args) => {
    const user = await requireBreeder(ctx);
    if (args.order.length > DASHBOARD_CARDS.length * 2) return null;
    await ctx.db.patch("users", user._id, {
      dashboardLayout: normalizeLayout(args.order.filter(isDashboardCard)),
    });
    return null;
  },
});

export const reservations = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const [pending, confirmed] = await Promise.all([
      ctx.db.query("waitlist").withIndex("by_status", (q) => q.eq("status", "in_asteptare")).order("desc").take(CAP),
      ctx.db.query("waitlist").withIndex("by_status", (q) => q.eq("status", "confirmat")).take(CAP),
    ]);
    const latest = [...pending].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt)).slice(0, 3);
    return {
      pending: pending.length,
      confirmed: confirmed.length,
      capped: pending.length === CAP || confirmed.length === CAP,
      latest: await Promise.all(
        latest.map(async (e) => {
          const user = e.user ? await ctx.db.get("users", e.user) : null;
          return { _id: e._id, name: e.guestName ?? user?.name ?? "Fără nume", requestedAt: e.requestedAt };
        }),
      ),
    };
  },
});

export const messages = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const unread = await ctx.db
      .query("contactMessages")
      .withIndex("by_read_and_sentAt", (q) => q.eq("read", false))
      .order("desc")
      .take(CAP);
    return {
      unread: unread.length,
      capped: unread.length === CAP,
      latest: unread.slice(0, 3).map((m) => ({
        _id: m._id,
        name: m.name,
        preview: m.message.slice(0, 90),
        sentAt: m.sentAt,
      })),
    };
  },
});

/** Unfinished health events up to two weeks ahead, overdue first. */
export const health = query({
  args: { today: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const today = requireDay(args.today);
    const horizon = addDays(today, 14);
    const rawEvents = await ctx.db
      .query("healthEvents")
      .withIndex("by_done_and_date", (q) => q.eq("done", false).lte("date", horizon))
      .take(CAP);
    const dogDocs = await Promise.all([...new Set(rawEvents.map((e) => e.dog))].map((id) => ctx.db.get("dogs", id)));
    const externIds = new Set(dogDocs.filter((d) => d?.kind === "extern").map((d) => d!._id));
    const events = rawEvents.filter((e) => !externIds.has(e.dog));
    // Same event on the same day for several dogs becomes one row.
    const groups = new Map<string, typeof events>();
    for (const e of events) {
      const key = `${e.date}|${e.type}|${e.title}`;
      groups.set(key, [...(groups.get(key) ?? []), e]);
    }
    const shown = [...groups.values()].slice(0, 5);
    return {
      overdue: events.filter((e) => e.date < today).length,
      upcoming: events.filter((e) => e.date >= today).length,
      capped: events.length === CAP,
      items: await Promise.all(
        shown.map(async (group) => {
          const first = group[0];
          const dogs = await Promise.all(group.map((e) => ctx.db.get("dogs", e.dog)));
          const litterIds = new Set(dogs.map((d) => d?.litter));
          const litterId = dogs.length > 0 && litterIds.size === 1 ? dogs[0]?.litter : undefined;
          const litter = litterId ? await ctx.db.get("litters", litterId) : null;
          const litterPuppies = litterId
            ? await ctx.db.query("dogs").withIndex("by_litter", (q) => q.eq("litter", litterId)).take(40)
            : [];
          const names = dogs.map((d) => (d ? (d.callName ?? d.name) : "Câine șters"));
          // Only a full litter is shown by its name; otherwise list the dogs.
          const wholeLitter = !!litter && group.length > 1 && group.length >= litterPuppies.length;
          const dogName = wholeLitter ? `Cuib ${litter.name}` : names.join(", ");
          return {
            _id: first._id,
            title: first.title,
            type: first.type,
            date: first.date,
            dogId: first.dog,
            litterId: wholeLitter ? (litterId ?? null) : null,
            dogName,
          };
        }),
      ),
    };
  },
});

/** Next estimated heats of active females and due dates of mated cycles. */
export const heats = query({
  args: { today: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const today = requireDay(args.today);
    const breeders = await ctx.db
      .query("dogs")
      .withIndex("by_kind_and_isPublic", (q) => q.eq("kind", "reproducator"))
      .take(200);
    const females = breeders.filter((d) => d.sex === "femela" && d.status === "activ");
    const rows = await Promise.all(
      females.map(async (dog) => {
        const [cycles, damAvg] = await Promise.all([cyclesOf(ctx, dog._id), damInterval(ctx, dog)]);
        const summary = summarizeHeats(cycles, damAvg, dog.birthDate);
        // A recent mated cycle means a pregnancy to watch rather than a heat.
        const mated = cycles.find((c) => c.mated);
        const due = mated ? estimatedWhelping(mated) : null;
        const nextHeat = summary.next.find((d) => d >= addDays(today, -30)) ?? null;
        const current = cycles.find((c) => c.startDate <= today);
        // Without an end date the heat is assumed to last at most 28 days.
        const inHeat =
          !!current && (current.endDate ? current.endDate >= today : current.startDate >= addDays(today, -28));
        const soon =
          !inHeat && !!nextHeat && nextHeat >= today && nextHeat <= addDays(today, 14);
        return {
          _id: dog._id,
          name: dog.callName ?? dog.name,
          nextHeat,
          dueDate: due && due >= addDays(today, -7) ? due : null,
          heatStatus: inHeat ? ("in_calduri" as const) : soon ? ("curand" as const) : null,
          heatStart: inHeat ? current.startDate : null,
        };
      }),
    );
    const rank = (r: (typeof rows)[number]) => (r.heatStatus === "in_calduri" ? 0 : r.heatStatus === "curand" ? 1 : 2);
    return rows
      .filter((r) => r.nextHeat || r.dueDate || r.heatStatus)
      .sort((a, b) => rank(a) - rank(b) || (a.dueDate ?? a.nextHeat ?? "").localeCompare(b.dueDate ?? b.nextHeat ?? ""))
      .slice(0, 6);
  },
});

export const litters = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const recent = await ctx.db.query("litters").withIndex("by_birthDate").order("desc").take(CAP);
    const active = recent.filter((l) => l.status !== "finalizata").slice(0, 4);
    return await Promise.all(
      active.map(async (l) => {
        const puppies = await ctx.db
          .query("dogs")
          .withIndex("by_litter", (q) => q.eq("litter", l._id))
          .take(40);
        return {
          _id: l._id,
          name: l.name,
          status: l.status,
          birthDate: l.birthDate ?? null,
          expectedDate: l.expectedDate ?? null,
          damName: await parentLabel(ctx, l.dam, l.damName),
          puppies: puppies.length,
          available: puppies.filter((p) => p.status === "disponibil").length,
        };
      }),
    );
  },
});

export const contracts = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const sent = await ctx.db
      .query("contracts")
      .withIndex("by_status", (q) => q.eq("status", "trimis"))
      .order("desc")
      .take(CAP);
    return {
      awaiting: sent.length,
      capped: sent.length === CAP,
      latest: sent.slice(0, 3).map((c) => ({
        _id: c._id,
        name: c.recipientName ?? c.recipientEmail ?? "Fără nume",
        sentAt: c.sentAt,
      })),
    };
  },
});

/** Income, expenses and profit for the calendar year and month containing `today`. */
export const finance = query({
  args: { today: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const today = requireDay(args.today);
    const year = today.slice(0, 4);
    const month = today.slice(0, 7);
    const entries = await ctx.db
      .query("financeEntries")
      .withIndex("by_date", (q) => q.gte("date", `${year}-01-01`).lte("date", `${year}-12-31`))
      .take(2000);
    return {
      year,
      yearTotals: totalsOf(entries),
      monthTotals: totalsOf(entries.filter((e) => e.date.startsWith(month))),
    };
  },
});

import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { notFound, optionalText, requireAmount, requireDay, requireText } from "../lib/validate";
import { dayOfLife } from "../shared/weights";
import { litterPuppies } from "./helpers";

const MAX_WEIGHT_G = 120_000;

async function logsOf(ctx: QueryCtx, dog: Id<"dogs">) {
  return await ctx.db
    .query("weightLogs")
    .withIndex("by_dog_and_date", (q) => q.eq("dog", dog))
    .take(1000);
}

export const listForDog = query({
  args: { dogId: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    return await logsOf(ctx, args.dogId);
  },
});

export const create = mutation({
  args: { dogId: v.id("dogs"), date: v.string(), weightG: v.number(), notes: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    if (!(await ctx.db.get("dogs", args.dogId))) notFound("Câinele");
    return await ctx.db.insert("weightLogs", {
      dog: args.dogId,
      date: requireDay(args.date),
      weightG: requireAmount(args.weightG, "Greutatea", MAX_WEIGHT_G),
      notes: optionalText(args.notes, 500),
    });
  },
});

export const update = mutation({
  args: { logId: v.id("weightLogs"), date: v.string(), weightG: v.number(), notes: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    if (!(await ctx.db.get("weightLogs", args.logId))) notFound("Cântărirea");
    await ctx.db.patch("weightLogs", args.logId, {
      date: requireDay(args.date),
      weightG: requireAmount(args.weightG, "Greutatea", MAX_WEIGHT_G),
      notes: optionalText(args.notes, 500),
    });
    return null;
  },
});

export const remove = mutation({
  args: { logId: v.id("weightLogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    if (await ctx.db.get("weightLogs", args.logId)) await ctx.db.delete("weightLogs", args.logId);
    return null;
  },
});

// ---------------------------------------------------------------- litter weigh-ins

/** Every weight of every puppy in the litter. */
export const litterLogs = query({
  args: { litterId: v.id("litters") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const puppies = await litterPuppies(ctx, args.litterId);
    const logs = await Promise.all(puppies.map((p) => logsOf(ctx, p._id)));
    return logs.flat().map((l) => ({ _id: l._id, dog: l.dog, date: l.date, weightG: l.weightG }));
  },
});

async function litterDayLogs(ctx: QueryCtx, litterId: Id<"litters">, date?: string) {
  const puppies = await litterPuppies(ctx, litterId);
  const logs = await Promise.all(
    puppies.map((p) =>
      ctx.db
        .query("weightLogs")
        .withIndex("by_dog_and_date", (q) => (date ? q.eq("dog", p._id).eq("date", date) : q.eq("dog", p._id)))
        .take(1000),
    ),
  );
  return logs.flat();
}

/** Saves one weigh-in day: sets (or replaces) each puppy's weight for that date. */
export const saveDay = mutation({
  args: {
    litterId: v.id("litters"),
    date: v.string(),
    entries: v.array(v.object({ dogId: v.id("dogs"), weightG: v.union(v.number(), v.null()) })),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const date = requireDay(args.date);
    const puppies = new Set((await litterPuppies(ctx, args.litterId)).map((p) => p._id));
    for (const entry of args.entries) {
      if (!puppies.has(entry.dogId)) continue;
      const existing = await ctx.db
        .query("weightLogs")
        .withIndex("by_dog_and_date", (q) => q.eq("dog", entry.dogId).eq("date", date))
        .take(10);
      if (entry.weightG === null) {
        for (const log of existing) await ctx.db.delete("weightLogs", log._id);
        continue;
      }
      const weightG = requireAmount(entry.weightG, "Greutatea", MAX_WEIGHT_G);
      const [first, ...duplicates] = existing;
      if (first) await ctx.db.patch("weightLogs", first._id, { weightG });
      else await ctx.db.insert("weightLogs", { dog: entry.dogId, date, weightG });
      for (const dup of duplicates) await ctx.db.delete("weightLogs", dup._id);
    }
    return null;
  },
});

/** Deletes one day of weigh-ins, or every weigh-in of the litter when no date is given. */
export const removeLitterLogs = mutation({
  args: { litterId: v.id("litters"), date: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const date = args.date ? requireDay(args.date) : undefined;
    const logs = await litterDayLogs(ctx, args.litterId, date);
    for (const log of logs) await ctx.db.delete("weightLogs", log._id);
    return logs.length;
  },
});

/** Moves all weigh-ins of one day to another date. */
export const moveDay = mutation({
  args: { litterId: v.id("litters"), from: v.string(), to: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const from = requireDay(args.from);
    const to = requireDay(args.to);
    if (from === to) return 0;
    const clash = await litterDayLogs(ctx, args.litterId, to);
    if (clash.length > 0) {
      throw new ConvexError({ code: "CONFLICT", message: "Există deja cântăriri în ziua aleasă. Șterge-le sau alege altă dată." });
    }
    const logs = await litterDayLogs(ctx, args.litterId, from);
    for (const log of logs) await ctx.db.patch("weightLogs", log._id, { date: to });
    return logs.length;
  },
});

/**
 * CSV import (parsed in the browser). Puppies are matched by call name, official
 * name or collar label; unknown labels become new male puppies, as in the old app.
 */
export const importCsv = mutation({
  args: {
    litterId: v.id("litters"),
    rows: v.array(v.object({ puppy: v.string(), date: v.string(), weightG: v.number() })),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const litter = await ctx.db.get("litters", args.litterId);
    if (!litter) notFound("Fătarea");
    if (args.rows.length > 3000) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Fișierul are prea multe rânduri (maximum 3000)." });
    }

    const puppies = await litterPuppies(ctx, litter._id);
    const collars = await ctx.db.query("collarColors").withIndex("by_litter", (q) => q.eq("litter", litter._id)).take(40);
    const byLabel = new Map<string, Id<"dogs">>();
    const norm = (s: string) => s.trim().toLowerCase();
    for (const p of puppies) {
      byLabel.set(norm(p.name), p._id);
      if (p.callName) byLabel.set(norm(p.callName), p._id);
      const collar = collars.find((c) => c._id === p.collar);
      if (collar && !byLabel.has(norm(collar.label))) byLabel.set(norm(collar.label), p._id);
    }

    let created = 0;
    let saved = 0;
    for (const row of args.rows) {
      const label = requireText(row.puppy, "Numele puiului", 120);
      const date = requireDay(row.date);
      const weightG = requireAmount(row.weightG, "Greutatea", MAX_WEIGHT_G);
      let dogId = byLabel.get(norm(label));
      if (!dogId) {
        const collar = collars.find((c) => norm(c.label) === norm(label));
        dogId = await ctx.db.insert("dogs", {
          name: label,
          callName: label,
          sex: "mascul",
          kind: "pui",
          status: "disponibil",
          birthDate: litter.birthDate,
          isPublic: false,
          litter: litter._id,
          sire: litter.sire,
          dam: litter.dam,
          sireName: litter.sire ? undefined : litter.sireName,
          damName: litter.dam ? undefined : litter.damName,
          collar: collar?._id,
        });
        byLabel.set(norm(label), dogId);
        created++;
      }
      const target = dogId;
      const existing = await ctx.db
        .query("weightLogs")
        .withIndex("by_dog_and_date", (q) => q.eq("dog", target).eq("date", date))
        .first();
      if (existing) await ctx.db.patch("weightLogs", existing._id, { weightG });
      else await ctx.db.insert("weightLogs", { dog: target, date, weightG });
      saved++;
    }
    return { saved, created };
  },
});

// ---------------------------------------------------------------- comparison

type DayPoint = { day: number; avg: number; min: number; max: number; count: number };

/** Average puppy weight per day of life for every born litter. */
export const compare = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const litters = await ctx.db.query("litters").withIndex("by_birthDate").order("desc").take(60);
    const born = litters.filter((l): l is Doc<"litters"> & { birthDate: string } => !!l.birthDate);
    return await Promise.all(
      born.map(async (litter) => {
        const puppies = await litterPuppies(ctx, litter._id);
        const logs = (await Promise.all(puppies.map((p) => logsOf(ctx, p._id)))).flat();
        const byDay = new Map<number, number[]>();
        for (const log of logs) {
          const day = dayOfLife(litter.birthDate, log.date);
          if (day < 0) continue;
          byDay.set(day, [...(byDay.get(day) ?? []), log.weightG]);
        }
        const points: DayPoint[] = [...byDay.entries()]
          .map(([day, weights]) => ({
            day,
            avg: Math.round(weights.reduce((s, w) => s + w, 0) / weights.length),
            min: Math.min(...weights),
            max: Math.max(...weights),
            count: weights.length,
          }))
          .sort((a, b) => a.day - b.day);
        return {
          _id: litter._id,
          name: litter.name,
          birthDate: litter.birthDate,
          puppyCount: puppies.length,
          points,
        };
      }),
    );
  },
});

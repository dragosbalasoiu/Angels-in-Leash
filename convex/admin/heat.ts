import { ConvexError, v, type Infer } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { cyclesOf, damInterval, litterForCycle } from "../lib/heatData";
import { notFound, optionalDay, optionalText, requireDay } from "../lib/validate";
import { estimatedWhelping, summarizeHeats } from "../shared/heat";
import { parentLabel } from "./helpers";

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

async function recentLitters(ctx: QueryCtx) {
  return await ctx.db.query("litters").withIndex("by_birthDate").order("desc").take(200);
}

async function cycleDetail(ctx: QueryCtx, cycle: Doc<"heatCycles">, litters: Doc<"litters">[]) {
  const [tests, mucus, sireLabel] = await Promise.all([
    ctx.db.query("progesteroneTests").withIndex("by_cycle_and_date", (q) => q.eq("cycle", cycle._id)).take(100),
    ctx.db.query("mucusReadings").withIndex("by_cycle_and_date", (q) => q.eq("cycle", cycle._id)).take(100),
    parentLabel(ctx, cycle.sire, cycle.sireName),
  ]);
  const litter = litterForCycle(cycle, litters);
  // Older cycles have no male recorded; the resulting litter's sire fills the gap.
  const litterSire = !sireLabel && litter ? await parentLabel(ctx, litter.sire, litter.sireName) : null;
  return {
    ...cycle,
    sireLabel: sireLabel ?? litterSire,
    tests,
    mucus,
    dueDate: cycle.mated ? estimatedWhelping(cycle) : null,
    litter: litter ? { _id: litter._id, name: litter.name } : null,
  };
}

/** All cycles of a female, newest first, with tests and the next estimates. */
export const listForDog = query({
  args: { dogId: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const dog = await ctx.db.get("dogs", args.dogId);
    if (!dog) return null;
    const [cycles, damAvg, litters] = await Promise.all([cyclesOf(ctx, dog._id), damInterval(ctx, dog), recentLitters(ctx)]);
    return {
      summary: summarizeHeats(cycles, damAvg, dog.birthDate),
      cycles: await Promise.all(cycles.map((c) => cycleDetail(ctx, c, litters))),
    };
  },
});

/** Every breeding female with her last heat and next estimate (for the Monte page). */
export const overview = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const breeders = await ctx.db
      .query("dogs")
      .withIndex("by_kind_and_isPublic", (q) => q.eq("kind", "reproducator"))
      .take(200);
    const females = breeders.filter((d) => d.sex === "femela");
    const rows = await Promise.all(
      females.map(async (dog) => {
        const [cycles, damAvg] = await Promise.all([cyclesOf(ctx, dog._id), damInterval(ctx, dog)]);
        return {
          _id: dog._id,
          name: dog.name,
          callName: dog.callName ?? null,
          status: dog.status,
          photoUrl: dog.photo ? await ctx.storage.getUrl(dog.photo) : null,
          cycleCount: cycles.length,
          summary: summarizeHeats(cycles, damAvg, dog.birthDate),
        };
      }),
    );
    return rows.sort(
      (a, b) =>
        (a.status === "activ" ? 0 : 1) - (b.status === "activ" ? 0 : 1) ||
        (a.summary.next[0] ?? "9999").localeCompare(b.summary.next[0] ?? "9999"),
    );
  },
});

/** Matings register: every cycle with a mating, newest first. */
export const matings = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const [cycles, litters] = await Promise.all([
      ctx.db.query("heatCycles").withIndex("by_startDate").order("desc").take(300),
      recentLitters(ctx),
    ]);
    const mated = cycles.filter((c) => c.mated || c.matingDates.length > 0);
    return await Promise.all(
      mated.map(async (c) => {
        const [detail, dam] = await Promise.all([cycleDetail(ctx, c, litters), ctx.db.get("dogs", c.dog)]);
        return {
          ...detail,
          dam: dam ? { _id: dam._id, name: dam.name, callName: dam.callName ?? null, kind: dam.kind } : null,
        };
      }),
    );
  },
});

const cycleFields = {
  startDate: v.string(),
  endDate: v.optional(v.string()),
  mated: v.boolean(),
  matingDates: v.array(v.string()),
  ovulationDate: v.optional(v.string()),
  sire: v.optional(v.id("dogs")),
  sireName: v.optional(v.string()),
  notes: v.optional(v.string()),
};
const cycleInputV = v.object(cycleFields);

async function cleanCycle(ctx: QueryCtx, input: Infer<typeof cycleInputV>) {
  const startDate = requireDay(input.startDate, "Data de început");
  const endDate = optionalDay(input.endDate);
  if (endDate && endDate < startDate) bad("Sfârșitul nu poate fi înainte de început.");
  const matingDates = [...new Set(input.matingDates.map((d) => requireDay(d, "Data montei")))].sort();
  if (matingDates.length > 10) bad("Maximum 10 date de montă pe ciclu.");
  if (matingDates.some((d) => d < startDate)) bad("Monta nu poate fi înainte de începutul căldurilor.");
  const mated = input.mated || matingDates.length > 0;
  if (input.sire) {
    const sire = await ctx.db.get("dogs", input.sire);
    if (!sire) notFound("Masculul");
    if (sire.sex !== "mascul") bad("Masculul ales nu este mascul.");
  }
  return {
    startDate,
    endDate,
    mated,
    matingDates,
    ovulationDate: optionalDay(input.ovulationDate),
    sire: mated ? input.sire : undefined,
    sireName: mated && !input.sire ? optionalText(input.sireName, 120) : undefined,
    notes: optionalText(input.notes, 2000),
  };
}

export const createCycle = mutation({
  args: { dogId: v.id("dogs"), ...cycleFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const { dogId, ...input } = args;
    const dog = await ctx.db.get("dogs", dogId);
    if (!dog) notFound("Câinele");
    if (dog.sex !== "femela") bad("Căldurile se pot înregistra doar pentru femele.");
    return await ctx.db.insert("heatCycles", { dog: dogId, ...(await cleanCycle(ctx, input)) });
  },
});

export const updateCycle = mutation({
  args: { cycleId: v.id("heatCycles"), ...cycleFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const { cycleId, ...input } = args;
    if (!(await ctx.db.get("heatCycles", cycleId))) notFound("Ciclul");
    await ctx.db.patch("heatCycles", cycleId, await cleanCycle(ctx, input));
    return null;
  },
});

export const removeCycle = mutation({
  args: { cycleId: v.id("heatCycles") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const cycle = await ctx.db.get("heatCycles", args.cycleId);
    if (!cycle) notFound("Ciclul");
    const [tests, mucus] = await Promise.all([
      ctx.db.query("progesteroneTests").withIndex("by_cycle_and_date", (q) => q.eq("cycle", cycle._id)).take(200),
      ctx.db.query("mucusReadings").withIndex("by_cycle_and_date", (q) => q.eq("cycle", cycle._id)).take(200),
    ]);
    for (const t of tests) await ctx.db.delete("progesteroneTests", t._id);
    for (const m of mucus) await ctx.db.delete("mucusReadings", m._id);
    await ctx.db.delete("heatCycles", cycle._id);
    return null;
  },
});

// ---------------------------------------------------------------- progesterone

function cleanTest(input: { date: string; value: number; notes?: string }) {
  if (!Number.isFinite(input.value) || input.value < 0 || input.value > 200) bad("Valoarea progesteronului nu este validă.");
  return {
    date: requireDay(input.date),
    value: Math.round(input.value * 100) / 100,
    notes: optionalText(input.notes, 500),
  };
}

export const addTest = mutation({
  args: { cycleId: v.id("heatCycles"), date: v.string(), value: v.number(), notes: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const { cycleId, ...input } = args;
    if (!(await ctx.db.get("heatCycles", cycleId))) notFound("Ciclul");
    return await ctx.db.insert("progesteroneTests", { cycle: cycleId, ...cleanTest(input) });
  },
});

export const updateTest = mutation({
  args: { testId: v.id("progesteroneTests"), date: v.string(), value: v.number(), notes: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const { testId, ...input } = args;
    if (!(await ctx.db.get("progesteroneTests", testId))) notFound("Testul");
    await ctx.db.patch("progesteroneTests", testId, cleanTest(input));
    return null;
  },
});

export const removeTest = mutation({
  args: { testId: v.id("progesteroneTests") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    if (await ctx.db.get("progesteroneTests", args.testId)) await ctx.db.delete("progesteroneTests", args.testId);
    return null;
  },
});

// ---------------------------------------------------------------- mucus / cytology

function cleanReading(input: { date: string; reading?: string; value?: number; notes?: string }) {
  const reading = optionalText(input.reading, 200);
  const notes = optionalText(input.notes, 500);
  const value = input.value;
  if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1000)) bad("Valoarea nu este validă.");
  if (!reading && !notes && value === undefined) bad("Completează valoarea sau observația.");
  return {
    date: requireDay(input.date),
    reading,
    notes,
    value: value === undefined ? undefined : Math.round(value * 100) / 100,
  };
}

export const addReading = mutation({
  args: {
    cycleId: v.id("heatCycles"),
    date: v.string(),
    reading: v.optional(v.string()),
    value: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const { cycleId, ...input } = args;
    if (!(await ctx.db.get("heatCycles", cycleId))) notFound("Ciclul");
    return await ctx.db.insert("mucusReadings", { cycle: cycleId, ...cleanReading(input) });
  },
});

export const updateReading = mutation({
  args: {
    readingId: v.id("mucusReadings"),
    date: v.string(),
    reading: v.optional(v.string()),
    value: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    const { readingId, ...input } = args;
    if (!(await ctx.db.get("mucusReadings", readingId))) notFound("Observația");
    await ctx.db.patch("mucusReadings", readingId, cleanReading(input));
    return null;
  },
});

export const removeReading = mutation({
  args: { readingId: v.id("mucusReadings") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "heatAndMating");
    if (await ctx.db.get("mucusReadings", args.readingId)) await ctx.db.delete("mucusReadings", args.readingId);
    return null;
  },
});

import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { cyclesOf, damInterval } from "../lib/heatData";
import { hasFeature } from "../lib/features";
import { requireOwnDog, viewerDog } from "../lib/owners";
import { translator } from "../lib/translations";
import { notFound, optionalDay, optionalText, requireAmount, requireDay, requireText } from "../lib/validate";
import { summarizeHeats } from "../shared/heat";
import { healthTypeV, localeV } from "../shared/validators";
import { isEarlyWeight } from "../shared/weights";

const MAX_WEIGHT_G = 120_000;

function forbidden(message: string): never {
  throw new ConvexError({ code: "FORBIDDEN", message });
}

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

// ---------------------------------------------------------------- weights

export const weights = query({
  args: { dogId: v.string() },
  handler: async (ctx, args) => {
    const found = await viewerDog(ctx, args.dogId);
    if (!found) return [];
    const logs = await ctx.db
      .query("weightLogs")
      .withIndex("by_dog_and_date", (q) => q.eq("dog", found.dog._id))
      .take(1000);
    return logs.map((l) => ({
      ...l,
      locked: found.dog.kind !== "extern" && isEarlyWeight(found.dog.birthDate, l.date),
    }));
  },
});

/** Weighings before 9 weeks belong to the breeder's records and stay read-only. */
function assertOwnerWeightDate(dog: Doc<"dogs">, date: string) {
  if (dog.kind === "extern") return;
  if (isEarlyWeight(dog.birthDate, date)) {
    forbidden("Greutățile din primele 9 săptămâni sunt înregistrate de crescător.");
  }
}

const weightFields = { date: v.string(), weightG: v.number(), notes: v.optional(v.string()) };

export const addWeight = mutation({
  args: { dogId: v.id("dogs"), ...weightFields },
  handler: async (ctx, args) => {
    const { dog } = await requireOwnDog(ctx, args.dogId);
    const date = requireDay(args.date);
    assertOwnerWeightDate(dog, date);
    return await ctx.db.insert("weightLogs", {
      dog: dog._id,
      date,
      weightG: requireAmount(args.weightG, "Greutatea", MAX_WEIGHT_G),
      notes: optionalText(args.notes, 500),
    });
  },
});

export const updateWeight = mutation({
  args: { logId: v.id("weightLogs"), ...weightFields },
  handler: async (ctx, args) => {
    const log = await ctx.db.get("weightLogs", args.logId);
    if (!log) notFound("Cântărirea");
    const { dog } = await requireOwnDog(ctx, log.dog);
    assertOwnerWeightDate(dog, log.date);
    const date = requireDay(args.date);
    assertOwnerWeightDate(dog, date);
    await ctx.db.patch("weightLogs", log._id, {
      date,
      weightG: requireAmount(args.weightG, "Greutatea", MAX_WEIGHT_G),
      notes: optionalText(args.notes, 500),
    });
    return null;
  },
});

export const removeWeight = mutation({
  args: { logId: v.id("weightLogs") },
  handler: async (ctx, args) => {
    const log = await ctx.db.get("weightLogs", args.logId);
    if (!log) return null;
    const { dog } = await requireOwnDog(ctx, log.dog);
    assertOwnerWeightDate(dog, log.date);
    await ctx.db.delete("weightLogs", log._id);
    return null;
  },
});

// ---------------------------------------------------------------- health

export const health = query({
  args: { dogId: v.string() },
  handler: async (ctx, args) => {
    const found = await viewerDog(ctx, args.dogId);
    if (!found) return [];
    return await ctx.db
      .query("healthEvents")
      .withIndex("by_dog_and_date", (q) => q.eq("dog", found.dog._id))
      .order("desc")
      .take(300);
  },
});

const healthFields = {
  type: healthTypeV,
  title: v.string(),
  date: v.string(),
  done: v.boolean(),
  notes: v.optional(v.string()),
};

function cleanHealth(input: { type: Doc<"healthEvents">["type"]; title: string; date: string; done: boolean; notes?: string }) {
  return {
    type: input.type,
    title: requireText(input.title, "Titlul", 120),
    date: requireDay(input.date),
    done: input.done,
    notes: optionalText(input.notes, 2000),
  };
}

async function ownEvent(ctx: Parameters<typeof requireOwnDog>[0], eventId: Doc<"healthEvents">["_id"]) {
  const event = await ctx.db.get("healthEvents", eventId);
  if (!event) notFound("Evenimentul");
  await requireOwnDog(ctx, event.dog);
  return event;
}

export const addHealth = mutation({
  args: { dogId: v.id("dogs"), ...healthFields },
  handler: async (ctx, args) => {
    const { dogId, ...input } = args;
    await requireOwnDog(ctx, dogId);
    return await ctx.db.insert("healthEvents", { dog: dogId, ...cleanHealth(input), byOwner: true });
  },
});

/** Owners edit only what they added; the breeder's entries stay as recorded. */
export const updateHealth = mutation({
  args: { eventId: v.id("healthEvents"), ...healthFields },
  handler: async (ctx, args) => {
    const { eventId, ...input } = args;
    const event = await ownEvent(ctx, eventId);
    if (!event.byOwner) forbidden("Evenimentele adăugate de crescător nu se pot modifica.");
    await ctx.db.patch("healthEvents", event._id, cleanHealth(input));
    return null;
  },
});

/** Any upcoming task (including the breeder's schedule) can be ticked off by the owner. */
export const setHealthDone = mutation({
  args: { eventId: v.id("healthEvents"), done: v.boolean() },
  handler: async (ctx, args) => {
    const event = await ownEvent(ctx, args.eventId);
    await ctx.db.patch("healthEvents", event._id, { done: args.done });
    return null;
  },
});

export const removeHealth = mutation({
  args: { eventId: v.id("healthEvents") },
  handler: async (ctx, args) => {
    const event = await ownEvent(ctx, args.eventId);
    if (!event.byOwner) forbidden("Evenimentele adăugate de crescător nu se pot șterge.");
    await ctx.db.delete("healthEvents", event._id);
    return null;
  },
});

// ---------------------------------------------------------------- heat (simplified)

/** Start/end dates and notes only; mating details stay with the breeder. */
export const heat = query({
  args: { dogId: v.string() },
  handler: async (ctx, args) => {
    const found = await viewerDog(ctx, args.dogId);
    if (!found || found.dog.sex !== "femela") return null;
    if (found.dog.kind === "extern" && !found.dog.trackHeat) return null;
    const [cycles, damAvg] = await Promise.all([cyclesOf(ctx, found.dog._id), damInterval(ctx, found.dog)]);
    return {
      summary: summarizeHeats(cycles, damAvg, found.dog.birthDate),
      cycles: cycles.map((c) => ({
        _id: c._id,
        startDate: c.startDate,
        endDate: c.endDate ?? null,
        notes: c.notes ?? null,
      })),
    };
  },
});

const heatFields = { startDate: v.string(), endDate: v.optional(v.string()), notes: v.optional(v.string()) };

function cleanHeat(input: { startDate: string; endDate?: string; notes?: string }) {
  const startDate = requireDay(input.startDate, "Data de început");
  const endDate = optionalDay(input.endDate);
  if (endDate && endDate < startDate) bad("Sfârșitul nu poate fi înainte de început.");
  return { startDate, endDate, notes: optionalText(input.notes, 2000) };
}

async function ownCycle(ctx: Parameters<typeof requireOwnDog>[0], cycleId: Doc<"heatCycles">["_id"]) {
  const cycle = await ctx.db.get("heatCycles", cycleId);
  if (!cycle) notFound("Ciclul");
  await requireOwnDog(ctx, cycle.dog);
  return cycle;
}

export const addHeat = mutation({
  args: { dogId: v.id("dogs"), ...heatFields },
  handler: async (ctx, args) => {
    const { dogId, ...input } = args;
    const { dog } = await requireOwnDog(ctx, dogId);
    if (dog.sex !== "femela") bad("Căldurile se pot înregistra doar pentru femele.");
    return await ctx.db.insert("heatCycles", { dog: dogId, ...cleanHeat(input), mated: false, matingDates: [] });
  },
});

export const updateHeat = mutation({
  args: { cycleId: v.id("heatCycles"), ...heatFields },
  handler: async (ctx, args) => {
    const { cycleId, ...input } = args;
    const cycle = await ownCycle(ctx, cycleId);
    await ctx.db.patch("heatCycles", cycle._id, cleanHeat(input));
    return null;
  },
});

export const removeHeat = mutation({
  args: { cycleId: v.id("heatCycles") },
  handler: async (ctx, args) => {
    const cycle = await ownCycle(ctx, args.cycleId);
    // Cycles with matings or lab work are part of the breeder's register.
    const hasTests = await ctx.db
      .query("progesteroneTests")
      .withIndex("by_cycle_and_date", (q) => q.eq("cycle", cycle._id))
      .first();
    if (cycle.mated || cycle.matingDates.length > 0 || hasTests) {
      forbidden("Acest ciclu are monte sau teste înregistrate de crescător și nu se poate șterge.");
    }
    await ctx.db.delete("heatCycles", cycle._id);
    return null;
  },
});

// ---------------------------------------------------------------- character (read-only for puppy owners)

/** Public character profile of a puppy (radar scores + description), only when enabled by the breeder. */
export const character = query({
  args: { dogId: v.string(), locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    const found = await viewerDog(ctx, args.dogId);
    if (!found || found.dog.kind !== "pui" || found.dog.characterPublic !== true) return null;
    if (!(await hasFeature(ctx, "temperament"))) return null;

    const [tests, result, tDog] = await Promise.all([
      ctx.db.query("temperamentTests").withIndex("by_position").take(50),
      ctx.db.query("temperamentResults").withIndex("by_puppy", (q) => q.eq("puppy", found.dog._id)).order("desc").first(),
      translator(ctx, "dogs", found.dog._id, args.locale),
    ]);

    const radar = await Promise.all(
      tests.flatMap((test) => {
        const score = result?.scores[test._id];
        if (typeof score !== "number") return [];
        return [
          (async () => {
            const tTest = await translator(ctx, "temperamentTests", test._id, args.locale);
            const fullTitle = tTest.text("title", test.title);
            const label = test.shortTitle?.trim()
              ? tTest.text("shortTitle", test.shortTitle.trim())
              : fullTitle;
            return { testId: test._id, label, fullTitle, score };
          })(),
        ];
      }),
    );

    const description = found.dog.characterDescription
      ? tDog.text("characterDescription", found.dog.characterDescription)
      : null;

    return {
      description,
      testedOn: result?.testedOn ?? null,
      radar,
    };
  },
});

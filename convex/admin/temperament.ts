import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { deleteTranslations, queueTranslation } from "../lib/translations";
import { notFound, optionalDay, optionalText, requireText } from "../lib/validate";
import { averageScore, puppyLevel } from "../shared/match";
import { dogSummary, litterPuppies, sortPuppies } from "./helpers";

const answerV = v.object({ score: v.number(), text: v.string() });

export const tests = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "temperament");
    return await ctx.db.query("temperamentTests").withIndex("by_position").take(50);
  },
});

export const saveTest = mutation({
  args: {
    id: v.optional(v.id("temperamentTests")),
    title: v.string(),
    shortTitle: v.optional(v.string()),
    situation: v.string(),
    answers: v.array(answerV),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "temperament");
    const scores = new Set(args.answers.map((a) => a.score));
    if (args.answers.length !== 5 || [1, 2, 3, 4, 5].some((s) => !scores.has(s))) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Fiecare test are câte o reacție pentru scorurile 1–5." });
    }
    const clean = {
      title: requireText(args.title, "Titlul", 300),
      shortTitle: optionalText(args.shortTitle, 40),
      situation: requireText(args.situation, "Situația", 3000),
      answers: args.answers
        .map((a) => ({ score: a.score, text: requireText(a.text, `Reacția ${a.score}`, 1000) }))
        .sort((a, b) => a.score - b.score),
    };
    if (args.id) {
      if (!(await ctx.db.get("temperamentTests", args.id))) notFound("Testul");
      await ctx.db.patch("temperamentTests", args.id, clean);
      await queueTranslation(ctx, "temperamentTests", args.id);
      return args.id;
    }
    const last = await ctx.db.query("temperamentTests").withIndex("by_position").order("desc").first();
    const id = await ctx.db.insert("temperamentTests", { ...clean, position: last ? last.position + 1 : 1 });
    await queueTranslation(ctx, "temperamentTests", id);
    return id;
  },
});

export const removeTest = mutation({
  args: { id: v.id("temperamentTests") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    if (!(await ctx.db.get("temperamentTests", args.id))) notFound("Testul");
    await ctx.db.delete("temperamentTests", args.id);
    await deleteTranslations(ctx, "temperamentTests", args.id);
    return null;
  },
});

/** Report for one litter: every puppy with its latest scores and level. */
export const litterReport = query({
  args: { litter: v.id("litters") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const [puppies, collars] = await Promise.all([
      litterPuppies(ctx, args.litter),
      ctx.db.query("collarColors").withIndex("by_litter", (q) => q.eq("litter", args.litter)).take(40),
    ]);
    const rows = await Promise.all(
      puppies.map(async (p) => {
        const result = await ctx.db
          .query("temperamentResults")
          .withIndex("by_puppy", (q) => q.eq("puppy", p._id))
          .order("desc")
          .first();
        const values = result ? Object.values(result.scores) : [];
        return {
          ...(await dogSummary(ctx, p)),
          result: result
            ? { _id: result._id, scores: result.scores, testedOn: result.testedOn ?? null, notes: result.notes ?? null }
            : null,
          level: puppyLevel(values),
          average: averageScore(values),
        };
      }),
    );
    return sortPuppies(rows, collars.map((c) => c._id));
  },
});

/** Saves (or replaces) the temperament result of a puppy. */
export const saveResult = mutation({
  args: {
    puppy: v.id("dogs"),
    scores: v.record(v.string(), v.number()),
    testedOn: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const puppy = await ctx.db.get("dogs", args.puppy);
    if (!puppy) notFound("Puiul");
    const scores: Record<string, number> = {};
    for (const [testId, score] of Object.entries(args.scores)) {
      const id = ctx.db.normalizeId("temperamentTests", testId);
      if (!id || !Number.isInteger(score) || score < 1 || score > 5) continue;
      scores[id] = score;
    }
    const clean = { scores, testedOn: optionalDay(args.testedOn), notes: optionalText(args.notes, 3000) };
    const existing = await ctx.db
      .query("temperamentResults")
      .withIndex("by_puppy", (q) => q.eq("puppy", puppy._id))
      .order("desc")
      .first();
    if (existing) await ctx.db.patch("temperamentResults", existing._id, clean);
    else await ctx.db.insert("temperamentResults", { puppy: puppy._id, ...clean });
    return null;
  },
});

/** Character profile for one puppy: radar chart scores + breeder's formatted description. */
export const dogCharacter = query({
  args: { dogId: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "temperament");
    const dog = await ctx.db.get("dogs", args.dogId);
    if (!dog || dog.kind !== "pui") return null;
    const [tests, result] = await Promise.all([
      ctx.db.query("temperamentTests").withIndex("by_position").take(50),
      ctx.db.query("temperamentResults").withIndex("by_puppy", (q) => q.eq("puppy", dog._id)).order("desc").first(),
    ]);
    const radar = tests.flatMap((t) => {
      const score = result?.scores[t._id];
      if (typeof score !== "number") return [];
      const reaction = t.answers.find((a) => a.score === score)?.text ?? null;
      return [{
        testId: t._id,
        label: t.shortTitle?.trim() || t.title,
        fullTitle: t.title,
        score,
        reaction,
      }];
    });
    return {
      characterDescription: dog.characterDescription ?? "",
      characterPublic: dog.characterPublic === true,
      testedOn: result?.testedOn ?? null,
      notes: result?.notes ?? null,
      radar,
    };
  },
});

export const saveDogCharacter = mutation({
  args: {
    dogId: v.id("dogs"),
    characterDescription: v.optional(v.string()),
    characterPublic: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "temperament");
    const dog = await ctx.db.get("dogs", args.dogId);
    if (!dog || dog.kind !== "pui") notFound("Puiul");
    const description = optionalText(args.characterDescription, 12_000);
    await ctx.db.patch("dogs", dog._id, {
      characterDescription: description,
      characterPublic: args.characterPublic,
    });
    if (description) await queueTranslation(ctx, "dogs", dog._id);
    else await deleteTranslations(ctx, "dogs", dog._id);
    return null;
  },
});

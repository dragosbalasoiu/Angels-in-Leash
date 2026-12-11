import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { hasFeature, requireFeature } from "./lib/features";
import { translator } from "./lib/translations";
import { countLetters, majorityLetter, type Letter } from "./shared/match";
import { letterV, localeV, type Locale } from "./shared/validators";

async function activeQuestions(ctx: QueryCtx, breedId?: Id<"breeds">) {
  const rows = await ctx.db
    .query("compatQuestions")
    .withIndex("by_active_and_position", (q) => q.eq("active", true))
    .take(100);
  if (!breedId) return rows;
  return rows.filter((q) => !q.breedId || q.breedId === breedId);
}

/** A quiz question in the visitor's language. */
async function localized(ctx: QueryCtx, q: Doc<"compatQuestions">, locale: Locale | undefined) {
  const t = await translator(ctx, "compatQuestions", q._id, locale);
  return {
    _id: q._id,
    section: t.text("section", q.section),
    label: t.text("label", q.label),
    options: q.options.map((o) => ({
      key: o.key,
      text: t.text(`options.${o.key}.text`, o.text),
      meaning: t.opt(`options.${o.key}.meaning`, o.meaning),
    })),
  };
}

/** Public quiz questions. Option meanings stay hidden until the result. */
export const questions = query({
  args: { locale: v.optional(localeV), breedId: v.optional(v.id("breeds")) },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "compatQuiz"))) return [];
    const rows = await activeQuestions(ctx, args.breedId);
    const out = await Promise.all(rows.map((q) => localized(ctx, q, args.locale)));
    return out.map((q) => ({
      ...q,
      options: q.options.map((o) => ({ key: o.key, text: o.text })),
    }));
  },
});

/** Saves an anonymous result and returns the verdict with per-answer explanations. */
export const submit = mutation({
  args: {
    answers: v.record(v.string(), letterV),
    locale: v.optional(localeV),
    breedId: v.optional(v.id("breeds")),
  },
  handler: async (ctx, args) => {
    await requireFeature(ctx, "compatQuiz");
    const rows = await activeQuestions(ctx, args.breedId);
    const answers: Record<string, Letter> = {};
    for (const q of rows) {
      const letter = args.answers[q._id];
      if (!letter) {
        throw new ConvexError({ code: "BAD_REQUEST", message: "Răspunde la toate întrebările." });
      }
      answers[q._id] = letter;
    }
    const counts = countLetters(Object.values(answers));
    const verdict = majorityLetter(counts);
    if (!verdict) throw new ConvexError({ code: "BAD_REQUEST", message: "Chestionarul nu are întrebări." });

    await ctx.db.insert("compatSubmissions", {
      answers,
      countA: counts.A,
      countB: counts.B,
      countC: counts.C,
      verdict,
      submittedAt: new Date().toISOString(),
    });

    const verdictRow = await ctx.db
      .query("compatVerdicts")
      .withIndex("by_letter", (q) => q.eq("letter", verdict))
      .first();
    const t = verdictRow ? await translator(ctx, "compatVerdicts", verdictRow._id, args.locale) : null;
    const questions = await Promise.all(rows.map((q) => localized(ctx, q, args.locale)));
    return {
      verdict,
      counts,
      title: verdictRow && t ? t.text("title", verdictRow.title) : `${args.locale === "en" ? "Profile" : "Profil"} ${verdict}`,
      subtitle: verdictRow && t ? t.opt("subtitle", verdictRow.subtitle) : null,
      body: verdictRow && t ? t.text("body", verdictRow.body) : "",
      details: questions.map((q) => {
        const option = q.options.find((o) => o.key === answers[q._id]);
        return {
          _id: q._id,
          label: q.label,
          letter: answers[q._id],
          text: option?.text ?? "",
          meaning: option?.meaning ?? null,
        };
      }),
    };
  },
});

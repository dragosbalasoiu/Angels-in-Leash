import { v } from "convex/values";
import type { Id, TableNames } from "../_generated/dataModel";
import { mutation, query, type MutationCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { deleteTranslations, queueTranslation } from "../lib/translations";
import { notFound, optionalText, requireText } from "../lib/validate";
import { letterV, questionKindV } from "../shared/validators";

const optionV = v.object({ key: letterV, text: v.string() });
const compatOptionV = v.object({ key: letterV, text: v.string(), meaning: v.optional(v.string()) });

type OrderedTable = "waitlistQuestions" | "buyerQuestions" | "compatQuestions";

/** All three questionnaires plus verdicts, for the editor page. */
export const all = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const [waitlist, buyer, compat, verdicts] = await Promise.all([
      ctx.db.query("waitlistQuestions").withIndex("by_position").take(100),
      ctx.db.query("buyerQuestions").withIndex("by_position").take(100),
      ctx.db.query("compatQuestions").withIndex("by_position").take(100),
      ctx.db.query("compatVerdicts").take(10),
    ]);
    return {
      waitlist,
      buyer,
      compat,
      verdicts: [...verdicts].sort((a, b) => a.letter.localeCompare(b.letter)),
    };
  },
});

/** Public quiz statistics from the most recent submissions. */
export const compatStats = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const rows = await ctx.db.query("compatSubmissions").withIndex("by_submittedAt").order("desc").take(2000);
    const verdicts = { A: 0, B: 0, C: 0 };
    const perQuestion: Record<string, { A: number; B: number; C: number }> = {};
    for (const r of rows) {
      verdicts[r.verdict] += 1;
      for (const [q, letter] of Object.entries(r.answers)) {
        perQuestion[q] ??= { A: 0, B: 0, C: 0 };
        perQuestion[q][letter] += 1;
      }
    }
    return {
      total: rows.length,
      capped: rows.length === 2000,
      verdicts,
      perQuestion,
      latest: rows[0]?.submittedAt ?? null,
    };
  },
});

async function nextPosition(ctx: MutationCtx, table: OrderedTable): Promise<number> {
  const last = await ctx.db.query(table).withIndex("by_position").order("desc").first();
  return last ? last.position + 1 : 0;
}

function cleanOptions<T extends { key: "A" | "B" | "C"; text: string; meaning?: string }>(options: T[]) {
  const keys = new Set(options.map((o) => o.key));
  if (options.length !== 3 || keys.size !== 3) {
    requireText("", "Fiecare variantă A, B și C");
  }
  return options
    .map((o) => ({
      ...o,
      text: requireText(o.text, `Varianta ${o.key}`, 1000),
      ...(o.meaning !== undefined ? { meaning: optionalText(o.meaning, 3000) } : {}),
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

// ---- Waitlist (custom) questions ----

const waitlistFields = {
  label: v.string(),
  help: v.optional(v.string()),
  kind: questionKindV,
  options: v.optional(v.string()),
  required: v.boolean(),
  active: v.boolean(),
  breedId: v.optional(v.id("breeds")),
};

function cleanWaitlist(args: {
  label: string;
  help?: string;
  kind: "text" | "textarea" | "select" | "yesno";
  options?: string;
  required: boolean;
  active: boolean;
  breedId?: Id<"breeds">;
}) {
  const options = args.kind === "select" ? optionalText(args.options, 3000) : undefined;
  if (args.kind === "select" && !options) requireText("", "Lista de opțiuni");
  return {
    label: requireText(args.label, "Întrebarea", 500),
    help: optionalText(args.help, 500),
    kind: args.kind,
    options,
    required: args.required,
    active: args.active,
    breedId: args.breedId,
  };
}

export const saveWaitlistQuestion = mutation({
  args: { id: v.optional(v.id("waitlistQuestions")), ...waitlistFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "compatQuiz");
    const { id, ...input } = args;
    const clean = cleanWaitlist(input);
    if (id) {
      if (!(await ctx.db.get("waitlistQuestions", id))) notFound("Întrebarea");
      await ctx.db.patch("waitlistQuestions", id, clean);
      await queueTranslation(ctx, "waitlistQuestions", id);
      return id;
    }
    const newId = await ctx.db.insert("waitlistQuestions", { ...clean, position: await nextPosition(ctx, "waitlistQuestions") });
    await queueTranslation(ctx, "waitlistQuestions", newId);
    return newId;
  },
});

// ---- Buyer questions (inside the reservation) ----

const buyerFields = {
  section: v.string(),
  label: v.string(),
  options: v.array(optionV),
  required: v.boolean(),
  active: v.boolean(),
  breedId: v.optional(v.id("breeds")),
};

export const saveBuyerQuestion = mutation({
  args: { id: v.optional(v.id("buyerQuestions")), ...buyerFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "compatQuiz");
    const { id, ...input } = args;
    const clean = {
      section: requireText(input.section, "Secțiunea", 200),
      label: requireText(input.label, "Întrebarea", 500),
      options: cleanOptions(input.options),
      required: input.required,
      active: input.active,
      breedId: input.breedId,
    };
    if (id) {
      if (!(await ctx.db.get("buyerQuestions", id))) notFound("Întrebarea");
      await ctx.db.patch("buyerQuestions", id, clean);
      await queueTranslation(ctx, "buyerQuestions", id);
      return id;
    }
    const newId = await ctx.db.insert("buyerQuestions", { ...clean, position: await nextPosition(ctx, "buyerQuestions") });
    await queueTranslation(ctx, "buyerQuestions", newId);
    return newId;
  },
});

// ---- Public compatibility quiz ----

const compatFields = {
  section: v.string(),
  label: v.string(),
  options: v.array(compatOptionV),
  active: v.boolean(),
  breedId: v.optional(v.id("breeds")),
};

export const saveCompatQuestion = mutation({
  args: { id: v.optional(v.id("compatQuestions")), ...compatFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "compatQuiz");
    const { id, ...input } = args;
    const clean = {
      section: requireText(input.section, "Secțiunea", 200),
      label: requireText(input.label, "Întrebarea", 500),
      options: cleanOptions(input.options),
      active: input.active,
      breedId: input.breedId,
    };
    if (id) {
      if (!(await ctx.db.get("compatQuestions", id))) notFound("Întrebarea");
      await ctx.db.patch("compatQuestions", id, clean);
      await queueTranslation(ctx, "compatQuestions", id);
      return id;
    }
    const newId = await ctx.db.insert("compatQuestions", { ...clean, position: await nextPosition(ctx, "compatQuestions") });
    await queueTranslation(ctx, "compatQuestions", newId);
    return newId;
  },
});

export const saveVerdict = mutation({
  args: { letter: letterV, title: v.string(), subtitle: v.optional(v.string()), body: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const clean = {
      letter: args.letter,
      title: requireText(args.title, "Titlul", 300),
      subtitle: optionalText(args.subtitle, 300),
      body: requireText(args.body, "Textul", 10000),
    };
    const existing = await ctx.db
      .query("compatVerdicts")
      .withIndex("by_letter", (q) => q.eq("letter", args.letter))
      .first();
    const verdictId = existing ? existing._id : await ctx.db.insert("compatVerdicts", clean);
    if (existing) await ctx.db.patch("compatVerdicts", existing._id, clean);
    await queueTranslation(ctx, "compatVerdicts", verdictId);
    return null;
  },
});

// ---- Shared: move and delete ----

const tableV = v.union(v.literal("waitlistQuestions"), v.literal("buyerQuestions"), v.literal("compatQuestions"));

function asId<T extends TableNames>(ctx: MutationCtx, table: T, id: string): Id<T> {
  const normalized = ctx.db.normalizeId(table, id);
  if (!normalized) notFound("Întrebarea");
  return normalized;
}

/** Swaps a question with its neighbour. Positions are renumbered to keep them unique. */
export const move = mutation({
  args: { table: tableV, id: v.string(), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const rows = await ctx.db.query(args.table).withIndex("by_position").take(200);
    const id = asId(ctx, args.table, args.id);
    const index = rows.findIndex((r) => r._id === id);
    if (index < 0) notFound("Întrebarea");
    const target = args.direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= rows.length) return null;
    const order = rows.map((r) => r._id);
    [order[index], order[target]] = [order[target], order[index]];
    for (const [position, rowId] of order.entries()) {
      const row = rows.find((r) => r._id === rowId);
      if (row && row.position !== position) await ctx.db.patch(args.table, rowId, { position });
    }
    return null;
  },
});

/** Deletes a question. Past answers keep their copy of the question text. */
export const remove = mutation({
  args: { table: tableV, id: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const id = asId(ctx, args.table, args.id);
    if (!(await ctx.db.get(args.table, id))) notFound("Întrebarea");
    await ctx.db.delete(args.table, id);
    await deleteTranslations(ctx, args.table, id);
    return null;
  },
});

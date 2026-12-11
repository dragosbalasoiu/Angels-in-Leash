import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { requireBreeder } from "./lib/auth";
import {
  SOURCE_FIELDS,
  deleteTranslations,
  loadSource,
  pendingFields,
  queueTranslation,
  translationRows,
  type Fields,
} from "./lib/translations";
import { requireText } from "./lib/validate";
import { translatedTableV, type TranslatedTable } from "./shared/validators";

function buildSystemPrompt(kennelName: string, breed: string): string {
  return `You translate the public website of an ethical dog breeding kennel named "${kennelName}"${breed ? ` (breed: "${breed}")` : ""}.
You receive a JSON object whose values are Romanian texts. Return a JSON object with exactly the same keys and each value translated into natural, warm British English.
Rules: the kennel's name "${kennelName}" is a proper name and must stay unchanged; keep dog names, people's names and place names unchanged; keep line breaks, list markers and punctuation structure; some values are Markdown: keep every Markdown marker, link URL and image URL exactly as is and translate only the visible text; do not add, drop or explain anything; if a value is already English, return it unchanged.`;
}

/** Fields still to translate for one document. */
export const pending = internalQuery({
  args: { table: translatedTableV, docId: v.string() },
  handler: async (ctx, args): Promise<{ fields: Fields; kennelName: string; breed: string }> => {
    const source = await loadSource(ctx, args.table, args.docId);
    const kennel = await ctx.db.query("kennel").first();
    const kennelName = kennel?.name ?? "Kennel";
    const breed = kennel?.breed ?? "";
    if (!source) return { fields: {}, kennelName, breed };
    return {
      fields: pendingFields(source, await translationRows(ctx, args.table, args.docId)),
      kennelName,
      breed,
    };
  },
});

const itemV = v.object({ field: v.string(), source: v.string(), text: v.string() });

/** Saves AI output, skipping texts that changed again while it was being translated. */
export const store = internalMutation({
  args: { table: translatedTableV, docId: v.string(), items: v.array(itemV) },
  handler: async (ctx, args) => {
    const source = await loadSource(ctx, args.table, args.docId);
    if (!source) return null;
    const rows = await translationRows(ctx, args.table, args.docId);
    const now = new Date().toISOString();
    for (const item of args.items) {
      if (source[item.field] !== item.source || !item.text.trim()) continue;
      const row = rows.find((r) => r.field === item.field);
      const fields = { source: item.source, text: item.text.trim(), edited: false, updatedAt: now };
      if (row) await ctx.db.patch("translations", row._id, fields);
      else await ctx.db.insert("translations", { table: args.table, docId: args.docId, field: item.field, ...fields });
    }
    // Translations of removed fields would never be shown again.
    for (const row of rows) {
      if (!(row.field in source)) await ctx.db.delete("translations", row._id);
    }
    return null;
  },
});

async function translateFields(fields: Fields, kennelName: string, breed: string): Promise<Fields> {
  const apiKey = process.env.TRANSLATION_API_KEY;
  if (!apiKey) {
    throw new ConvexError({
      code: "CONFIGURATION_ERROR",
      message: "TRANSLATION_API_KEY nu este configurat în variabilele de mediu Convex.",
    });
  }
  const apiUrl = process.env.TRANSLATION_API_URL ?? "https://api.openai.com/v1/chat/completions";
  const model = process.env.TRANSLATION_MODEL ?? "gpt-4o-mini";
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt(kennelName, breed) },
        { role: "user", content: JSON.stringify(fields) },
      ],
    }),
  });
  if (!response.ok) {
    throw new ConvexError({
      code: "EXTERNAL_SERVICE_ERROR",
      message: `Traducerea AI a eșuat (${response.status}).`,
    });
  }
  const body: unknown = await response.json();
  const content = readContent(body);
  const parsed: unknown = JSON.parse(content);
  if (!parsed || typeof parsed !== "object") return {};
  const out: Fields = {};
  for (const key of Object.keys(fields)) {
    const value: unknown = (parsed as Record<string, unknown>)[key];
    if (typeof value === "string" && value.trim()) out[key] = value;
  }
  return out;
}

function readContent(body: unknown): string {
  if (body && typeof body === "object" && "choices" in body && Array.isArray(body.choices)) {
    const message: unknown = body.choices[0]?.message;
    if (message && typeof message === "object" && "content" in message && typeof message.content === "string") {
      return message.content;
    }
  }
  return "{}";
}

/** Background job: translate whatever changed in one document. */
export const run = internalAction({
  args: { table: translatedTableV, docId: v.string() },
  handler: async (ctx, args): Promise<null> => {
    const { fields, kennelName, breed } = await ctx.runQuery(internal.translations.pending, args);
    if (Object.keys(fields).length === 0) return null;
    const translated = await translateFields(fields, kennelName, breed);
    const items = Object.entries(translated).map(([field, text]) => ({ field, source: fields[field], text }));
    if (items.length > 0) await ctx.runMutation(internal.translations.store, { ...args, items });
    return null;
  },
});

// ---------------------------------------------------------------- admin

type Item = {
  table: TranslatedTable;
  docId: string;
  title: string;
  fields: Array<{ field: string; ro: string; en: string | null; edited: boolean; outdated: boolean }>;
};

async function allDocs(ctx: QueryCtx) {
  const [kennel, litters, gallery, reviews, media, compat, verdicts, waitlist, buyer, posts, pages, seo, dogs, temperamentTests] = await Promise.all([
    ctx.db.query("kennel").take(1),
    ctx.db.query("litters").order("desc").take(100),
    ctx.db.query("galleryPhotos").withIndex("by_addedAt").order("desc").take(300),
    ctx.db.query("reviews").order("desc").take(300),
    ctx.db.query("mediaAppearances").withIndex("by_addedAt").order("desc").take(200),
    ctx.db.query("compatQuestions").withIndex("by_position").take(100),
    ctx.db.query("compatVerdicts").take(10),
    ctx.db.query("waitlistQuestions").withIndex("by_position").take(100),
    ctx.db.query("buyerQuestions").withIndex("by_position").take(100),
    ctx.db.query("blogPosts").withIndex("by_updatedAt").order("desc").take(100),
    ctx.db.query("pages").withIndex("by_updatedAt").order("desc").take(100),
    ctx.db.query("seoSettings").take(1),
    ctx.db.query("dogs").take(300),
    ctx.db.query("temperamentTests").withIndex("by_position").take(50),
  ]);
  const entries: Array<{ table: TranslatedTable; docId: string; title: string; source: Fields }> = [
    ...kennel.map((d) => ({ table: "kennel" as const, docId: d._id, title: d.name, source: SOURCE_FIELDS.kennel(d) })),
    ...litters.map((d) => ({ table: "litters" as const, docId: d._id, title: d.name, source: SOURCE_FIELDS.litters(d) })),
    ...gallery.map((d) => ({ table: "galleryPhotos" as const, docId: d._id, title: "Fotografie", source: SOURCE_FIELDS.galleryPhotos(d) })),
    ...reviews.map((d) => ({ table: "reviews" as const, docId: d._id, title: d.author, source: SOURCE_FIELDS.reviews(d) })),
    ...media.map((d) => ({ table: "mediaAppearances" as const, docId: d._id, title: d.title, source: SOURCE_FIELDS.mediaAppearances(d) })),
    ...compat.map((d) => ({ table: "compatQuestions" as const, docId: d._id, title: d.label, source: SOURCE_FIELDS.compatQuestions(d) })),
    ...verdicts
      .sort((a, b) => a.letter.localeCompare(b.letter))
      .map((d) => ({ table: "compatVerdicts" as const, docId: d._id, title: `Profil ${d.letter}`, source: SOURCE_FIELDS.compatVerdicts(d) })),
    ...waitlist.map((d) => ({ table: "waitlistQuestions" as const, docId: d._id, title: d.label, source: SOURCE_FIELDS.waitlistQuestions(d) })),
    ...buyer.map((d) => ({ table: "buyerQuestions" as const, docId: d._id, title: d.label, source: SOURCE_FIELDS.buyerQuestions(d) })),
    ...posts.map((d) => ({ table: "blogPosts" as const, docId: d._id, title: d.title, source: SOURCE_FIELDS.blogPosts(d) })),
    ...pages.map((d) => ({ table: "pages" as const, docId: d._id, title: d.title, source: SOURCE_FIELDS.pages(d) })),
    ...seo.map((d) => ({ table: "seoSettings" as const, docId: d._id, title: "Setări SEO", source: SOURCE_FIELDS.seoSettings(d) })),
    ...dogs
      .filter((d) => d.characterDescription)
      .map((d) => ({ table: "dogs" as const, docId: d._id, title: d.callName ?? d.name, source: SOURCE_FIELDS.dogs(d) })),
    ...temperamentTests.map((d) => ({ table: "temperamentTests" as const, docId: d._id, title: d.title, source: SOURCE_FIELDS.temperamentTests(d) })),
  ];
  return entries.filter((e) => Object.keys(e.source).length > 0);
}

async function allTranslations(ctx: QueryCtx): Promise<Map<string, Doc<"translations">>> {
  const rows = await ctx.db.query("translations").take(4000);
  return new Map(rows.map((r) => [`${r.table}|${r.docId}|${r.field}`, r]));
}

/** Every public text with its English version, for the translations page. */
export const list = query({
  args: {},
  handler: async (ctx): Promise<Item[]> => {
    await requireBreeder(ctx);
    const [docs, rows] = await Promise.all([allDocs(ctx), allTranslations(ctx)]);
    return docs.map((d) => ({
      table: d.table,
      docId: d.docId,
      title: d.title,
      fields: Object.entries(d.source).map(([field, ro]) => {
        const row = rows.get(`${d.table}|${d.docId}|${field}`);
        return {
          field,
          ro,
          en: row?.text ?? null,
          edited: row?.edited ?? false,
          outdated: row !== undefined && row.source !== ro,
        };
      }),
    }));
  },
});

/** Hand correction of one English text. It stays until the Romanian original changes. */
export const edit = mutation({
  args: { table: translatedTableV, docId: v.string(), field: v.string(), text: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const source = await loadSource(ctx, args.table, args.docId);
    const ro = source?.[args.field];
    if (!ro) throw new ConvexError({ code: "NOT_FOUND", message: "Textul nu mai există." });
    const text = requireText(args.text, "Traducerea", 10000);
    const row = (await translationRows(ctx, args.table, args.docId)).find((r) => r.field === args.field);
    const fields = { source: ro, text, edited: true, updatedAt: new Date().toISOString() };
    if (row) await ctx.db.patch("translations", row._id, fields);
    else await ctx.db.insert("translations", { table: args.table, docId: args.docId, field: args.field, ...fields });
    return null;
  },
});

/** Throws away the English texts of one item, including hand corrections, and translates again. */
export const retranslate = mutation({
  args: { table: translatedTableV, docId: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await deleteTranslations(ctx, args.table, args.docId);
    await queueTranslation(ctx, args.table, args.docId);
    return null;
  },
});

async function queueMissing(ctx: MutationCtx): Promise<number> {
  const [docs, rows] = await Promise.all([allDocs(ctx), allTranslations(ctx)]);
  let queued = 0;
  for (const d of docs) {
    const missing = Object.entries(d.source).some(
      ([field, ro]) => rows.get(`${d.table}|${d.docId}|${field}`)?.source !== ro,
    );
    if (!missing) continue;
    // Spread the calls out so the AI gateway is not hit all at once.
    await queueTranslation(ctx, d.table, d.docId, queued * 400);
    queued += 1;
  }
  return queued;
}

/** Translates every text that has no English version yet (or whose original changed). */
export const translateMissing = mutation({
  args: {},
  handler: async (ctx): Promise<number> => {
    await requireBreeder(ctx);
    return await queueMissing(ctx);
  },
});

/** One-off initial translation of existing content. */
export const backfill = internalMutation({
  args: {},
  handler: async (ctx): Promise<number> => await queueMissing(ctx),
});

/** Drops the AI translation of one item and translates it again (admin tool). */
export const redo = internalMutation({
  args: { table: translatedTableV, docId: v.string() },
  handler: async (ctx, args) => {
    await deleteTranslations(ctx, args.table, args.docId);
    await queueTranslation(ctx, args.table, args.docId);
    return null;
  },
});

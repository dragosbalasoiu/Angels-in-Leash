import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { pageTextFields } from "../shared/pageBlocks";
import { FIXED_SEO_KEYS } from "../shared/seo";
import type { Locale, TranslatedTable } from "../shared/validators";

/** Romanian source texts of one document, keyed by field path (e.g. "options.A.text"). */
export type Fields = Record<string, string>;

function compact(entries: Array<[string, string | undefined | null]>): Fields {
  const out: Fields = {};
  for (const [key, value] of entries) {
    const text = value?.trim();
    if (text) out[key] = text;
  }
  return out;
}

type LetterOption = { key: "A" | "B" | "C"; text: string; meaning?: string };

function optionFields(options: LetterOption[]): Array<[string, string | undefined]> {
  return options.flatMap((o): Array<[string, string | undefined]> => [
    [`options.${o.key}.text`, o.text],
    [`options.${o.key}.meaning`, o.meaning],
  ]);
}

/** Which texts of each document are shown to visitors and so get translated. */
export const SOURCE_FIELDS = {
  kennel: (d: Doc<"kennel">) =>
    compact([["tagline", d.tagline], ["breed", d.breed], ["about", d.about]]),
  breeds: (d: Doc<"breeds">) =>
    compact([
      ["name", d.name],
      ["shortName", d.shortName],
      ["summary", d.summary],
      ...pageTextFields({ title: d.name, description: d.summary, blocks: d.blocks ?? [] }),
      ["seo.title", d.seo?.title],
    ]),
  litters: (d: Doc<"litters">) => compact([["description", d.description]]),
  galleryPhotos: (d: Doc<"galleryPhotos">) => compact([["caption", d.caption]]),
  reviews: (d: Doc<"reviews">) => compact([["body", d.body]]),
  mediaAppearances: (d: Doc<"mediaAppearances">) =>
    compact([
      ["title", d.title],
      ["description", d.description],
    ]),
  compatQuestions: (d: Doc<"compatQuestions">) =>
    compact([["section", d.section], ["label", d.label], ...optionFields(d.options)]),
  compatVerdicts: (d: Doc<"compatVerdicts">) =>
    compact([["title", d.title], ["subtitle", d.subtitle], ["body", d.body]]),
  waitlistQuestions: (d: Doc<"waitlistQuestions">) =>
    compact([
      ["label", d.label],
      ["help", d.help],
      ["options", d.kind === "select" ? d.options : undefined],
    ]),
  buyerQuestions: (d: Doc<"buyerQuestions">) =>
    compact([["section", d.section], ["label", d.label], ...optionFields(d.options)]),
  blogPosts: (d: Doc<"blogPosts">) =>
    compact([
      ["title", d.title],
      ["excerpt", d.excerpt],
      ["body", d.body],
      ["seo.title", d.seo?.title],
      ["seo.description", d.seo?.description],
    ]),
  pages: (d: Doc<"pages">) => compact([...pageTextFields(d), ["seo.title", d.seo?.title]]),
  seoSettings: (d: Doc<"seoSettings">) =>
    compact([
      ["defaultDescription", d.defaultDescription],
      ["areaServed", d.areaServed],
      ...FIXED_SEO_KEYS.flatMap((k): Array<[string, string | undefined]> => [
        [`fixedPages.${k}.title`, d.fixedPages?.[k]?.title],
        [`fixedPages.${k}.description`, d.fixedPages?.[k]?.description],
      ]),
    ]),
  dogs: (d: Doc<"dogs">) => compact([["characterDescription", d.characterDescription]]),
  temperamentTests: (d: Doc<"temperamentTests">) =>
    compact([
      ["title", d.title],
      ["shortTitle", d.shortTitle],
    ]),
} satisfies { [T in TranslatedTable]: (doc: Doc<T>) => Fields };

async function getDoc<T extends TranslatedTable>(
  ctx: QueryCtx,
  table: T,
  docId: string,
): Promise<Doc<T> | null> {
  const id = ctx.db.normalizeId(table, docId);
  return id ? await ctx.db.get(table, id) : null;
}

/** Current Romanian texts of a document, or null when it no longer exists. */
export async function loadSource(
  ctx: QueryCtx,
  table: TranslatedTable,
  docId: string,
): Promise<Fields | null> {
  switch (table) {
    case "kennel": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.kennel(doc) : null;
    }
    case "breeds": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.breeds(doc) : null;
    }
    case "litters": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.litters(doc) : null;
    }
    case "galleryPhotos": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.galleryPhotos(doc) : null;
    }
    case "reviews": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.reviews(doc) : null;
    }
    case "mediaAppearances": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.mediaAppearances(doc) : null;
    }
    case "compatQuestions": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.compatQuestions(doc) : null;
    }
    case "compatVerdicts": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.compatVerdicts(doc) : null;
    }
    case "waitlistQuestions": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.waitlistQuestions(doc) : null;
    }
    case "buyerQuestions": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.buyerQuestions(doc) : null;
    }
    case "blogPosts": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.blogPosts(doc) : null;
    }
    case "pages": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.pages(doc) : null;
    }
    case "seoSettings": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.seoSettings(doc) : null;
    }
    case "dogs": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.dogs(doc) : null;
    }
    case "temperamentTests": {
      const doc = await getDoc(ctx, table, docId);
      return doc ? SOURCE_FIELDS.temperamentTests(doc) : null;
    }
  }
}

export async function translationRows(ctx: QueryCtx, table: TranslatedTable, docId: string) {
  return await ctx.db
    .query("translations")
    .withIndex("by_table_and_docId", (q) => q.eq("table", table).eq("docId", docId))
    // Built pages can carry many texts (one row per block field).
    .take(500);
}

/** Fields with no translation yet, or whose Romanian text changed since. */
export function pendingFields(source: Fields, rows: Doc<"translations">[]): Fields {
  const byField = new Map(rows.map((r) => [r.field, r]));
  const out: Fields = {};
  for (const [field, text] of Object.entries(source)) {
    if (byField.get(field)?.source !== text) out[field] = text;
  }
  return out;
}

/** Translates a document's changed texts in the background. Call after every save. */
export async function queueTranslation(
  ctx: MutationCtx,
  table: TranslatedTable,
  docId: string,
  delayMs = 0,
) {
  await ctx.scheduler.runAfter(delayMs, internal.translations.run, { table, docId });
}

export async function deleteTranslations(ctx: MutationCtx, table: TranslatedTable, docId: string) {
  for (const row of await translationRows(ctx, table, docId)) {
    await ctx.db.delete("translations", row._id);
  }
}

export type Translator = {
  text: (field: string, ro: string) => string;
  opt: (field: string, ro: string | undefined | null) => string | null;
};

const IDENTITY: Translator = { text: (_f, ro) => ro, opt: (_f, ro) => ro ?? null };

/**
 * Picks the English text for visitors who chose English. Falls back to the
 * Romanian original when no translation exists or it was made from older text.
 */
export async function translator(
  ctx: QueryCtx,
  table: TranslatedTable,
  docId: string,
  locale: Locale | undefined,
): Promise<Translator> {
  if (locale !== "en") return IDENTITY;
  const rows = await translationRows(ctx, table, docId);
  const byField = new Map(rows.map((r) => [r.field, r]));
  const text = (field: string, ro: string) => {
    const row = byField.get(field);
    return row && row.source === ro.trim() ? row.text : ro;
  };
  return { text, opt: (field, ro) => (ro ? text(field, ro) : null) };
}

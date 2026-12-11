import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { cleanPageSeo, dropSeoImage } from "../lib/seo";
import { deleteTranslations, queueTranslation } from "../lib/translations";
import { notFound, optionalText, requireText } from "../lib/validate";
import { blockImageIds, isReservedSlug, pageBlockV, pageTextFields, validateBlocks, type PageBlock } from "../shared/pageBlocks";
import { pageSeoV } from "../shared/seo";
import { SYSTEM_PAGES, systemPageKeyV, type SystemPageKey } from "../shared/systemPages";
import { slugify } from "../shared/slug";
import { postStatusV } from "../shared/validators";

/** Storage id → URL for every image on a page, so the editor and site can show them. */
export async function imageUrls(ctx: QueryCtx, blocks: PageBlock[]): Promise<Record<string, string>> {
  const ids = [...new Set(blocks.flatMap(blockImageIds))];
  const urls = await Promise.all(ids.map(async (id) => [id, await ctx.storage.getUrl(id)] as const));
  const out: Record<string, string> = {};
  for (const [id, url] of urls) if (url) out[id] = url;
  return out;
}

/** All pages (drafts too), newest edit first. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "customPages");
    const pages = await ctx.db.query("pages").withIndex("by_updatedAt").order("desc").take(200);
    return pages.map((p) => ({
      _id: p._id,
      slug: p.slug,
      title: p.title,
      status: p.status,
      showInNav: p.showInNav,
      blockCount: p.blocks.length,
      updatedAt: p.updatedAt,
      systemKey: p.systemKey && p.systemKey !== "about" ? p.systemKey : null,
    }));
  },
});

/** One page for the editor; null when the id is malformed or gone. */
export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "customPages");
    const id = ctx.db.normalizeId("pages", args.id);
    const page = id ? await ctx.db.get("pages", id) : null;
    if (!page) return null;
    return {
      ...page,
      description: page.description ?? "",
      systemKey: page.systemKey && page.systemKey !== "about" ? page.systemKey : null,
      images: await imageUrls(ctx, page.blocks),
      seo: page.seo ?? {},
      seoImageUrl: page.seo?.image ? await ctx.storage.getUrl(page.seo.image) : null,
    };
  },
});

/** Public URL of an image just uploaded into a block. */
export const imageUrl = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "customPages");
    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) throw new ConvexError({ code: "NOT_FOUND", message: "Imaginea nu a fost găsită." });
    return url;
  },
});

async function uniqueSlug(ctx: MutationCtx, wanted: string, self?: Id<"pages">): Promise<string> {
  const base = slugify(wanted) || "pagina";
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (isReservedSlug(slug)) continue;
    const taken = await ctx.db.query("pages").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
    if (!taken || taken._id === self) return slug;
  }
  throw new ConvexError({ code: "CONFLICT", message: "Adresa paginii este deja folosită." });
}

export const create = mutation({
  args: { title: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "customPages");
    const title = requireText(args.title, "Titlul", 120);
    return await ctx.db.insert("pages", {
      slug: await uniqueSlug(ctx, title),
      title,
      blocks: [],
      status: "ciorna",
      showInNav: false,
      updatedAt: new Date().toISOString(),
    });
  },
});

/** Deletes uploaded images that the new layout no longer uses. */
async function dropUnusedImages(ctx: MutationCtx, before: PageBlock[], after: PageBlock[]) {
  const kept = new Set(after.flatMap(blockImageIds));
  for (const id of new Set(before.flatMap(blockImageIds))) {
    if (!kept.has(id)) await ctx.storage.delete(id);
  }
}

export const save = mutation({
  args: {
    id: v.id("pages"),
    title: v.string(),
    slug: v.string(),
    description: v.optional(v.string()),
    blocks: v.array(pageBlockV),
    status: postStatusV,
    showInNav: v.boolean(),
    seo: v.optional(pageSeoV),
  },
  handler: async (ctx, { id, ...args }) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "customPages");
    const page = await ctx.db.get("pages", id);
    if (!page) notFound("Pagina");
    const problem = validateBlocks(args.blocks);
    if (problem) throw new ConvexError({ code: "BAD_REQUEST", message: problem });
    if (args.status === "publicat" && args.blocks.length === 0) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Adaugă cel puțin un bloc înainte să publici." });
    }
    const isSystem = page.systemKey !== undefined;
    if (isSystem && args.blocks.length === 0) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Pagina trebuie să aibă cel puțin un bloc." });
    }
    const now = new Date().toISOString();
    const patch: Partial<Doc<"pages">> = {
      title: requireText(args.title, "Titlul", 120),
      // Built-in pages keep their address, stay live and are already in the menu.
      slug: isSystem ? page.slug : await uniqueSlug(ctx, args.slug || args.title, id),
      description: optionalText(args.description, 300),
      blocks: args.blocks,
      status: isSystem ? "publicat" : args.status,
      showInNav: isSystem ? false : args.showInNav,
      updatedAt: now,
      publishedAt: isSystem || args.status === "publicat" ? (page.publishedAt ?? now) : page.publishedAt,
      seo: await cleanPageSeo(ctx, args.seo, page.seo, { withDescription: false }),
    };
    await dropUnusedImages(ctx, page.blocks, args.blocks);
    await ctx.db.patch("pages", id, patch);
    await queueTranslation(ctx, "pages", id);
    return patch.slug ?? page.slug;
  },
});

export const remove = mutation({
  args: { id: v.id("pages") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "customPages");
    const page = await ctx.db.get("pages", args.id);
    if (!page) notFound("Pagina");
    if (page.systemKey) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Paginile site-ului nu pot fi șterse. Le poți readuce la conținutul original." });
    }
    await dropUnusedImages(ctx, page.blocks, []);
    await dropSeoImage(ctx, page.seo);
    await ctx.db.delete("pages", args.id);
    await deleteTranslations(ctx, "pages", args.id);
    return null;
  },
});

// ---------------------------------------------------------------- built-in pages

async function kennelInfo(ctx: QueryCtx) {
  const kennel = await ctx.db.query("kennel").first();
  return {
    name: kennel?.name ?? "Canisa",
    email: kennel?.email ?? null,
    city: kennel?.city ?? null,
    breed: kennel?.breed ?? null,
  };
}

/** The original content of a built-in page, with its ready-made English texts as translations. */
async function writeOriginal(ctx: MutationCtx, key: SystemPageKey, id: Id<"pages"> | null): Promise<Id<"pages">> {
  const def = SYSTEM_PAGES[key];
  const kennel = await kennelInfo(ctx);
  const fields = {
    title: def.title.ro,
    description: def.description.ro,
    blocks: def.blocks("ro", kennel),
    updatedAt: new Date().toISOString(),
  };
  let pageId = id;
  if (pageId) {
    await ctx.db.patch("pages", pageId, fields);
    await deleteTranslations(ctx, "pages", pageId);
  } else {
    pageId = await ctx.db.insert("pages", {
      ...fields,
      slug: def.slug,
      status: "publicat",
      showInNav: false,
      publishedAt: fields.updatedAt,
      systemKey: key,
    });
  }
  // Both language versions share block ids, so their fields line up one to one.
  const english = new Map(pageTextFields({ ...def, title: def.title.en, description: def.description.en, blocks: def.blocks("en", kennel) }));
  for (const [field, ro] of pageTextFields(fields)) {
    const source = ro?.trim();
    const text = english.get(field)?.trim();
    if (!source || !text) continue;
    await ctx.db.insert("translations", {
      table: "pages",
      docId: pageId,
      field,
      source,
      text,
      edited: false,
      updatedAt: fields.updatedAt,
    });
  }
  return pageId;
}

/** Opens a built-in page in the editor, creating it from the original content the first time. */
export const openSystem = mutation({
  args: { key: systemPageKeyV },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "customPages");
    const existing = await ctx.db
      .query("pages")
      .withIndex("by_systemKey", (q) => q.eq("systemKey", args.key))
      .first();
    return existing?._id ?? (await writeOriginal(ctx, args.key, null));
  },
});

/** Throws away the breeder's changes to a built-in page. */
export const resetSystem = mutation({
  args: { id: v.id("pages") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "customPages");
    const page = await ctx.db.get("pages", args.id);
    if (!page) notFound("Pagina");
    if (!page.systemKey || page.systemKey === "about") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Doar paginile site-ului au un conținut original." });
    }
    await dropUnusedImages(ctx, page.blocks, []);
    await writeOriginal(ctx, page.systemKey, page._id);
    return null;
  },
});

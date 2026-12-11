import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import { imageUrls } from "./admin/pages";
import { hasFeature } from "./lib/features";
import { translator, type Translator } from "./lib/translations";
import { translateBlock } from "./shared/pageBlocks";
import type { PageSeo } from "./shared/seo";
import { SYSTEM_PAGES, systemPageKeyV } from "./shared/systemPages";
import { localeV } from "./shared/validators";

/** Google title override, hide flag and share image of a page or article, for the head tags. */
export async function publicSeo(ctx: QueryCtx, seo: PageSeo | undefined, t: Translator) {
  return {
    seoTitle: t.opt("seo.title", seo?.title),
    noindex: seo?.noindex === true,
    shareImageUrl: seo?.image ? await ctx.storage.getUrl(seo.image) : null,
  };
}

/** One published page by its address, in the visitor's language; null for drafts and unknown slugs. */
export const bySlug = query({
  args: { slug: v.string(), locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "customPages"))) return null;
    const page = await ctx.db
      .query("pages")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    // Built-in pages live at their own addresses, never under /p/.
    if (!page || page.status !== "publicat" || page.systemKey) return null;
    const t = await translator(ctx, "pages", page._id, args.locale);
    return {
      _id: page._id,
      slug: page.slug,
      title: t.text("title", page.title),
      description: t.opt("description", page.description),
      blocks: page.blocks.map((b) => translateBlock(b, t.text)),
      images: await imageUrls(ctx, page.blocks),
      ...(await publicSeo(ctx, page.seo, t)),
    };
  },
});

/** Published pages the breeder chose to show in the public menu. */
export const navLinks = query({
  args: { locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "customPages"))) return [];
    const pages = await ctx.db
      .query("pages")
      .withIndex("by_showInNav_and_status", (q) => q.eq("showInNav", true).eq("status", "publicat"))
      .take(6);
    return await Promise.all(
      pages.map(async (p) => {
        const t = await translator(ctx, "pages", p._id, args.locale);
        return { slug: p.slug, title: t.text("title", p.title) };
      }),
    );
  },
});

/** A built-in page (home, about, contact, policies): the breeder's edited version, or the original content. */
export const system = query({
  args: { key: systemPageKeyV, locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    const page = await ctx.db
      .query("pages")
      .withIndex("by_systemKey", (q) => q.eq("systemKey", args.key))
      .first();
    if (page) {
      const t = await translator(ctx, "pages", page._id, args.locale);
      return {
        title: t.text("title", page.title),
        description: t.opt("description", page.description),
        blocks: page.blocks.map((b) => translateBlock(b, t.text)),
        images: await imageUrls(ctx, page.blocks),
        ...(await publicSeo(ctx, page.seo, t)),
      };
    }
    const kennel = await ctx.db.query("kennel").first();
    const def = SYSTEM_PAGES[args.key];
    const locale = args.locale ?? "ro";
    return {
      title: def.title[locale],
      description: def.description[locale],
      blocks: def.blocks(locale, {
        name: kennel?.name ?? "Canisa",
        email: kennel?.email ?? null,
        city: kennel?.city ?? null,
        breed: kennel?.breed ?? null,
      }),
      images: {},
      seoTitle: null,
      noindex: false,
      shareImageUrl: null,
    };
  },
});

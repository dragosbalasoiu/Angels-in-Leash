import { v } from "convex/values";
import { query } from "./_generated/server";
import { imageUrls } from "./admin/pages";
import { translator } from "./lib/translations";
import { publicSeo } from "./pages";
import { translateBlock } from "./shared/pageBlocks";
import { localeV } from "./shared/validators";

/** Public breeds of the kennel, ordered by position. */
export const listPublic = query({
  args: { locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    const breeds = await ctx.db
      .query("breeds")
      .withIndex("by_isPublic_and_position", (q) => q.eq("isPublic", true))
      .take(10);
    return await Promise.all(
      breeds.map(async (b) => {
        const [t, coverImageUrl] = await Promise.all([
          translator(ctx, "breeds", b._id, args.locale),
          b.coverImage ? ctx.storage.getUrl(b.coverImage) : null,
        ]);
        return {
          _id: b._id,
          slug: b.slug,
          name: t.text("name", b.name),
          shortName: t.opt("shortName", b.shortName),
          summary: t.opt("summary", b.summary),
          coverImageUrl,
        };
      }),
    );
  },
});

/** Public breed detail page by slug, in the visitor's language. */
export const bySlug = query({
  args: { slug: v.string(), locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    const breed = await ctx.db
      .query("breeds")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!breed || !breed.isPublic) return null;
    const blocks = breed.blocks ?? [];
    const [t, coverImageUrl, images] = await Promise.all([
      translator(ctx, "breeds", breed._id, args.locale),
      breed.coverImage ? ctx.storage.getUrl(breed.coverImage) : null,
      imageUrls(ctx, blocks),
    ]);
    return {
      _id: breed._id,
      slug: breed.slug,
      name: t.text("name", breed.name),
      shortName: t.opt("shortName", breed.shortName),
      summary: t.opt("summary", breed.summary),
      blocks: blocks.map((b) => translateBlock(b, t.text)),
      images,
      coverImageUrl,
      ...(await publicSeo(ctx, breed.seo, t)),
    };
  },
});

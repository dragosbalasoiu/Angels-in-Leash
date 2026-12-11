import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { query } from "./_generated/server";
import { hasFeature } from "./lib/features";
import { translator } from "./lib/translations";
import { publicSeo } from "./pages";
import { localeV } from "./shared/validators";

/** Published posts, newest first, in the visitor's language. */
export const list = query({
  args: { locale: v.optional(localeV), paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "blog"))) {
      return { page: [], isDone: true, continueCursor: "" };
    }
    const result = await ctx.db
      .query("blogPosts")
      .withIndex("by_status_and_publishedAt", (q) => q.eq("status", "publicat"))
      .order("desc")
      .paginate(args.paginationOpts);
    return {
      ...result,
      page: await Promise.all(
        result.page.map(async (p) => {
          const t = await translator(ctx, "blogPosts", p._id, args.locale);
          return {
            _id: p._id,
            slug: p.slug,
            title: t.text("title", p.title),
            excerpt: t.opt("excerpt", p.excerpt),
            category: p.category ?? null,
            publishedAt: p.publishedAt ?? p.updatedAt,
            coverUrl: p.cover ? await ctx.storage.getUrl(p.cover) : null,
          };
        }),
      ),
    };
  },
});

/** One published post by its address; null for drafts and unknown slugs. */
export const bySlug = query({
  args: { slug: v.string(), locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "blog"))) return null;
    const post = await ctx.db
      .query("blogPosts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!post || post.status !== "publicat") return null;
    const t = await translator(ctx, "blogPosts", post._id, args.locale);
    const breed = post.breedId ? await ctx.db.get("breeds", post.breedId) : null;
    const faqs = (post.faqs ?? []).map((item, i) => ({
      q: t.text(`faqs.${i}.q`, item.q),
      a: t.text(`faqs.${i}.a`, item.a),
    }));
    return {
      _id: post._id,
      slug: post.slug,
      title: t.text("title", post.title),
      excerpt: t.opt("excerpt", post.excerpt),
      body: t.text("body", post.body),
      category: post.category ?? null,
      breed: breed ? { name: breed.name, slug: breed.slug } : null,
      faqs,
      publishedAt: post.publishedAt ?? post.updatedAt,
      updatedAt: post.updatedAt,
      coverUrl: post.cover ? await ctx.storage.getUrl(post.cover) : null,
      seoDescription: t.opt("seo.description", post.seo?.description),
      ...(await publicSeo(ctx, post.seo, t)),
    };
  },
});

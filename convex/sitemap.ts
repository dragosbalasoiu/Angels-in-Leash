import { query } from "./_generated/server";
import { getKennelConfig } from "./lib/features";
import { isTranslatablePublicPath, toEnglishPath } from "./shared/i18nPaths";
import { FIXED_SEO_KEYS, FIXED_SEO_PAGES } from "./shared/seo";
import { SYSTEM_PAGE_KEYS, SYSTEM_PAGES } from "./shared/systemPages";

// Generous caps: the sitemap is read on demand by crawlers, never subscribed.
const MAX_PAGES = 500;
const MAX_POSTS = 2000;

type Entry = { path: string; lastmod: string | null };
type SitemapEntry = Entry & { enPath: string | null };

/** Every public address Google should index, with its last change. Hidden pages and drafts are left out. */
export const entries = query({
  args: {},
  handler: async (ctx): Promise<SitemapEntry[]> => {
    const [pages, posts, seo, breeds, breeders, litters, config] = await Promise.all([
      ctx.db.query("pages").withIndex("by_updatedAt").order("desc").take(MAX_PAGES),
      ctx.db
        .query("blogPosts")
        .withIndex("by_status_and_publishedAt", (q) => q.eq("status", "publicat"))
        .order("desc")
        .take(MAX_POSTS),
      ctx.db.query("seoSettings").first(),
      ctx.db.query("breeds").withIndex("by_isPublic_and_position", (q) => q.eq("isPublic", true)).take(10),
      ctx.db.query("dogs").withIndex("by_kind_and_isPublic", (q) => q.eq("kind", "reproducator").eq("isPublic", true)).take(100),
      ctx.db.query("litters").withIndex("by_isPublic", (q) => q.eq("isPublic", true)).take(100),
      getKennelConfig(ctx),
    ]);

    const system: Entry[] = [];
    for (const key of SYSTEM_PAGE_KEYS) {
      const edited = pages.find((p) => p.systemKey === key);
      if (edited?.seo?.noindex) continue;
      system.push({ path: SYSTEM_PAGES[key].path, lastmod: edited?.updatedAt ?? null });
    }

    const breedEntries: Entry[] = [];
    if (breeds.length > 1) {
      breedEntries.push({ path: "/rase", lastmod: breeds[0]?.updatedAt ?? null });
    }
    for (const b of breeds) {
      if (b.seo?.noindex) continue;
      breedEntries.push({ path: `/rase/${b.slug}`, lastmod: b.updatedAt });
    }

    const fixed: Entry[] = FIXED_SEO_KEYS.filter((key) => {
      if (key === "blog") return config.features.blog;
      if (key === "waitlist") return config.features.waitlist;
      if (key === "compat") return config.features.compatQuiz;
      return true;
    }).map((key) => ({
      path: FIXED_SEO_PAGES[key].path,
      lastmod: key === "blog" ? (posts[0]?.publishedAt ?? null) : (seo?.updatedAt ?? null),
    }));

    const custom: Entry[] = pages
      .filter((p) => !p.systemKey && p.status === "publicat" && !p.seo?.noindex)
      .map((p) => ({ path: `/p/${p.slug}`, lastmod: p.updatedAt }));

    const articles: Entry[] = config.features.blog
      ? posts.filter((p) => !p.seo?.noindex).map((p) => ({ path: `/ghiduri/${p.slug}`, lastmod: p.updatedAt }))
      : [];

    const dogEntries: Entry[] = breeders.map((d) => ({
      path: `/caini/${d.slug ?? d._id}`,
      lastmod: null,
    }));

    const litterEntries: Entry[] = litters.map((l) => ({
      path: `/fatari/${l.slug ?? l._id}`,
      lastmod: null,
    }));

    const all = [...system, ...breedEntries, ...dogEntries, ...litterEntries, ...fixed, ...custom, ...articles];
    return all.map((e) => ({
      ...e,
      enPath: config.features.translations && isTranslatablePublicPath(e.path) ? toEnglishPath(e.path) : null,
    }));
  },
});

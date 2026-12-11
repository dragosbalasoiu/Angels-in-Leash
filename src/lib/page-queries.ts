import { convexQuery } from "@convex-dev/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/convex/_generated/api.js";
import type { PageBlock } from "@/convex/shared/pageBlocks.ts";
import type { SystemPageKey } from "@/convex/shared/systemPages.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { resolveHead } from "@/lib/seo-head.ts";
import { collectFaqLd } from "@/lib/structured-data.ts";

/** Data behind the live blocks; shared by route loaders (SSR) and the blocks themselves. */
export const liveQueries = {
  breeders: () => convexQuery(api.publicSite.breeders, {}),
  litters: (locale: Locale) => convexQuery(api.publicSite.currentLitters, { locale }),
  photos: (locale: Locale) => convexQuery(api.publicSite.gallery, { locale }),
  reviews: (locale: Locale) => convexQuery(api.publicSite.reviews, { locale }),
  media: (locale: Locale) => convexQuery(api.publicSite.media, { locale, highlightsOnly: true }),
};

export const systemPageQuery = (key: SystemPageKey, locale: Locale) =>
  convexQuery(api.pages.system, { key, locale });

/** Loads what the page's live blocks show, so they are in the server HTML. */
export async function prefetchLiveData(queryClient: QueryClient, blocks: PageBlock[], locale: Locale) {
  const types = new Set(blocks.map((b) => b.type));
  await Promise.all([
    types.has("breeders") ? queryClient.ensureQueryData(liveQueries.breeders()) : null,
    types.has("litters") ? queryClient.ensureQueryData(liveQueries.litters(locale)) : null,
    // The cover photo falls back to the newest gallery photo.
    types.has("photos") || types.has("coverPhoto") ? queryClient.ensureQueryData(liveQueries.photos(locale)) : null,
    types.has("reviews") ? queryClient.ensureQueryData(liveQueries.reviews(locale)) : null,
    types.has("media") ? queryClient.ensureQueryData(liveQueries.media(locale)) : null,
  ]);
}

/** Loader body for a built-in page: its blocks plus the live data they show. Returns the head metadata. */
export async function loadSystemPage(context: { queryClient: QueryClient; locale: Locale }, key: SystemPageKey) {
  const page = await context.queryClient.ensureQueryData(systemPageQuery(key, context.locale));
  await prefetchLiveData(context.queryClient, page.blocks, context.locale);
  const head = await resolveHead(context, {
    title: page.title,
    seoTitle: page.seoTitle,
    description: page.description,
    noindex: page.noindex,
    image: page.shareImageUrl,
  });
  return { ...head, faqLd: collectFaqLd(page.blocks) };
}

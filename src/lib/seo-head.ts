import { convexQuery } from "@convex-dev/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/convex/_generated/api.js";
import { applyTitleTemplate, FIXED_SEO_PAGES, type FixedSeoKey } from "@/convex/shared/seo.ts";
import { isTranslatablePublicPath, toEnglishPath } from "@/convex/shared/i18nPaths.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { breadcrumbLd, jsonLdScripts, type Crumb, type JsonLd } from "@/lib/structured-data.ts";

export const seoSiteQuery = (locale: Locale) => convexQuery(api.seo.site, { locale });

/** What a page knows about itself; the site settings fill the gaps. */
export type HeadInput = {
  /** Page name, run through the title pattern unless `seoTitle` is set. */
  title: string;
  /** Exact Google title chosen by the breeder. */
  seoTitle?: string | null;
  description?: string | null;
  noindex?: boolean;
  image?: string | null;
};

export type ResolvedHead = {
  title: string;
  /** Short page name, used in breadcrumbs. */
  name: string;
  siteName: string;
  description: string;
  noindex: boolean;
  image: string | null;
};

/** Loader step: final title, description, indexing and share image for one page. */
export async function resolveHead(
  context: { queryClient: QueryClient; locale: Locale },
  input: HeadInput,
): Promise<ResolvedHead> {
  const site = await context.queryClient.ensureQueryData(seoSiteQuery(context.locale));
  return {
    title: input.seoTitle?.trim() || applyTitleTemplate(site.titleTemplate, input.title, site.kennelName),
    name: input.title,
    siteName: site.kennelName,
    description: input.description?.trim() || site.defaultDescription || "",
    noindex: input.noindex === true,
    image: input.image ?? site.shareImageUrl ?? null,
  };
}

/** Loader step for a page outside the page editor (blog list, reservations, test): texts from Setări → SEO. */
export async function loadFixedHead(context: { queryClient: QueryClient; locale: Locale }, key: FixedSeoKey) {
  const site = await context.queryClient.ensureQueryData(seoSiteQuery(context.locale));
  const fixed = site.fixed[key];
  return await resolveHead(context, {
    title: FIXED_SEO_PAGES[key].title[context.locale],
    seoTitle: fixed.seoTitle,
    description: fixed.description,
  });
}

type HeadExtras = {
  /** Pages between home and this one in the breadcrumb (e.g. Blog for an article). */
  parents?: Crumb[];
  /** Page-specific structured data (business, article…). */
  ld?: JsonLd[];
  ogType?: "website" | "article";
};

/** Head tags of a public page: title, description, canonical, share tags, structured data and optional noindex. */
export function pageHead(
  locale: Locale | undefined,
  head: ResolvedHead | undefined,
  canonical: string,
  origin: string,
  extras: HeadExtras = {},
) {
  const translatable = isTranslatablePublicPath(canonical);
  const roPath = canonical;
  const enPath = translatable ? toEnglishPath(canonical) : canonical;
  const activePath = locale === "en" ? enPath : roPath;
  const url = `${origin}${activePath}`;
  const title = head?.title ?? head?.siteName ?? "Canisă";
  const description = head?.description ?? "";
  // The home page needs no breadcrumb; every other page gets Home → … → itself.
  const crumbs =
    canonical !== "/" && head
      ? breadcrumbLd(
          origin,
          locale,
          [...(extras.parents ?? []), { name: head.name, path: canonical }].map((c) => ({
            name: c.name,
            path: locale === "en" && isTranslatablePublicPath(c.path) ? toEnglishPath(c.path) : c.path,
          })),
        )
      : null;
  return {
    meta: [
      { property: "og:url", content: url },
      { property: "og:type", content: extras.ogType ?? "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title },
      { property: "og:title", content: title },
      { name: "twitter:title", content: title },
      { property: "og:locale", content: locale === "en" ? "en_GB" : "ro_RO" },
      ...(head?.siteName ? [{ property: "og:site_name", content: head.siteName }] : []),
      ...(description
        ? [
            { name: "description", content: description },
            { property: "og:description", content: description },
            { name: "twitter:description", content: description },
          ]
        : []),
      ...(head?.image
        ? [
            { property: "og:image", content: head.image },
            { name: "twitter:image", content: head.image },
          ]
        : []),
      ...(head?.noindex ? [{ name: "robots", content: "noindex" }] : []),
    ],
    links: [
      { rel: "canonical", href: url },
      ...(translatable
        ? [
            { rel: "alternate", hrefLang: "ro", href: `${origin}${roPath}` },
            { rel: "alternate", hrefLang: "en", href: `${origin}${enPath}` },
            { rel: "alternate", hrefLang: "x-default", href: `${origin}${roPath}` },
          ]
        : []),
    ],
    // Hidden pages carry no structured data: Google would ignore it anyway.
    scripts: head?.noindex ? [] : jsonLdScripts([...(crumbs ? [crumbs] : []), ...(extras.ld ?? [])]),
  };
}

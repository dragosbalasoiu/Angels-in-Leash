import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api.js";
import type { DayCode } from "@/convex/shared/seo.ts";
import type { Locale } from "@/lib/i18n/locale.ts";

/** Structured data (schema.org JSON-LD) that Google reads for rich results. */
export type JsonLd = Record<string, unknown>;
export type Crumb = { name: string; path: string };

type SeoSite = FunctionReturnType<typeof api.seo.site>;

const SCHEMA_DAYS: Record<DayCode, string> = {
  Mo: "Monday",
  Tu: "Tuesday",
  We: "Wednesday",
  Th: "Thursday",
  Fr: "Friday",
  Sa: "Saturday",
  Su: "Sunday",
};

const HOME_CRUMB: Record<Locale, string> = { ro: "Acasă", en: "Home" };

/** `<script type="application/ld+json">` tags; `<` is escaped so text can never close the script. */
export function jsonLdScripts(items: JsonLd[]) {
  return items.map((item) => ({
    type: "application/ld+json",
    children: JSON.stringify(item).replace(/</g, "\\u003c"),
  }));
}

/** Home → parents → current page. */
export function breadcrumbLd(origin: string, locale: Locale | undefined, trail: Crumb[]): JsonLd {
  const all = [{ name: HOME_CRUMB[locale ?? "ro"], path: "/" }, ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${origin}${c.path}`,
    })),
  };
}

/** The kennel as a local business, plus the website itself. Shown on the home page. */
export function kennelLd(origin: string, locale: Locale, site: SeoSite, description: string): JsonLd[] {
  const b = site.business;
  const id = `${origin}/#canisa`;
  const address = b.address
    ? {
        "@type": "PostalAddress",
        streetAddress: b.address.street,
        addressLocality: b.address.locality,
        addressRegion: b.address.region,
        postalCode: b.address.postalCode,
        addressCountry: b.address.country,
      }
    : b.city
      ? { "@type": "PostalAddress", addressLocality: b.city, addressCountry: "RO" }
      : undefined;
  const hours =
    b.hours && !b.hours.byAppointment && b.hours.opens && b.hours.closes
      ? [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: b.hours.days.map((d) => SCHEMA_DAYS[d]),
            opens: b.hours.opens,
            closes: b.hours.closes,
          },
        ]
      : undefined;
  const business: JsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": id,
    name: site.kennelName,
    description: description || undefined,
    url: `${origin}/`,
    logo: b.logoUrl ?? undefined,
    image: b.imageUrl ?? b.logoUrl ?? undefined,
    telephone: b.phone ?? undefined,
    email: b.email ?? undefined,
    address,
    areaServed: b.areaServed ?? undefined,
    openingHoursSpecification: hours,
    sameAs: b.socials.length > 0 ? b.socials : undefined,
  };
  const website: JsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${origin}/#site`,
    name: site.kennelName,
    url: `${origin}/`,
    inLanguage: locale === "en" ? "en" : "ro",
    publisher: { "@id": id },
  };
  return [business, website];
}

type ArticleInput = {
  headline: string;
  description: string;
  image: string | null;
  publishedAt: string;
  updatedAt: string;
  path: string;
};

/** A blog post, published by the kennel. */
export function articleLd(origin: string, locale: Locale, site: SeoSite, a: ArticleInput): JsonLd {
  const publisher = {
    "@type": "Organization",
    name: site.kennelName,
    url: `${origin}/`,
    logo: site.business.logoUrl ? { "@type": "ImageObject", url: site.business.logoUrl } : undefined,
  };
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: a.headline.slice(0, 110),
    description: a.description || undefined,
    image: a.image ? [a.image] : undefined,
    datePublished: a.publishedAt,
    dateModified: a.updatedAt,
    inLanguage: locale === "en" ? "en" : "ro",
    mainEntityOfPage: `${origin}${a.path}`,
    author: publisher,
    publisher,
  };
}

/** FAQPage schema.org JSON-LD for FAQ blocks and guide FAQs. */
export function faqPageLd(items: Array<{ q: string; a: string }>): JsonLd | null {
  const clean = items.filter((i) => i.q.trim() && i.a.trim());
  if (clean.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: clean.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

/** Collects all FAQ block items on a page into a single FAQPage JSON-LD object. */
export function collectFaqLd(
  blocks: Array<{ type: string; items?: Array<{ q: string; a: string }> }>,
): JsonLd | null {
  const items = blocks.flatMap((b) => (b.type === "faq" && b.items ? b.items : []));
  return faqPageLd(items);
}

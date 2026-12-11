import type { Id } from "@/convex/_generated/dataModel";
import type { PageSeo } from "@/convex/shared/seo.ts";

/** Editor state of a page's or article's SEO fields. */
export type SeoDraft = {
  title: string;
  description: string;
  keyword: string;
  noindex: boolean;
  image: Id<"_storage"> | null;
  imageUrl: string | null;
};

export function toSeoDraft(seo: PageSeo, imageUrl: string | null): SeoDraft {
  return {
    title: seo.title ?? "",
    description: seo.description ?? "",
    keyword: seo.keyword ?? "",
    noindex: seo.noindex ?? false,
    image: seo.image ?? null,
    imageUrl,
  };
}

export function fromSeoDraft(d: SeoDraft): PageSeo {
  return {
    title: d.title.trim() || undefined,
    description: d.description.trim() || undefined,
    keyword: d.keyword.trim() || undefined,
    noindex: d.noindex || undefined,
    image: d.image ?? undefined,
  };
}

export function sameSeo(a: SeoDraft, b: SeoDraft): boolean {
  return a.title === b.title && a.description === b.description && a.keyword === b.keyword && a.noindex === b.noindex && a.image === b.image;
}

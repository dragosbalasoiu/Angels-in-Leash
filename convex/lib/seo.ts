import { ConvexError } from "convex/values";
import type { MutationCtx } from "../_generated/server";
import { SEO_LIMITS, type PageSeo } from "../shared/seo";

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

function limited(value: string | undefined, max: number, label: string): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  if (text.length > max) bad(`${label} este prea lung (cel mult ${max} caractere).`);
  return text;
}

/**
 * Validated SEO fields of a page or article. A replaced share image is deleted.
 * Returns undefined when nothing is set, so the document stays clean.
 */
export async function cleanPageSeo(
  ctx: MutationCtx,
  input: PageSeo | undefined,
  previous: PageSeo | undefined,
  opts: { withDescription: boolean },
): Promise<PageSeo | undefined> {
  const seo: PageSeo = {
    title: limited(input?.title, SEO_LIMITS.titleMax, "Titlul pentru Google"),
    description: opts.withDescription
      ? limited(input?.description, SEO_LIMITS.descriptionMax, "Descrierea pentru Google")
      : undefined,
    image: input?.image,
    noindex: input?.noindex === true ? true : undefined,
    keyword: limited(input?.keyword, SEO_LIMITS.keywordMax, "Cuvântul cheie"),
  };
  if (previous?.image && previous.image !== seo.image) await ctx.storage.delete(previous.image);
  const empty = Object.values(seo).every((value) => value === undefined);
  return empty ? undefined : seo;
}

/** Deletes the share image of a page or article that is being removed. */
export async function dropSeoImage(ctx: MutationCtx, seo: PageSeo | undefined) {
  if (seo?.image) await ctx.storage.delete(seo.image);
}

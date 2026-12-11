import { v } from "convex/values";
import { query } from "./_generated/server";
import { translator } from "./lib/translations";
import { FIXED_SEO_PAGES, type FixedSeoKey } from "./shared/seo";
import { localeV } from "./shared/validators";

type FixedMeta = { seoTitle: string | null; description: string };

/** Site-wide search settings for the public head tags, in the visitor's language. */
export const site = query({
  args: { locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    const locale = args.locale ?? "ro";
    const [seo, kennel] = await Promise.all([ctx.db.query("seoSettings").first(), ctx.db.query("kennel").first()]);
    const t = seo ? await translator(ctx, "seoSettings", seo._id, locale) : null;
    const fixedMeta = (key: FixedSeoKey): FixedMeta => {
      const def = FIXED_SEO_PAGES[key];
      const saved = seo?.fixedPages?.[key];
      return {
        // An exact title from Setări → SEO; otherwise the page name goes through the title pattern.
        seoTitle: (saved?.title && t?.text(`fixedPages.${key}.title`, saved.title)) || null,
        description: (saved?.description && t?.text(`fixedPages.${key}.description`, saved.description)) || def.description[locale],
      };
    };
    const fixed: Record<FixedSeoKey, FixedMeta> = { blog: fixedMeta("blog"), waitlist: fixedMeta("waitlist"), compat: fixedMeta("compat") };
    const [shareImageUrl, logoUrl, coverUrl] = await Promise.all([
      seo?.shareImage ? ctx.storage.getUrl(seo.shareImage) : null,
      kennel?.logo ? ctx.storage.getUrl(kennel.logo) : null,
      kennel?.cover ? ctx.storage.getUrl(kennel.cover) : null,
    ]);
    return {
      kennelName: kennel?.name ?? "Canisă",
      titleTemplate: seo?.titleTemplate ?? null,
      defaultDescription: t?.opt("defaultDescription", seo?.defaultDescription) ?? null,
      googleVerification: seo?.googleVerification ?? null,
      shareImageUrl,
      fixed,
      // Public business card for the structured data Google reads (LocalBusiness).
      business: {
        phone: kennel?.phone ?? null,
        email: kennel?.email ?? null,
        city: kennel?.city ?? null,
        logoUrl,
        imageUrl: shareImageUrl ?? coverUrl,
        socials: Object.values(kennel?.socials ?? {}).filter((url) => /^https?:\/\//.test(url)),
        address: seo?.address ?? null,
        areaServed: t?.opt("areaServed", seo?.areaServed) ?? null,
        hours: seo?.hours ?? null,
      },
    };
  },
});

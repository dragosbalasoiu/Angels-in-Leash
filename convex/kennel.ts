import { v } from "convex/values";
import { query } from "./_generated/server";
import { translator } from "./lib/translations";
import { resolveKennelConfig } from "./shared/features";
import { resolveTheme } from "./shared/theme";
import { localeV } from "./shared/validators";

/** Public kennel identity (name, logo, socials, analytics id, theme, features, breeds). Null before setup. */
export const get = query({
  args: { locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) return null;
    const [logoUrl, faviconUrl, coverUrl, t, publicBreeds] = await Promise.all([
      kennel.logo ? ctx.storage.getUrl(kennel.logo) : null,
      kennel.favicon ? ctx.storage.getUrl(kennel.favicon) : null,
      kennel.cover ? ctx.storage.getUrl(kennel.cover) : null,
      translator(ctx, "kennel", kennel._id, args.locale),
      ctx.db
        .query("breeds")
        .withIndex("by_isPublic_and_position", (q) => q.eq("isPublic", true))
        .take(10),
    ]);
    const breeds = await Promise.all(
      publicBreeds.map(async (b) => {
        const bt = await translator(ctx, "breeds", b._id, args.locale);
        return {
          _id: b._id,
          slug: b.slug,
          name: bt.text("name", b.name),
          shortName: bt.opt("shortName", b.shortName),
        };
      }),
    );
    const config = resolveKennelConfig(kennel);
    return {
      name: kennel.name,
      breed: t.opt("breed", kennel.breed),
      tagline: t.opt("tagline", kennel.tagline),
      about: t.opt("about", kennel.about),
      city: kennel.city ?? null,
      email: kennel.email ?? null,
      phone: kennel.phone ?? null,
      socials: kennel.socials ?? {},
      gaId: kennel.gaId ?? null,
      logoUrl,
      faviconUrl,
      coverUrl,
      plan: config.plan,
      maxBreeds: config.maxBreeds,
      features: config.features,
      theme: resolveTheme(kennel.theme),
      breeds,
    };
  },
});

import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { queueTranslation } from "../lib/translations";
import { optionalText } from "../lib/validate";
import { DAY_CODES, dayV, FIXED_SEO_KEYS, fixedMetaV, parseVerification, SEO_LIMITS, type FixedSeoKey } from "../shared/seo";

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Site-wide search settings as stored, with the share image URL and kennel name for previews. */
export const get = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const [seo, kennel] = await Promise.all([ctx.db.query("seoSettings").first(), ctx.db.query("kennel").first()]);
    const fixed = (k: FixedSeoKey) => ({
      title: seo?.fixedPages?.[k]?.title ?? "",
      description: seo?.fixedPages?.[k]?.description ?? "",
    });
    return {
      kennelName: kennel?.name ?? "Canisa",
      kennelCity: kennel?.city ?? "",
      tagline: kennel?.tagline ?? "",
      titleTemplate: seo?.titleTemplate ?? "",
      defaultDescription: seo?.defaultDescription ?? "",
      googleVerification: seo?.googleVerification ?? "",
      address: {
        street: seo?.address?.street ?? "",
        locality: seo?.address?.locality ?? "",
        region: seo?.address?.region ?? "",
        postalCode: seo?.address?.postalCode ?? "",
        country: seo?.address?.country ?? "RO",
      },
      areaServed: seo?.areaServed ?? "",
      hours: {
        byAppointment: seo?.hours?.byAppointment ?? true,
        days: seo?.hours?.days ?? [],
        opens: seo?.hours?.opens ?? "",
        closes: seo?.hours?.closes ?? "",
      },
      fixedPages: { blog: fixed("blog"), waitlist: fixed("waitlist"), compat: fixed("compat") },
      shareImageUrl: seo?.shareImage ? await ctx.storage.getUrl(seo.shareImage) : null,
      coverUrl: kennel?.cover ? await ctx.storage.getUrl(kennel.cover) : null,
    };
  },
});

function limited(value: string, max: number, label: string): string | undefined {
  const text = optionalText(value, 100_000);
  if (text && text.length > max) bad(`${label} este prea lung (cel mult ${max} caractere).`);
  return text;
}

async function ensureDoc(ctx: MutationCtx): Promise<Doc<"seoSettings">> {
  const existing = await ctx.db.query("seoSettings").first();
  if (existing) return existing;
  const id = await ctx.db.insert("seoSettings", { updatedAt: new Date().toISOString() });
  const doc = await ctx.db.get("seoSettings", id);
  if (!doc) throw new ConvexError({ code: "NOT_FOUND", message: "Setările SEO nu au putut fi create." });
  return doc;
}

const fixedArgsV = v.object({ blog: fixedMetaV, waitlist: fixedMetaV, compat: fixedMetaV });

export const save = mutation({
  args: {
    titleTemplate: v.string(),
    defaultDescription: v.string(),
    googleVerification: v.string(),
    address: v.object({
      street: v.string(),
      locality: v.string(),
      region: v.string(),
      postalCode: v.string(),
      country: v.string(),
    }),
    areaServed: v.string(),
    hours: v.object({ byAppointment: v.boolean(), days: v.array(dayV), opens: v.string(), closes: v.string() }),
    fixedPages: fixedArgsV,
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const template = limited(args.titleTemplate, 120, "Modelul de titlu");
    if (template && !template.includes("{titlu}")) bad("Modelul de titlu trebuie să conțină {titlu}.");

    const rawVerification = args.googleVerification.trim();
    const googleVerification = rawVerification ? parseVerification(rawVerification) : null;
    if (rawVerification && !googleVerification) bad("Codul de verificare Google nu pare corect. Copiază doar codul din etichetă.");

    const country = args.address.country.trim().toUpperCase() || "RO";
    if (!/^[A-Z]{2}$/.test(country)) bad("Țara se scrie cu două litere, de exemplu RO.");
    const street = limited(args.address.street, 200, "Strada");
    const locality = limited(args.address.locality, 80, "Localitatea");
    const region = limited(args.address.region, 80, "Județul");
    const postalCode = limited(args.address.postalCode, 12, "Codul poștal");

    const { byAppointment, opens, closes } = args.hours;
    const days = DAY_CODES.filter((d) => args.hours.days.includes(d));
    if (!byAppointment) {
      if (days.length === 0) bad("Alege zilele în care primești vizitatori.");
      if (!TIME_RE.test(opens) || !TIME_RE.test(closes)) bad("Orele se scriu ca 09:00.");
      if (opens >= closes) bad("Ora de închidere trebuie să fie după ora de deschidere.");
    }

    const fixedPages: NonNullable<Doc<"seoSettings">["fixedPages"]> = {};
    for (const key of FIXED_SEO_KEYS) {
      const input = args.fixedPages[key];
      const title = limited(input.title ?? "", SEO_LIMITS.titleMax, "Titlul pentru Google");
      const description = limited(input.description ?? "", SEO_LIMITS.descriptionMax, "Descrierea pentru Google");
      if (title || description) fixedPages[key] = { title, description };
    }

    const doc = await ensureDoc(ctx);
    await ctx.db.patch("seoSettings", doc._id, {
      titleTemplate: template,
      defaultDescription: limited(args.defaultDescription, SEO_LIMITS.descriptionMax, "Descrierea implicită"),
      googleVerification: googleVerification ?? undefined,
      address: street || locality || region || postalCode ? { street, locality, region, postalCode, country } : undefined,
      areaServed: limited(args.areaServed, 200, "Zona deservită"),
      hours: byAppointment
        ? { byAppointment: true, days: [] }
        : { byAppointment: false, days, opens, closes },
      fixedPages,
      updatedAt: new Date().toISOString(),
    });
    await queueTranslation(ctx, "seoSettings", doc._id);
    return null;
  },
});

/** Sets or clears the default share image; the replaced file is deleted. */
export const setShareImage = mutation({
  args: { image: v.union(v.id("_storage"), v.null()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const doc = await ensureDoc(ctx);
    const previous: Id<"_storage"> | undefined = doc.shareImage;
    await ctx.db.patch("seoSettings", doc._id, { shareImage: args.image ?? undefined, updatedAt: new Date().toISOString() });
    if (previous && previous !== args.image) await ctx.storage.delete(previous);
    return null;
  },
});

/** URL of a just-uploaded share image for a page or article, before it is saved. */
export const imageUrl = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) throw new ConvexError({ code: "NOT_FOUND", message: "Imaginea nu a fost găsită." });
    return url;
  },
});

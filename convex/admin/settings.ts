import { ConvexError, v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { isSuperadmin, requireBreeder } from "../lib/auth";
import { queueTranslation } from "../lib/translations";
import { notFound, optionalText, requireText } from "../lib/validate";
import { isFeatureKey, planV, resolveKennelConfig } from "../shared/features";
import { isValidHex, kennelThemeV, resolveTheme } from "../shared/theme";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GA_ID_RE = /^G-[A-Z0-9]{4,16}$/;
const SOCIAL_KEYS = ["facebook", "instagram", "youtube", "tiktok"] as const;

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

function optionalEmail(value: string | undefined): string | undefined {
  const email = optionalText(value, 200)?.toLowerCase();
  if (email && !EMAIL_RE.test(email)) bad("Adresa de email nu este validă.");
  return email;
}

function cleanSocials(raw: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of SOCIAL_KEYS) {
    const url = raw[key]?.trim();
    if (!url) continue;
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      bad(`Linkul pentru ${key} nu este valid.`);
    }
    if (parsed.protocol !== "https:") bad(`Linkul pentru ${key} trebuie să înceapă cu https://`);
    out[key] = parsed.toString();
  }
  return out;
}

/** Kennel identity and settings as stored, plus image URLs for previews. */
export const get = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) return null;
    const [logoUrl, faviconUrl, coverUrl] = await Promise.all([
      kennel.logo ? ctx.storage.getUrl(kennel.logo) : null,
      kennel.favicon ? ctx.storage.getUrl(kennel.favicon) : null,
      kennel.cover ? ctx.storage.getUrl(kennel.cover) : null,
    ]);
    return {
      name: kennel.name,
      breed: kennel.breed ?? "",
      tagline: kennel.tagline ?? "",
      about: kennel.about ?? "",
      city: kennel.city ?? "",
      email: kennel.email ?? "",
      phone: kennel.phone ?? "",
      socials: kennel.socials ?? {},
      gaId: kennel.gaId ?? "",
      emailFrom: kennel.emailFrom ?? "",
      logoUrl,
      faviconUrl,
      coverUrl,
      ...resolveKennelConfig(kennel),
      featureOverrides: kennel.features ?? {},
      theme: resolveTheme(kennel.theme),
    };
  },
});

export const save = mutation({
  args: {
    name: v.string(),
    breed: v.optional(v.string()),
    tagline: v.optional(v.string()),
    about: v.optional(v.string()),
    city: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    socials: v.record(v.string(), v.string()),
    gaId: v.optional(v.string()),
    emailFrom: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const gaId = optionalText(args.gaId, 30)?.toUpperCase();
    if (gaId && !GA_ID_RE.test(gaId)) bad("Codul Google Analytics arată ca G-XXXXXXXXXX.");
    const fields = {
      name: requireText(args.name, "Numele canisei", 120),
      breed: optionalText(args.breed, 120),
      tagline: optionalText(args.tagline, 200),
      about: optionalText(args.about, 5000),
      city: optionalText(args.city, 80),
      email: optionalEmail(args.email),
      phone: optionalText(args.phone, 40),
      socials: cleanSocials(args.socials),
      gaId,
      emailFrom: optionalEmail(args.emailFrom),
    };
    const kennel = await ctx.db.query("kennel").first();
    const id = kennel ? kennel._id : await ctx.db.insert("kennel", fields);
    if (kennel) await ctx.db.patch("kennel", kennel._id, fields);
    await queueTranslation(ctx, "kennel", id);
    return null;
  },
});

const imageSlotV = v.union(v.literal("logo"), v.literal("favicon"), v.literal("cover"));

/** Sets or clears the logo, favicon or cover; the replaced file is deleted. */
export const setImage = mutation({
  args: { slot: imageSlotV, image: v.union(v.id("_storage"), v.null()) },
  handler: async (ctx, args) => {
    const viewer = await requireBreeder(ctx);
    if (viewer.tokenIdentifier === "demo|breeder") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Gestionarea administratorilor este dezactivată în modul demo." });
    }
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) bad("Salvează mai întâi numele canisei.");
    const previous: Id<"_storage"> | undefined = kennel[args.slot];
    await ctx.db.patch("kennel", kennel._id, { [args.slot]: args.image ?? undefined });
    if (previous && previous !== args.image) await ctx.storage.delete(previous);
    return null;
  },
});

export const saveTheme = mutation({
  args: { theme: kennelThemeV },
  handler: async (ctx, args) => {
    const viewer = await requireBreeder(ctx);
    if (viewer.tokenIdentifier === "demo|breeder") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Gestionarea administratorilor este dezactivată în modul demo." });
    }
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) bad("Salvează mai întâi numele canisei.");
    const colors = [args.theme.primary, args.theme.accent, args.theme.background, args.theme.foreground];
    for (const c of colors) {
      if (c !== undefined && !isValidHex(c)) {
        bad("Culorile trebuie să fie în format hex valid (#RRGGBB).");
      }
    }
    await ctx.db.patch("kennel", kennel._id, { theme: resolveTheme(args.theme) });
    return null;
  },
});

/** Plan & feature flags configurator; restricted to platform superadmins unless ALLOW_BREEDER_PLAN_EDIT=true. */
export const savePlanConfig = mutation({
  args: {
    plan: planV,
    maxBreeds: v.optional(v.number()),
    features: v.record(v.string(), v.boolean()),
  },
  handler: async (ctx, args) => {
    const viewer = await requireBreeder(ctx);
    if (!isSuperadmin(viewer) && process.env.ALLOW_BREEDER_PLAN_EDIT !== "true") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Pachetul și modulele sunt administrate de superadminul platformei.",
      });
    }
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) bad("Salvează mai întâi numele canisei.");
    const cleanFeatures: Record<string, boolean> = {};
    for (const [k, val] of Object.entries(args.features)) {
      if (isFeatureKey(k)) cleanFeatures[k] = val;
    }
    const maxBreeds =
      args.maxBreeds !== undefined
        ? Math.max(1, Math.min(10, Math.floor(args.maxBreeds)))
        : undefined;
    await ctx.db.patch("kennel", kennel._id, {
      plan: args.plan,
      maxBreeds,
      features: cleanFeatures,
    });
    return null;
  },
});

/** Current admins (breeders) who have access to the admin panel. */
export const listAdmins = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireBreeder(ctx);
    if (viewer.tokenIdentifier === "demo|breeder") return [];
    const admins = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "breeder"))
      .take(50);
    return admins
      .map((u) => ({
        _id: u._id,
        name: u.name ?? null,
        email: u.email ?? null,
        isSelf: u._id === viewer._id,
        hasAccount: !u.tokenIdentifier?.startsWith("import|"),
      }))
      .sort((a, b) => Number(b.isSelf) - Number(a.isSelf) || (a.name ?? a.email ?? "").localeCompare(b.name ?? b.email ?? "", "ro"));
  },
});

/** Promotes an existing user (by id or email) to admin, or pre-authorizes a new email as admin. */
export const promoteToAdmin = mutation({
  args: {
    userId: v.optional(v.id("users")),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const viewer = await requireBreeder(ctx);
    if (viewer.tokenIdentifier === "demo|breeder") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Gestionarea administratorilor este dezactivată în modul demo." });
    }
    if (args.userId) {
      const user = await ctx.db.get("users", args.userId);
      if (!user) notFound("Utilizatorul");
      if (user.role !== "breeder") {
        await ctx.db.patch("users", user._id, { role: "breeder" });
      }
      return user._id;
    }
    const email = optionalEmail(args.email);
    if (!email) bad("Adresa de email este obligatorie.");
    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    const name = optionalText(args.name, 120);
    if (existing) {
      await ctx.db.patch("users", existing._id, {
        role: "breeder",
        ...(!existing.name && name ? { name } : {}),
      });
      return existing._id;
    }
    return await ctx.db.insert("users", {
      tokenIdentifier: `import|admin-${crypto.randomUUID()}`,
      email,
      name,
      role: "breeder",
    });
  },
});

/** Demotes another admin back to owner; cannot demote yourself. */
export const demoteAdmin = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const viewer = await requireBreeder(ctx);
    if (viewer.tokenIdentifier === "demo|breeder") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Gestionarea administratorilor este dezactivată în modul demo." });
    }
    if (args.userId === viewer._id) {
      throw new ConvexError({ code: "CONFLICT", message: "Nu îți poți retrage propriul rol de admin." });
    }
    const user = await ctx.db.get("users", args.userId);
    if (!user || user.role !== "breeder") notFound("Administratorul");
    await ctx.db.patch("users", user._id, { role: "owner" });
    return null;
  },
});

import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";
import { queueTranslation } from "./lib/translations";
import { isFeatureKey, planV, resolveKennelConfig } from "./shared/features";
import { DEFAULT_RULES } from "./shared/notifications";
import { DEFAULT_TITLE_TEMPLATE } from "./shared/seo";
import { slugify } from "./shared/slug";
import { isValidHex, kennelThemeV, resolveTheme } from "./shared/theme";

const breedInputV = v.object({
  name: v.string(),
  shortName: v.optional(v.string()),
  slug: v.optional(v.string()),
  summary: v.optional(v.string()),
  isPublic: v.optional(v.boolean()),
});

/**
 * Idempotent bootstrap for a fresh isolated kennel deployment.
 * Run from Convex CLI / Dashboard: `npx convex run provisioning:bootstrapKennel '{...}'`.
 */
export const bootstrapKennel = internalMutation({
  args: {
    name: v.string(),
    tagline: v.optional(v.string()),
    about: v.optional(v.string()),
    city: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    emailFrom: v.optional(v.string()),
    gaId: v.optional(v.string()),
    socials: v.optional(v.record(v.string(), v.string())),
    plan: planV,
    maxBreeds: v.optional(v.number()),
    features: v.optional(v.record(v.string(), v.boolean())),
    theme: v.optional(kennelThemeV),
    breeds: v.array(breedInputV),
    seedDefaults: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const cleanFeatures: Record<string, boolean> = {};
    for (const [k, val] of Object.entries(args.features ?? {})) {
      if (isFeatureKey(k)) cleanFeatures[k] = val;
    }
    const config = resolveKennelConfig({
      plan: args.plan,
      maxBreeds: args.maxBreeds,
      features: cleanFeatures,
    });

    if (args.breeds.length > config.maxBreeds) {
      throw new ConvexError({
        code: "BAD_REQUEST",
        message: `Pachetul ${args.plan} permite cel mult ${config.maxBreeds} rase.`,
      });
    }

    if (args.theme) {
      const colors = [
        args.theme.primary,
        args.theme.accent,
        args.theme.background,
        args.theme.foreground,
      ];
      for (const c of colors) {
        if (c !== undefined && !isValidHex(c)) {
          throw new ConvexError({
            code: "BAD_REQUEST",
            message: "Culorile temei trebuie să fie în format hex #RRGGBB.",
          });
        }
      }
    }

    const theme = resolveTheme(args.theme);
    const existingKennel = await ctx.db.query("kennel").first();
    const kennelFields = {
      name: args.name.trim(),
      breed: args.breeds[0]?.name.trim(),
      tagline: args.tagline?.trim(),
      about: args.about?.trim(),
      city: args.city?.trim(),
      email: args.email?.trim().toLowerCase(),
      phone: args.phone?.trim(),
      emailFrom: args.emailFrom?.trim().toLowerCase(),
      gaId: args.gaId?.trim().toUpperCase(),
      socials: args.socials,
      plan: config.plan,
      maxBreeds: args.maxBreeds !== undefined ? config.maxBreeds : undefined,
      features: Object.keys(cleanFeatures).length > 0 ? cleanFeatures : undefined,
      theme,
    };

    let kennelId: Id<"kennel">;
    let created = false;
    if (existingKennel) {
      await ctx.db.patch("kennel", existingKennel._id, kennelFields);
      kennelId = existingKennel._id;
    } else {
      kennelId = await ctx.db.insert("kennel", kennelFields);
      created = true;
    }
    await queueTranslation(ctx, "kennel", kennelId);

    const existingBreeds = await ctx.db.query("breeds").withIndex("by_position").take(20);
    const breedIds: Id<"breeds">[] = [];
    if (existingBreeds.length === 0) {
      const now = new Date().toISOString();
      for (const [index, b] of args.breeds.entries()) {
        const slug = slugify(b.slug || b.name) || `rasa-${index + 1}`;
        const id = await ctx.db.insert("breeds", {
          name: b.name.trim(),
          shortName: b.shortName?.trim() || undefined,
          slug,
          summary: b.summary?.trim() || undefined,
          blocks: [],
          isPublic: b.isPublic ?? true,
          position: index,
          updatedAt: now,
        });
        await queueTranslation(ctx, "breeds", id);
        breedIds.push(id);
      }
    } else {
      for (const b of existingBreeds) breedIds.push(b._id);
    }

    if (args.seedDefaults !== false) {
      const existingSeo = await ctx.db.query("seoSettings").first();
      if (!existingSeo) {
        await ctx.db.insert("seoSettings", {
          titleTemplate: DEFAULT_TITLE_TEMPLATE,
          defaultDescription: args.tagline?.trim(),
          updatedAt: new Date().toISOString(),
        });
      }

      if (config.features.notifications) {
        const existingTemplates = await ctx.db.query("notificationTemplates").take(1);
        if (existingTemplates.length === 0) {
          for (const d of DEFAULT_RULES) {
            const template = await ctx.db.insert("notificationTemplates", {
              name: d.name,
              subject: d.subject,
              body: d.body,
            });
            await ctx.db.insert("notificationRules", {
              event: d.event,
              daysBefore: d.days,
              recipient: d.recipient,
              template,
              enabled: false,
            });
          }
        }
      }

      if (config.features.compatQuiz) {
        const existingVerdicts = await ctx.db.query("compatVerdicts").take(1);
        if (existingVerdicts.length === 0) {
          const defaults = [
            {
              letter: "A" as const,
              title: "Potrivire foarte bună",
              subtitle: "Stilul tău de viață se aliniază excelent cu nevoile rasei.",
              body: "Ai așteptări realiste și disponibilitatea necesară pentru educație, mișcare și integrarea câinelui în familie.",
            },
            {
              letter: "B" as const,
              title: "Potrivire bună, cu câteva ajustări",
              subtitle: "Există câteva aspecte de clarificat înainte de rezervare.",
              body: "Discută cu crescătorul despre programul zilnic, spațiu și nivelul de energie potrivit familiei tale.",
            },
            {
              letter: "C" as const,
              title: "Momentan poate fi dificil",
              subtitle: "Această rasă cere mai mult timp sau un mediu diferit față de răspunsurile actuale.",
              body: "Îți recomandăm să discuți deschis cu noi înainte de a lua o decizie.",
            },
          ];
          for (const vRow of defaults) {
            await ctx.db.insert("compatVerdicts", vRow);
          }
        }
      }
    }

    return { kennelId, breedIds, created };
  },
});

/** Operator-only mutation to update plan, breed limit, or feature flags on an isolated deployment. */
export const setPlanConfig = internalMutation({
  args: {
    plan: planV,
    maxBreeds: v.optional(v.number()),
    features: v.optional(v.record(v.string(), v.boolean())),
  },
  handler: async (ctx, args) => {
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Canisa nu este inițializată. Rulează mai întâi bootstrapKennel.",
      });
    }
    const cleanFeatures: Record<string, boolean> = {};
    for (const [k, val] of Object.entries(args.features ?? {})) {
      if (isFeatureKey(k)) cleanFeatures[k] = val;
    }
    await ctx.db.patch("kennel", kennel._id, {
      plan: args.plan,
      maxBreeds:
        args.maxBreeds !== undefined
          ? Math.max(1, Math.min(10, Math.floor(args.maxBreeds)))
          : undefined,
      features: Object.keys(cleanFeatures).length > 0 ? cleanFeatures : undefined,
    });
    return null;
  },
});

/**
 * Post-import migration for an imported single-breed Hercules snapshot:
 * sets plan/theme on kennel, creates the breed record (migrating legacy `about` page blocks if present),
 * and links existing dogs & litters without a breedId.
 */
export const migrateImportedKennel = internalMutation({
  args: {
    breedName: v.string(),
    shortName: v.optional(v.string()),
    slug: v.optional(v.string()),
    plan: v.optional(planV),
  },
  handler: async (ctx, args) => {
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Nu există nicio înregistrare kennel." });
    }
    await ctx.db.patch("kennel", kennel._id, {
      plan: args.plan ?? "pro",
      maxBreeds: 3,
      theme: resolveTheme(kennel.theme ?? { preset: "moss-paper" }),
    });

    const existingBreeds = await ctx.db.query("breeds").withIndex("by_position").take(10);
    let breedId = existingBreeds[0]?._id;
    if (!breedId) {
      const aboutPage = await ctx.db
        .query("pages")
        .withIndex("by_systemKey", (q) => q.eq("systemKey", "about"))
        .first();
      const now = new Date().toISOString();
      breedId = await ctx.db.insert("breeds", {
        name: args.breedName.trim(),
        shortName: args.shortName?.trim() || undefined,
        slug: slugify(args.slug || args.breedName) || "rasa",
        summary: aboutPage?.description,
        blocks: aboutPage?.blocks ?? [],
        isPublic: true,
        position: 0,
        seo: aboutPage?.seo,
        updatedAt: now,
      });
      await queueTranslation(ctx, "breeds", breedId);
    }

    const [dogs, litters] = await Promise.all([
      ctx.db.query("dogs").take(500),
      ctx.db.query("litters").take(200),
    ]);
    let linkedDogs = 0;
    let linkedLitters = 0;
    for (const d of dogs) {
      if (!d.breedId) {
        await ctx.db.patch("dogs", d._id, { breedId });
        linkedDogs += 1;
      }
    }
    for (const l of litters) {
      if (!l.breedId) {
        await ctx.db.patch("litters", l._id, { breedId });
        linkedLitters += 1;
      }
    }
    return { kennelId: kennel._id, breedId, linkedDogs, linkedLitters };
  },
});

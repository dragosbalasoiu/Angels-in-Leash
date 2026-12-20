import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, query, type QueryCtx } from "./_generated/server";
import { uniqueDogSlug, uniqueLitterSlug } from "./lib/slugs";
import { translator } from "./lib/translations";
import { hasFeature } from "./lib/features";
import { litterAvailability } from "./shared/availability";
import { localeV } from "./shared/validators";

async function parentSummary(
  ctx: QueryCtx,
  id: Doc<"dogs">["sire"],
  fallback: string | undefined,
): Promise<{ name: string; slug: string | null; photoUrl: string | null } | null> {
  if (id) {
    const parent = await ctx.db.get("dogs", id);
    if (parent) {
      return {
        name: parent.callName ?? parent.name,
        slug: parent.kind === "reproducator" && parent.isPublic ? (parent.slug ?? parent._id) : null,
        photoUrl: parent.isPublic && parent.photo ? await ctx.storage.getUrl(parent.photo) : null,
      };
    }
  }
  const clean = fallback?.trim();
  return clean ? { name: clean, slug: null, photoUrl: null } : null;
}

async function parentName(
  ctx: QueryCtx,
  id: Doc<"dogs">["sire"],
  fallback: string | undefined,
): Promise<string | null> {
  if (id) {
    const parent = await ctx.db.get("dogs", id);
    if (parent) return parent.name;
  }
  return fallback?.trim() || null;
}

/** Public breeding dogs for the home and about pages. */
export const breeders = query({
  args: { breedId: v.optional(v.id("breeds")) },
  handler: async (ctx, args) => {
    const dogs = await ctx.db
      .query("dogs")
      .withIndex("by_kind_and_isPublic", (q) =>
        q.eq("kind", "reproducator").eq("isPublic", true),
      )
      .take(30);
    const filtered = args.breedId
      ? dogs.filter((d) => d.breedId === args.breedId)
      : dogs;
    const rows = await Promise.all(
      filtered.map(async (dog) => {
        const breed = dog.breedId ? await ctx.db.get("breeds", dog.breedId) : null;
        return {
          _id: dog._id,
          slug: dog.slug ?? dog._id,
          name: dog.name,
          callName: dog.callName ?? null,
          sex: dog.sex,
          status: dog.status,
          birthDate: dog.birthDate ?? null,
          titles: dog.titles ?? null,
      healthTests: dog.healthTests ?? null,
          bio: dog.bio ?? null,
          color: dog.color ?? null,
          registrationNo: dog.registrationNo ?? null,
          photoUrl: dog.photo ? await ctx.storage.getUrl(dog.photo) : null,
          sireName: await parentName(ctx, dog.sire, dog.sireName),
          damName: await parentName(ctx, dog.dam, dog.damName),
          breed: breed
            ? { _id: breed._id, name: breed.name, shortName: breed.shortName ?? null, slug: breed.slug }
            : null,
        };
      }),
    );
    // Active dogs first, then oldest first (the founders lead).
    return rows.sort((a, b) => {
      if (a.status !== b.status) return a.status === "activ" ? -1 : 1;
      return (a.birthDate ?? "9999").localeCompare(b.birthDate ?? "9999");
    });
  },
});

/** Public litters still in progress, newest first, with live availability. */
export const currentLitters = query({
  args: { locale: v.optional(localeV), breedId: v.optional(v.id("breeds")) },
  handler: async (ctx, args) => {
    const litters = await ctx.db
      .query("litters")
      .withIndex("by_isPublic", (q) => q.eq("isPublic", true))
      .take(20);
    const active = litters.filter(
      (l) => l.status !== "finalizata" && (!args.breedId || l.breedId === args.breedId),
    );
    const rows = await Promise.all(
      active.map(async (litter) => {
        const [puppies, reservations, photoUrls, sireName, damName, t, breed] =
          await Promise.all([
            ctx.db
              .query("dogs")
              .withIndex("by_litter", (q) => q.eq("litter", litter._id))
              .take(30),
            ctx.db
              .query("waitlist")
              .withIndex("by_litter", (q) => q.eq("litter", litter._id))
              .take(100),
            Promise.all(
              litter.photos.slice(0, 12).map((p) => ctx.storage.getUrl(p)),
            ),
            parentName(ctx, litter.sire, litter.sireName),
            parentName(ctx, litter.dam, litter.damName),
            translator(ctx, "litters", litter._id, args.locale),
            litter.breedId ? ctx.db.get("breeds", litter.breedId) : null,
          ]);
        return {
          _id: litter._id,
          slug: litter.slug ?? litter._id,
          name: litter.name,
          status: litter.status,
          birthDate: litter.birthDate ?? null,
          expectedDate: litter.expectedDate ?? null,
          description: t.opt("description", litter.description),
          acceptingReservations: litter.acceptingReservations,
          sireName,
          damName,
          breed: breed
            ? { _id: breed._id, name: breed.name, shortName: breed.shortName ?? null, slug: breed.slug }
            : null,
          puppyCount: puppies.length,
          sexCounts: {
            mascul: puppies.filter((p) => p.sex === "mascul").length,
            femela: puppies.filter((p) => p.sex === "femela").length,
          },
          // Born litter whose puppies are all taken: no point asking for a reservation.
          fullyReserved:
            puppies.length > 0 && puppies.every((p) => p.status !== "disponibil"),
          availability: litterAvailability(puppies, reservations),
          photoUrls: photoUrls.filter((u): u is string => u !== null),
        };
      }),
    );
    return rows.sort((a, b) =>
      (b.birthDate ?? b.expectedDate ?? "9999").localeCompare(
        a.birthDate ?? a.expectedDate ?? "9999",
      ),
    );
  },
});

/** Latest gallery photos. */
export const gallery = query({
  args: { locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "gallery"))) return [];
    const photos = await ctx.db
      .query("galleryPhotos")
      .withIndex("by_addedAt")
      .order("desc")
      .take(24);
    const rows = await Promise.all(
      photos.map(async (p) => {
        const t = p.caption
          ? await translator(ctx, "galleryPhotos", p._id, args.locale)
          : null;
        return {
          _id: p._id,
          category: p.category,
          caption: t ? t.opt("caption", p.caption) : null,
          url: await ctx.storage.getUrl(p.image),
        };
      }),
    );
    return rows.filter(
      (r): r is typeof r & { url: string } => r.url !== null,
    );
  },
});

/** Public reviews. */
export const reviews = query({
  args: { locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "reviews"))) return [];
    const rows = await ctx.db
      .query("reviews")
      .withIndex("by_isPublic", (q) => q.eq("isPublic", true))
      .order("desc")
      .take(12);
    return await Promise.all(
      rows.map(async (r) => {
        const t = await translator(ctx, "reviews", r._id, args.locale);
        return {
          _id: r._id,
          author: r.author,
          location: r.location ?? null,
          body: t.text("body", r.body),
          rating: r.rating,
        };
      }),
    );
  },
});

/** Public media appearances; optionally only those highlighted for the homepage. */
export const media = query({
  args: { locale: v.optional(localeV), highlightsOnly: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "mediaAppearances"))) return [];
    const rows = await ctx.db
      .query("mediaAppearances")
      .withIndex("by_isPublic_and_addedAt", (q) => q.eq("isPublic", true))
      .order("desc")
      .take(100);
    const filtered = args.highlightsOnly ? rows.filter((r) => r.isHighlight).slice(0, 6) : rows;
    return await Promise.all(
      filtered.map(async (r) => {
        const t = await translator(ctx, "mediaAppearances", r._id, args.locale);
        return {
          _id: r._id,
          title: t.text("title", r.title),
          description: r.description ? t.text("description", r.description) : null,
          url: r.url,
          imageUrl: r.image ? await ctx.storage.getUrl(r.image) : null,
          isHighlight: r.isHighlight,
        };
      }),
    );
  },
});

/** Public profile page for one breeding dog (by slug or legacy id). */
export const dogBySlug = query({
  args: { slug: v.string(), locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    let dog = await ctx.db
      .query("dogs")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!dog) {
      const id = ctx.db.normalizeId("dogs", args.slug);
      dog = id ? await ctx.db.get("dogs", id) : null;
    }
    if (!dog || dog.kind !== "reproducator" || !dog.isPublic) return null;

    const galleryIds = Array.from(
      new Set([...(dog.photo ? [dog.photo] : []), ...(dog.photos ?? [])]),
    );
    const [photoUrl, galleryUrlsRaw, sire, dam, breed, pedigreeRows, publicLitters] = await Promise.all([
      dog.photo ? ctx.storage.getUrl(dog.photo) : null,
      Promise.all(galleryIds.map((id) => ctx.storage.getUrl(id))),
      parentSummary(ctx, dog.sire, dog.sireName),
      parentSummary(ctx, dog.dam, dog.damName),
      dog.breedId ? ctx.db.get("breeds", dog.breedId) : null,
      ctx.db.query("pedigreeEntries").withIndex("by_dog", (q) => q.eq("dog", dog._id)).take(40),
      ctx.db.query("litters").withIndex("by_isPublic", (q) => q.eq("isPublic", true)).take(50),
    ]);
    const galleryUrls = galleryUrlsRaw.filter((u): u is string => Boolean(u));

    const relatedLitters = await Promise.all(
      publicLitters
        .filter((l) => l.sire === dog._id || l.dam === dog._id)
        .sort((a, b) =>
          (b.birthDate ?? b.expectedDate ?? "9999").localeCompare(
            a.birthDate ?? a.expectedDate ?? "9999",
          ),
        )
        .map(async (l) => ({
          _id: l._id,
          slug: l.slug ?? l._id,
          name: l.name,
          status: l.status,
          birthDate: l.birthDate ?? null,
          expectedDate: l.expectedDate ?? null,
          photoUrl: l.photos[0] ? await ctx.storage.getUrl(l.photos[0]) : null,
        })),
    );

    return {
      _id: dog._id,
      slug: dog.slug ?? dog._id,
      name: dog.name,
      callName: dog.callName ?? null,
      sex: dog.sex,
      status: dog.status,
      birthDate: dog.birthDate ?? null,
      color: dog.color ?? null,
      registrationNo: dog.registrationNo ?? null,
      titles: dog.titles ?? null,
      healthTests: dog.healthTests ?? null,
      bio: dog.bio ?? null,
      photoUrl,
      galleryUrls,
      sire,
      dam,
      breed: breed
        ? { _id: breed._id, name: breed.name, shortName: breed.shortName ?? null, slug: breed.slug }
        : null,
      pedigree: pedigreeRows.map((p) => ({ pos: p.pos, name: p.name })),
      litters: relatedLitters,
    };
  },
});

/** Public page for one litter (current or past public litters). */
export const litterBySlug = query({
  args: { slug: v.string(), locale: v.optional(localeV) },
  handler: async (ctx, args) => {
    let litter = await ctx.db
      .query("litters")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!litter) {
      const id = ctx.db.normalizeId("litters", args.slug);
      litter = id ? await ctx.db.get("litters", id) : null;
    }
    if (!litter || !litter.isPublic) return null;

    const [puppies, reservations, photoUrls, sire, dam, t, breed, collars] = await Promise.all([
      ctx.db.query("dogs").withIndex("by_litter", (q) => q.eq("litter", litter._id)).take(30),
      ctx.db.query("waitlist").withIndex("by_litter", (q) => q.eq("litter", litter._id)).take(100),
      Promise.all(litter.photos.slice(0, 12).map((p) => ctx.storage.getUrl(p))),
      parentSummary(ctx, litter.sire, litter.sireName),
      parentSummary(ctx, litter.dam, litter.damName),
      translator(ctx, "litters", litter._id, args.locale),
      litter.breedId ? ctx.db.get("breeds", litter.breedId) : null,
      ctx.db.query("collarColors").withIndex("by_litter", (q) => q.eq("litter", litter._id)).take(40),
    ]);

    const collarMap = new Map(collars.map((c) => [c._id, { label: c.label, hex: c.hex }]));

    return {
      _id: litter._id,
      slug: litter.slug ?? litter._id,
      name: litter.name,
      status: litter.status,
      birthDate: litter.birthDate ?? null,
      expectedDate: litter.expectedDate ?? null,
      description: t.opt("description", litter.description),
      acceptingReservations: litter.acceptingReservations,
      sire,
      dam,
      breed: breed
        ? { _id: breed._id, name: breed.name, shortName: breed.shortName ?? null, slug: breed.slug }
        : null,
      puppyCount: puppies.length,
      sexCounts: {
        mascul: puppies.filter((p) => p.sex === "mascul").length,
        femela: puppies.filter((p) => p.sex === "femela").length,
      },
      fullyReserved:
        puppies.length > 0 && puppies.every((p) => p.status !== "disponibil"),
      availability: litterAvailability(puppies, reservations),
      photoUrls: photoUrls.filter((u): u is string => u !== null),
      puppies: puppies.map((p) => ({
        _id: p._id,
        sex: p.sex,
        collar: p.collar ? (collarMap.get(p.collar) ?? null) : null,
      })),
    };
  },
});

/** Backfills missing slugs on existing dogs and litters. */
export const backfillPublicSlugs = internalMutation({
  args: {},
  handler: async (ctx) => {
    let updatedDogs = 0;
    let updatedLitters = 0;
    const dogs = await ctx.db.query("dogs").take(500);
    for (const d of dogs) {
      if (d.kind === "reproducator" && !d.slug) {
        const slug = await uniqueDogSlug(ctx, d.callName || d.name, d._id);
        await ctx.db.patch("dogs", d._id, { slug });
        updatedDogs++;
      }
    }
    const litters = await ctx.db.query("litters").take(500);
    for (const l of litters) {
      if (!l.slug) {
        const slug = await uniqueLitterSlug(ctx, l.name, l._id);
        await ctx.db.patch("litters", l._id, { slug });
        updatedLitters++;
      }
    }
    return { updatedDogs, updatedLitters };
  },
});

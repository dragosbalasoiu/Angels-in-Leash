import { ConvexError, v, type Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { mutation, query, type MutationCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { uniqueDogSlug } from "../lib/slugs";
import {
  notFound,
  optionalAmount,
  optionalDay,
  optionalText,
  requireText,
} from "../lib/validate";
import { dogKindV, dogStatusV, sexV } from "../shared/validators";
import { dogSummary, litterPuppies, parentLabel, sortPuppies } from "./helpers";

/** Breeding dogs (kind = reproducator), active first. */
export const listBreeders = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const [publicDogs, privateDogs] = await Promise.all([
      ctx.db
        .query("dogs")
        .withIndex("by_kind_and_isPublic", (q) => q.eq("kind", "reproducator").eq("isPublic", true))
        .take(100),
      ctx.db
        .query("dogs")
        .withIndex("by_kind_and_isPublic", (q) => q.eq("kind", "reproducator").eq("isPublic", false))
        .take(100),
    ]);
    const rows = await Promise.all([...publicDogs, ...privateDogs].map((d) => dogSummary(ctx, d)));
    const rank = (s: Doc<"dogs">["status"]) => (s === "activ" ? 0 : 1);
    return rows.sort(
      (a, b) =>
        rank(a.status) - rank(b.status) ||
        (a.birthDate ?? "9999").localeCompare(b.birthDate ?? "9999"),
    );
  },
});

/** Choices for parent and owner pickers. */
export const pickerOptions = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const [breeders, owners, breeds] = await Promise.all([
      ctx.db
        .query("dogs")
        .withIndex("by_kind_and_isPublic", (q) => q.eq("kind", "reproducator"))
        .take(200),
      ctx.db
        .query("users")
        .withIndex("by_role", (q) => q.eq("role", "owner"))
        .take(500),
      ctx.db.query("breeds").withIndex("by_position").take(20),
    ]);
    return {
      sires: breeders
        .filter((d) => d.sex === "mascul")
        .map((d) => ({ _id: d._id, name: d.name, callName: d.callName ?? null, breedId: d.breedId ?? null })),
      dams: breeders
        .filter((d) => d.sex === "femela")
        .map((d) => ({ _id: d._id, name: d.name, callName: d.callName ?? null, breedId: d.breedId ?? null })),
      owners: owners
        .map((u) => ({ _id: u._id, name: u.name ?? u.email ?? "Fără nume", email: u.email ?? null }))
        .sort((a, b) => a.name.localeCompare(b.name, "ro")),
      breeds: breeds.map((b) => ({ _id: b._id, name: b.name, shortName: b.shortName ?? null })),
    };
  },
});

/** Full record for the dog page; null when the id is malformed or missing. */
export const get = query({
  args: { dogId: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const id = ctx.db.normalizeId("dogs", args.dogId);
    const dog = id ? await ctx.db.get("dogs", id) : null;
    if (!dog) return null;

    const [summary, sireLabel, damLabel, directOwner, litter, taken] = await Promise.all([
      dogSummary(ctx, dog),
      parentLabel(ctx, dog.sire, dog.sireName),
      parentLabel(ctx, dog.dam, dog.damName),
      dog.owner ? ctx.db.get("users", dog.owner) : null,
      dog.litter ? ctx.db.get("litters", dog.litter) : null,
      ctx.db.query("waitlist").withIndex("by_puppy", (q) => q.eq("puppy", dog._id)).take(10),
    ]);
    const reservation = taken.find((r) => r.status !== "anulat") ?? null;
    const owner =
      directOwner ?? (reservation?.user ? await ctx.db.get("users", reservation.user) : null);
    const ownerInfo = owner
      ? {
          _id: owner._id,
          name: owner.name ?? reservation?.guestName ?? null,
          email: owner.email ?? reservation?.guestEmail ?? null,
        }
      : reservation
        ? {
            _id: null,
            name: reservation.guestName ?? null,
            email: reservation.guestEmail ?? null,
          }
        : null;

    // Siblings power the puppy switcher at the top of the page.
    let siblings: Array<{ _id: Id<"dogs">; label: string }> = [];
    if (litter) {
      const [puppies, collars] = await Promise.all([
        litterPuppies(ctx, litter._id),
        ctx.db.query("collarColors").withIndex("by_litter", (q) => q.eq("litter", litter._id)).take(40),
      ]);
      const summaries = await Promise.all(puppies.map((p) => dogSummary(ctx, p)));
      siblings = sortPuppies(summaries, collars.map((c) => c._id)).map((p) => ({
        _id: p._id,
        label: p.callName && p.callName !== p.name ? `${p.callName} (${p.name})` : p.name,
      }));
    }

    const galleryIds = Array.from(
      new Set([
        ...(dog.photo ? [dog.photo] : []),
        ...(dog.photos ?? []),
      ]),
    );
    const galleryPhotos = (
      await Promise.all(
        galleryIds.map(async (storageId) => {
          const url = await ctx.storage.getUrl(storageId);
          return url ? { id: storageId, url, isMain: storageId === dog.photo } : null;
        }),
      )
    ).filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      ...summary,
      galleryPhotos,
      owner: owner?._id ?? null,
      color: dog.color ?? null,
      registrationNo: dog.registrationNo ?? null,
      titles: dog.titles ?? null,
      healthTests: dog.healthTests ?? null,
      bio: dog.bio ?? null,
      price: dog.price ?? null,
      sire: dog.sire ?? null,
      dam: dog.dam ?? null,
      sireName: dog.sireName ?? null,
      damName: dog.damName ?? null,
      sireLabel,
      damLabel,
      ownerInfo,
      litter: litter ? { _id: litter._id, name: litter.name, birthDate: litter.birthDate ?? null } : null,
      siblings,
    };
  },
});

const dogFields = {
  name: v.string(),
  callName: v.optional(v.string()),
  sex: sexV,
  status: dogStatusV,
  birthDate: v.optional(v.string()),
  color: v.optional(v.string()),
  registrationNo: v.optional(v.string()),
  microchip: v.optional(v.string()),
  titles: v.optional(v.string()),
  healthTests: v.optional(v.string()),
  bio: v.optional(v.string()),
  price: v.optional(v.number()),
  isPublic: v.boolean(),
  owner: v.optional(v.id("users")),
  sire: v.optional(v.id("dogs")),
  dam: v.optional(v.id("dogs")),
  sireName: v.optional(v.string()),
  damName: v.optional(v.string()),
  collar: v.optional(v.id("collarColors")),
  breedId: v.optional(v.id("breeds")),
  slug: v.optional(v.string()),
};

const dogInputV = v.object(dogFields);
type DogInput = Infer<typeof dogInputV>;

async function cleanDog(ctx: MutationCtx, input: DogInput, self?: Id<"dogs">) {
  if (input.sire && input.sire === self) throw new ConvexError({ code: "BAD_REQUEST", message: "Un câine nu poate fi propriul părinte." });
  if (input.dam && input.dam === self) throw new ConvexError({ code: "BAD_REQUEST", message: "Un câine nu poate fi propriul părinte." });
  if (input.owner) {
    const owner = await ctx.db.get("users", input.owner);
    if (!owner) notFound("Proprietarul");
  }
  if (input.breedId) {
    const breed = await ctx.db.get("breeds", input.breedId);
    if (!breed) notFound("Rasa");
  }
  return {
    name: requireText(input.name, "Numele oficial"),
    callName: optionalText(input.callName, 80),
    sex: input.sex,
    status: input.status,
    birthDate: optionalDay(input.birthDate),
    color: optionalText(input.color, 80),
    registrationNo: optionalText(input.registrationNo, 80),
    microchip: optionalText(input.microchip, 40),
    titles: optionalText(input.titles, 300),
    healthTests: optionalText(input.healthTests, 1000),
    bio: optionalText(input.bio, 5000),
    price: optionalAmount(input.price, "Prețul"),
    isPublic: input.isPublic,
    owner: input.owner,
    sire: input.sire,
    dam: input.dam,
    // Free-text names only matter when no parent is linked.
    sireName: input.sire ? undefined : optionalText(input.sireName, 120),
    damName: input.dam ? undefined : optionalText(input.damName, 120),
    collar: input.collar,
    breedId: input.breedId,
  };
}

export const create = mutation({
  args: { ...dogFields, kind: dogKindV, litter: v.optional(v.id("litters")) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const { kind, litter, ...input } = args;
    const cleaned = await cleanDog(ctx, input);
    const slug = await uniqueDogSlug(ctx, input.slug?.trim() || cleaned.callName || cleaned.name);
    return await ctx.db.insert("dogs", { ...cleaned, slug, kind, litter });
  },
});

export const update = mutation({
  args: { dogId: v.id("dogs"), ...dogFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const { dogId, ...input } = args;
    const dog = await ctx.db.get("dogs", dogId);
    if (!dog) notFound("Câinele");
    const cleaned = await cleanDog(ctx, input, dogId);
    const wantedSlug = input.slug?.trim() || dog.slug || cleaned.callName || cleaned.name;
    const slug = input.slug?.trim() || !dog.slug ? await uniqueDogSlug(ctx, wantedSlug, dogId) : dog.slug;
    // patch with undefined clears a field, so emptied inputs are removed.
    await ctx.db.patch("dogs", dogId, { ...cleaned, slug });
    if (dog.kind === "pui" && cleaned.owner && cleaned.owner !== dog.owner) {
      const owner = await ctx.db.get("users", cleaned.owner);
      if (owner?.email) {
        await ctx.scheduler.runAfter(0, internal.emails.notifyPuppyAssigned, {
          puppyId: dogId,
          puppyName: cleaned.callName ?? cleaned.name,
          ownerEmail: owner.email,
          ownerName: owner.name ?? undefined,
        });
      }
    }
    return null;
  },
});

export const setPhoto = mutation({
  args: { dogId: v.id("dogs"), photo: v.union(v.id("_storage"), v.null()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const dog = await ctx.db.get("dogs", args.dogId);
    if (!dog) notFound("Câinele");
    const current = dog.photos ?? (dog.photo ? [dog.photo] : []);
    if (args.photo) {
      const nextPhotos = current.includes(args.photo) ? current : [args.photo, ...current].slice(0, 24);
      await ctx.db.patch("dogs", args.dogId, { photo: args.photo, photos: nextPhotos });
    } else {
      if (dog.photo) {
        const nextPhotos = current.filter((p) => p !== dog.photo);
        await ctx.storage.delete(dog.photo);
        await ctx.db.patch("dogs", args.dogId, {
          photo: nextPhotos[0],
          photos: nextPhotos,
        });
      }
    }
    return null;
  },
});

export const addGalleryPhotos = mutation({
  args: { dogId: v.id("dogs"), photos: v.array(v.id("_storage")) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const dog = await ctx.db.get("dogs", args.dogId);
    if (!dog) notFound("Câinele");
    const existing = dog.photos ?? (dog.photo ? [dog.photo] : []);
    const merged = Array.from(new Set([...existing, ...args.photos])).slice(0, 24);
    await ctx.db.patch("dogs", args.dogId, {
      photo: dog.photo ?? merged[0],
      photos: merged,
    });
    return null;
  },
});

export const setMainPhoto = mutation({
  args: { dogId: v.id("dogs"), photo: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const dog = await ctx.db.get("dogs", args.dogId);
    if (!dog) notFound("Câinele");
    const existing = dog.photos ?? (dog.photo ? [dog.photo] : []);
    const nextPhotos = existing.includes(args.photo) ? existing : [args.photo, ...existing];
    await ctx.db.patch("dogs", args.dogId, { photo: args.photo, photos: nextPhotos });
    return null;
  },
});

export const removeGalleryPhoto = mutation({
  args: { dogId: v.id("dogs"), photo: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const dog = await ctx.db.get("dogs", args.dogId);
    if (!dog) notFound("Câinele");
    const existing = dog.photos ?? (dog.photo ? [dog.photo] : []);
    const nextPhotos = existing.filter((p) => p !== args.photo);
    await ctx.storage.delete(args.photo);
    await ctx.db.patch("dogs", args.dogId, {
      photo: dog.photo === args.photo ? nextPhotos[0] : dog.photo,
      photos: nextPhotos,
    });
    return null;
  },
});

/** Deletes a dog with its records. Blocked while it is a parent or allocated in a reservation. */
export const remove = mutation({
  args: { dogId: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const dog = await ctx.db.get("dogs", args.dogId);
    if (!dog) notFound("Câinele");

    const reservation = await ctx.db
      .query("waitlist")
      .withIndex("by_puppy", (q) => q.eq("puppy", dog._id))
      .first();
    if (reservation) {
      throw new ConvexError({ code: "CONFLICT", message: "Câinele este alocat unei rezervări. Scoate-l mai întâi din rezervare." });
    }

    const [health, weights, docs, updates, pedigree, temperament, finance] = await Promise.all([
      ctx.db.query("healthEvents").withIndex("by_dog_and_date", (q) => q.eq("dog", dog._id)).take(500),
      ctx.db.query("weightLogs").withIndex("by_dog_and_date", (q) => q.eq("dog", dog._id)).take(1000),
      ctx.db.query("documents").withIndex("by_dog", (q) => q.eq("dog", dog._id)).take(200),
      ctx.db.query("dogUpdates").withIndex("by_dog_and_postedAt", (q) => q.eq("dog", dog._id)).take(200),
      ctx.db.query("pedigreeEntries").withIndex("by_dog", (q) => q.eq("dog", dog._id)).take(100),
      ctx.db.query("temperamentResults").withIndex("by_puppy", (q) => q.eq("puppy", dog._id)).take(20),
      ctx.db.query("puppyFinance").withIndex("by_puppy", (q) => q.eq("puppy", dog._id)).take(20),
    ]);
    for (const row of health) await ctx.db.delete("healthEvents", row._id);
    for (const row of weights) await ctx.db.delete("weightLogs", row._id);
    for (const row of docs) {
      await ctx.storage.delete(row.file);
      await ctx.db.delete("documents", row._id);
    }
    for (const row of updates) {
      for (const p of row.photos) await ctx.storage.delete(p);
      await ctx.db.delete("dogUpdates", row._id);
    }
    for (const row of pedigree) await ctx.db.delete("pedigreeEntries", row._id);
    for (const row of temperament) await ctx.db.delete("temperamentResults", row._id);
    for (const row of finance) await ctx.db.delete("puppyFinance", row._id);
    const cycles = await ctx.db
      .query("heatCycles")
      .withIndex("by_dog_and_startDate", (q) => q.eq("dog", dog._id))
      .take(100);
    for (const cycle of cycles) {
      const [tests, mucus] = await Promise.all([
        ctx.db.query("progesteroneTests").withIndex("by_cycle_and_date", (q) => q.eq("cycle", cycle._id)).take(200),
        ctx.db.query("mucusReadings").withIndex("by_cycle_and_date", (q) => q.eq("cycle", cycle._id)).take(200),
      ]);
      for (const t of tests) await ctx.db.delete("progesteroneTests", t._id);
      for (const m of mucus) await ctx.db.delete("mucusReadings", m._id);
      await ctx.db.delete("heatCycles", cycle._id);
    }
    const allPhotos = Array.from(new Set([...(dog.photo ? [dog.photo] : []), ...(dog.photos ?? [])]));
    for (const p of allPhotos) await ctx.storage.delete(p);
    await ctx.db.delete("dogs", dog._id);
    return null;
  },
});

import { ConvexError, v, type Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { uniqueLitterSlug } from "../lib/slugs";
import { deleteTranslations, queueTranslation } from "../lib/translations";
import {
  notFound,
  optionalAmount,
  optionalDay,
  optionalText,
  requireHex,
  requireText,
} from "../lib/validate";
import { litterAvailability } from "../shared/availability";
import { litterStatusV, sexV } from "../shared/validators";
import { dogSummary, litterPuppies, parentLabel, sortPuppies } from "./helpers";

async function collarsOf(ctx: QueryCtx, litter: Id<"litters">) {
  return await ctx.db
    .query("collarColors")
    .withIndex("by_litter", (q) => q.eq("litter", litter))
    .take(40);
}

/** Newest litter first by birth date; planned litters (no birth date) lead. */
function sortKey(l: { birthDate?: string | null; expectedDate?: string | null }): string {
  return l.birthDate ?? l.expectedDate ?? "9999-12-31";
}

async function litterOverview(ctx: QueryCtx, litter: Doc<"litters">) {
  const [puppies, reservations, sireLabel, damLabel, cover, breed] = await Promise.all([
    litterPuppies(ctx, litter._id),
    ctx.db.query("waitlist").withIndex("by_litter", (q) => q.eq("litter", litter._id)).take(200),
    parentLabel(ctx, litter.sire, litter.sireName),
    parentLabel(ctx, litter.dam, litter.damName),
    litter.photos[0] ? ctx.storage.getUrl(litter.photos[0]) : null,
    litter.breedId ? ctx.db.get("breeds", litter.breedId) : null,
  ]);
  return {
    _id: litter._id,
    name: litter.name,
    status: litter.status,
    birthDate: litter.birthDate ?? null,
    expectedDate: litter.expectedDate ?? null,
    matingDate: litter.matingDate ?? null,
    isPublic: litter.isPublic,
    acceptingReservations: litter.acceptingReservations,
    sireLabel,
    damLabel,
    coverUrl: cover,
    breedId: litter.breedId ?? null,
    breedName: breed ? (breed.shortName ?? breed.name) : null,
    puppyCount: puppies.length,
    males: puppies.filter((p) => p.sex === "mascul").length,
    females: puppies.filter((p) => p.sex === "femela").length,
    availability: litterAvailability(puppies, reservations),
  };
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const litters = await ctx.db.query("litters").withIndex("by_birthDate").order("desc").take(200);
    const rows = await Promise.all(litters.map((l) => litterOverview(ctx, l)));
    return rows.sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  },
});

type PuppyOwnerInfo = {
  kind: "user" | "reservation";
  userId: Id<"users"> | null;
  reservationId: Id<"waitlist"> | null;
  name: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  mapsUrl: string | null;
};

async function puppyOwnerInfo(ctx: QueryCtx, puppy: Doc<"dogs">): Promise<PuppyOwnerInfo | null> {
  const taken = await ctx.db
    .query("waitlist")
    .withIndex("by_puppy", (q) => q.eq("puppy", puppy._id))
    .take(10);
  const reservation = taken.find((r) => r.status !== "anulat") ?? null;
  const userId = puppy.owner ?? reservation?.user ?? null;
  if (userId) {
    const user = await ctx.db.get("users", userId);
    if (user) {
      return {
        kind: "user",
        userId: user._id,
        reservationId: reservation?._id ?? null,
        name: user.name ?? reservation?.guestName ?? user.email ?? "Proprietar",
        email: user.email ?? reservation?.guestEmail ?? null,
        phone: user.phone ?? reservation?.guestPhone ?? null,
        city: user.city ?? null,
        mapsUrl: user.mapsUrl ?? null,
      };
    }
  }
  if (!reservation) return null;
  return {
    kind: "reservation",
    userId: null,
    reservationId: reservation._id,
    name: reservation.guestName ?? reservation.guestEmail ?? "Rezervare",
    email: reservation.guestEmail ?? null,
    phone: reservation.guestPhone ?? null,
    city: null,
    mapsUrl: null,
  };
}

export const get = query({
  args: { litterId: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const id = ctx.db.normalizeId("litters", args.litterId);
    const litter = id ? await ctx.db.get("litters", id) : null;
    if (!litter) return null;
    const [overview, puppies, collars, photoUrls] = await Promise.all([
      litterOverview(ctx, litter),
      litterPuppies(ctx, litter._id),
      collarsOf(ctx, litter._id),
      Promise.all(litter.photos.map(async (p) => ({ id: p, url: await ctx.storage.getUrl(p) }))),
    ]);
    const summaries = await Promise.all(
      puppies.map(async (p) => ({
        ...(await dogSummary(ctx, p)),
        ownerInfo: await puppyOwnerInfo(ctx, p),
      })),
    );
    return {
      ...overview,
      sire: litter.sire ?? null,
      dam: litter.dam ?? null,
      sireName: litter.sireName ?? null,
      damName: litter.damName ?? null,
      price: litter.price ?? null,
      description: litter.description ?? null,
      plannedMales: litter.males ?? null,
      plannedFemales: litter.females ?? null,
      collars: collars.map((c) => ({ _id: c._id, label: c.label, hex: c.hex })),
      puppies: sortPuppies(summaries, collars.map((c) => c._id)),
      photos: photoUrls.filter((p): p is { id: Id<"_storage">; url: string } => p.url !== null),
    };
  },
});

const litterFields = {
  name: v.string(),
  status: litterStatusV,
  sire: v.optional(v.id("dogs")),
  dam: v.optional(v.id("dogs")),
  sireName: v.optional(v.string()),
  damName: v.optional(v.string()),
  matingDate: v.optional(v.string()),
  expectedDate: v.optional(v.string()),
  birthDate: v.optional(v.string()),
  males: v.optional(v.number()),
  females: v.optional(v.number()),
  price: v.optional(v.number()),
  description: v.optional(v.string()),
  isPublic: v.boolean(),
  acceptingReservations: v.boolean(),
  breedId: v.optional(v.id("breeds")),
  slug: v.optional(v.string()),
};

const litterInputV = v.object(litterFields);
type LitterInput = Infer<typeof litterInputV>;

function cleanLitter(input: LitterInput) {
  return {
    name: requireText(input.name, "Numele fătării", 80),
    status: input.status,
    sire: input.sire,
    dam: input.dam,
    sireName: input.sire ? undefined : optionalText(input.sireName, 120),
    damName: input.dam ? undefined : optionalText(input.damName, 120),
    matingDate: optionalDay(input.matingDate),
    expectedDate: optionalDay(input.expectedDate),
    birthDate: optionalDay(input.birthDate),
    males: optionalAmount(input.males, "Numărul de masculi"),
    females: optionalAmount(input.females, "Numărul de femele"),
    price: optionalAmount(input.price, "Prețul"),
    description: optionalText(input.description, 5000),
    isPublic: input.isPublic,
    acceptingReservations: input.acceptingReservations,
    breedId: input.breedId,
  };
}

export const create = mutation({
  args: litterFields,
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const cleaned = cleanLitter(args);
    const slug = await uniqueLitterSlug(ctx, args.slug?.trim() || cleaned.name);
    const id = await ctx.db.insert("litters", { ...cleaned, slug, photos: [] });
    await queueTranslation(ctx, "litters", id);
    return id;
  },
});

export const update = mutation({
  args: { litterId: v.id("litters"), ...litterFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const { litterId, ...input } = args;
    const litter = await ctx.db.get("litters", litterId);
    if (!litter) notFound("Fătarea");
    const cleaned = cleanLitter(input);
    const wantedSlug = input.slug?.trim() || litter.slug || cleaned.name;
    const slug = input.slug?.trim() || !litter.slug ? await uniqueLitterSlug(ctx, wantedSlug, litterId) : litter.slug;
    await ctx.db.patch("litters", litterId, { ...cleaned, slug });
    await queueTranslation(ctx, "litters", litterId);
    return null;
  },
});

/** Only empty litters can be deleted, so no puppy, reservation or contract is orphaned. */
export const remove = mutation({
  args: { litterId: v.id("litters") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const litter = await ctx.db.get("litters", args.litterId);
    if (!litter) notFound("Fătarea");
    const [puppy, reservation, finance] = await Promise.all([
      ctx.db.query("dogs").withIndex("by_litter", (q) => q.eq("litter", litter._id)).first(),
      ctx.db.query("waitlist").withIndex("by_litter", (q) => q.eq("litter", litter._id)).first(),
      ctx.db.query("financeEntries").withIndex("by_litter", (q) => q.eq("litter", litter._id)).first(),
    ]);
    if (puppy || reservation || finance) {
      throw new ConvexError({
        code: "CONFLICT",
        message: "Fătarea are pui, rezervări sau intrări financiare. Șterge-le mai întâi.",
      });
    }
    for (const c of await collarsOf(ctx, litter._id)) await ctx.db.delete("collarColors", c._id);
    for (const p of litter.photos) await ctx.storage.delete(p);
    await ctx.db.delete("litters", litter._id);
    await deleteTranslations(ctx, "litters", litter._id);
    return null;
  },
});

export const setPhotos = mutation({
  args: { litterId: v.id("litters"), photos: v.array(v.id("_storage")) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const litter = await ctx.db.get("litters", args.litterId);
    if (!litter) notFound("Fătarea");
    if (args.photos.length > 12) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "O fătare poate avea maximum 12 poze." });
    }
    for (const old of litter.photos) {
      if (!args.photos.includes(old)) await ctx.storage.delete(old);
    }
    await ctx.db.patch("litters", litter._id, { photos: args.photos });
    return null;
  },
});

// ---------------------------------------------------------------- collars

export const addCollar = mutation({
  args: { litterId: v.id("litters"), label: v.string(), hex: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    if (!(await ctx.db.get("litters", args.litterId))) notFound("Fătarea");
    return await ctx.db.insert("collarColors", {
      litter: args.litterId,
      label: requireText(args.label, "Denumirea culorii", 40),
      hex: requireHex(args.hex),
    });
  },
});

export const updateCollar = mutation({
  args: { collarId: v.id("collarColors"), label: v.string(), hex: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    if (!(await ctx.db.get("collarColors", args.collarId))) notFound("Culoarea");
    await ctx.db.patch("collarColors", args.collarId, {
      label: requireText(args.label, "Denumirea culorii", 40),
      hex: requireHex(args.hex),
    });
    return null;
  },
});

export const removeCollar = mutation({
  args: { collarId: v.id("collarColors") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const collar = await ctx.db.get("collarColors", args.collarId);
    if (!collar) notFound("Culoarea");
    for (const pup of await litterPuppies(ctx, collar.litter)) {
      if (pup.collar === collar._id) await ctx.db.patch("dogs", pup._id, { collar: undefined });
    }
    await ctx.db.delete("collarColors", collar._id);
    return null;
  },
});

// ---------------------------------------------------------------- puppies

/** Quick add from the litter page; parents and birth date come from the litter. */
export const addPuppy = mutation({
  args: {
    litterId: v.id("litters"),
    name: v.string(),
    sex: sexV,
    collar: v.optional(v.id("collarColors")),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const litter = await ctx.db.get("litters", args.litterId);
    if (!litter) notFound("Fătarea");
    return await ctx.db.insert("dogs", {
      name: requireText(args.name, "Numele", 120),
      sex: args.sex,
      kind: "pui",
      status: "disponibil",
      birthDate: litter.birthDate,
      isPublic: false,
      litter: litter._id,
      sire: litter.sire,
      dam: litter.dam,
      sireName: litter.sire ? undefined : litter.sireName,
      damName: litter.dam ? undefined : litter.damName,
      price: litter.price,
      collar: args.collar,
      breedId: litter.breedId,
    });
  },
});

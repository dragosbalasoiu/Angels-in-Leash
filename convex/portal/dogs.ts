import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { dogSummary, parentLabel } from "../admin/helpers";
import { getViewer, requireUser } from "../lib/auth";
import { hasFeature, requireFeature } from "../lib/features";
import { requireOwnDog, viewerDog } from "../lib/owners";
import { dogTree } from "../lib/pedigreeTree";
import { optionalDay, optionalText, requireText } from "../lib/validate";
import { computeCoi } from "../shared/pedigree";
import { sexV } from "../shared/validators";

const MAX_EXTERNAL_PETS = 10;

/** Dogs in the signed-in owner's account, with the next open health task. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    if (!(await hasFeature(ctx, "ownerPortal"))) return [];
    const viewer = await getViewer(ctx);
    if (!viewer) return [];
    const dogs = await ctx.db.query("dogs").withIndex("by_owner", (q) => q.eq("owner", viewer._id)).take(30);
    const allowExternal = await hasFeature(ctx, "externalPets");
    const visibleDogs = allowExternal ? dogs : dogs.filter((d) => d.kind !== "extern");
    return await Promise.all(
      visibleDogs.map(async (dog) => {
        const events = await ctx.db
          .query("healthEvents")
          .withIndex("by_dog_and_date", (q) => q.eq("dog", dog._id))
          .take(200);
        const next = events.find((e) => !e.done) ?? null;
        return {
          ...(await dogSummary(ctx, dog)),
          speciesBreed: dog.speciesBreed ?? null,
          nextHealth: next ? { title: next.title, date: next.date, type: next.type } : null,
        };
      }),
    );
  },
});

/** Full profile of one of the owner's dogs; null when it is not theirs. */
export const get = query({
  args: { dogId: v.string() },
  handler: async (ctx, args) => {
    const found = await viewerDog(ctx, args.dogId);
    if (!found) return null;
    const { dog } = found;
    const [summary, sireLabel, damLabel, litter] = await Promise.all([
      dogSummary(ctx, dog),
      parentLabel(ctx, dog.sire, dog.sireName),
      parentLabel(ctx, dog.dam, dog.damName),
      dog.litter ? ctx.db.get("litters", dog.litter) : null,
    ]);
    return {
      ...summary,
      color: dog.color ?? null,
      registrationNo: dog.registrationNo ?? null,
      titles: dog.titles ?? null,
      bio: dog.bio ?? null,
      speciesBreed: dog.speciesBreed ?? null,
      trackHeat: dog.trackHeat === true,
      sireLabel,
      damLabel,
      litterName: litter?.name ?? null,
    };
  },
});

const externalPetFields = {
  name: v.string(),
  speciesBreed: v.optional(v.string()),
  sex: sexV,
  birthDate: v.optional(v.string()),
  microchip: v.optional(v.string()),
  trackHeat: v.optional(v.boolean()),
};

function cleanExternalPet(args: {
  name: string;
  speciesBreed?: string;
  sex: typeof sexV.type;
  birthDate?: string;
  microchip?: string;
  trackHeat?: boolean;
}) {
  return {
    name: requireText(args.name, "Numele", 120),
    speciesBreed: optionalText(args.speciesBreed, 120),
    sex: args.sex,
    birthDate: optionalDay(args.birthDate),
    microchip: optionalText(args.microchip, 60),
    trackHeat: args.sex === "femela" ? args.trackHeat === true : false,
  };
}

/** Lets an owner add their own external pet (not from the kennel) for health & care tracking. */
export const createExternal = mutation({
  args: externalPetFields,
  handler: async (ctx, args) => {
    await requireFeature(ctx, "ownerPortal");
    await requireFeature(ctx, "externalPets");
    const viewer = await requireUser(ctx);
    const existing = await ctx.db
      .query("dogs")
      .withIndex("by_owner", (q) => q.eq("owner", viewer._id))
      .take(40);
    if (!existing.some((d) => d.kind !== "extern")) {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Poți adăuga alte animale după ce ai un câine de la canisă.",
      });
    }
    if (existing.filter((d) => d.kind === "extern").length >= MAX_EXTERNAL_PETS) {
      throw new ConvexError({
        code: "CONFLICT",
        message: `Poți adăuga cel mult ${MAX_EXTERNAL_PETS} animale proprii în portal.`,
      });
    }
    return await ctx.db.insert("dogs", {
      ...cleanExternalPet(args),
      kind: "extern",
      status: "vandut",
      isPublic: false,
      owner: viewer._id,
    });
  },
});

export const updateExternal = mutation({
  args: { dogId: v.id("dogs"), ...externalPetFields },
  handler: async (ctx, { dogId, ...rest }) => {
    await requireFeature(ctx, "externalPets");
    const { dog } = await requireOwnDog(ctx, dogId);
    if (dog.kind !== "extern") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Doar animalele adăugate de tine pot fi modificate aici." });
    }
    await ctx.db.patch("dogs", dog._id, cleanExternalPet(rest));
    return null;
  },
});

export const removeExternal = mutation({
  args: { dogId: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireFeature(ctx, "externalPets");
    const { dog } = await requireOwnDog(ctx, args.dogId);
    if (dog.kind !== "extern") {
      throw new ConvexError({ code: "FORBIDDEN", message: "Nu poți șterge un câine al canisei." });
    }
    const [health, weights, heats] = await Promise.all([
      ctx.db.query("healthEvents").withIndex("by_dog_and_date", (q) => q.eq("dog", dog._id)).take(500),
      ctx.db.query("weightLogs").withIndex("by_dog_and_date", (q) => q.eq("dog", dog._id)).take(1000),
      ctx.db.query("heatCycles").withIndex("by_dog_and_startDate", (q) => q.eq("dog", dog._id)).take(200),
    ]);
    for (const row of health) await ctx.db.delete("healthEvents", row._id);
    for (const row of weights) await ctx.db.delete("weightLogs", row._id);
    for (const row of heats) await ctx.db.delete("heatCycles", row._id);
    await ctx.db.delete("dogs", dog._id);
    return null;
  },
});

/** Read-only 4-generation pedigree with COI. */
export const pedigree = query({
  args: { dogId: v.string() },
  handler: async (ctx, args) => {
    const found = await viewerDog(ctx, args.dogId);
    if (!found) return null;
    const { cells } = await dogTree(ctx, found.dog);
    return { cells, ...computeCoi(cells) };
  },
});

export const documents = query({
  args: { dogId: v.string() },
  handler: async (ctx, args) => {
    const found = await viewerDog(ctx, args.dogId);
    if (!found) return [];
    const docs = await ctx.db.query("documents").withIndex("by_dog", (q) => q.eq("dog", found.dog._id)).take(200);
    return await Promise.all(
      docs.map(async (d) => ({
        _id: d._id,
        title: d.title,
        kind: d.kind,
        fileName: d.fileName ?? null,
        url: await ctx.storage.getUrl(d.file),
      })),
    );
  },
});

/** Journal posts from the breeder, newest first. */
export const updates = query({
  args: { dogId: v.string() },
  handler: async (ctx, args) => {
    const found = await viewerDog(ctx, args.dogId);
    if (!found) return [];
    const rows = await ctx.db
      .query("dogUpdates")
      .withIndex("by_dog_and_postedAt", (q) => q.eq("dog", found.dog._id))
      .order("desc")
      .take(100);
    return await Promise.all(
      rows.map(async (u) => ({
        _id: u._id,
        title: u.title,
        body: u.body ?? null,
        postedAt: u.postedAt,
        photos: (await Promise.all(u.photos.map((p) => ctx.storage.getUrl(p)))).filter(
          (url): url is string => url !== null,
        ),
      })),
    );
  },
});

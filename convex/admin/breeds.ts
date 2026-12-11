import { ConvexError, v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { getKennelConfig } from "../lib/features";
import { cleanPageSeo, dropSeoImage } from "../lib/seo";
import { deleteTranslations, queueTranslation } from "../lib/translations";
import { notFound, optionalText, requireText } from "../lib/validate";
import {
  blockImageIds,
  pageBlockV,
  validateBlocks,
  type PageBlock,
} from "../shared/pageBlocks";
import { pageSeoV } from "../shared/seo";
import { slugify } from "../shared/slug";
import { imageUrls } from "./pages";

async function uniqueSlug(
  ctx: MutationCtx,
  wanted: string,
  self?: Id<"breeds">,
): Promise<string> {
  const base = slugify(wanted) || "rasa";
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = await ctx.db
      .query("breeds")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!taken || taken._id === self) return slug;
  }
  throw new ConvexError({
    code: "CONFLICT",
    message: "Adresa rasei este deja folosită.",
  });
}

async function dropUnusedImages(
  ctx: MutationCtx,
  before: PageBlock[],
  after: PageBlock[],
) {
  const kept = new Set(after.flatMap(blockImageIds));
  for (const id of new Set(before.flatMap(blockImageIds))) {
    if (!kept.has(id)) await ctx.storage.delete(id);
  }
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const [breeds, config] = await Promise.all([
      ctx.db.query("breeds").withIndex("by_position").take(20),
      getKennelConfig(ctx),
    ]);
    const items = await Promise.all(
      breeds.map(async (b) => ({
        _id: b._id,
        name: b.name,
        shortName: b.shortName ?? null,
        slug: b.slug,
        summary: b.summary ?? null,
        isPublic: b.isPublic,
        position: b.position,
        blockCount: b.blocks?.length ?? 0,
        updatedAt: b.updatedAt,
        coverImageUrl: b.coverImage ? await ctx.storage.getUrl(b.coverImage) : null,
      })),
    );
    return {
      breeds: items,
      maxBreeds: config.maxBreeds,
      plan: config.plan,
    };
  },
});

export const get = query({
  args: { breedId: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const id = ctx.db.normalizeId("breeds", args.breedId);
    const breed = id ? await ctx.db.get("breeds", id) : null;
    if (!breed) return null;
    const blocks = breed.blocks ?? [];
    return {
      ...breed,
      shortName: breed.shortName ?? "",
      summary: breed.summary ?? "",
      blocks,
      images: await imageUrls(ctx, blocks),
      coverImageUrl: breed.coverImage ? await ctx.storage.getUrl(breed.coverImage) : null,
      seo: breed.seo ?? {},
      seoImageUrl: breed.seo?.image ? await ctx.storage.getUrl(breed.seo.image) : null,
    };
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    shortName: v.optional(v.string()),
    summary: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const [existing, config] = await Promise.all([
      ctx.db.query("breeds").withIndex("by_position").take(20),
      getKennelConfig(ctx),
    ]);
    if (existing.length >= config.maxBreeds) {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: `Pachetul curent permite cel mult ${config.maxBreeds} ${config.maxBreeds === 1 ? "rasă" : "rase"}.`,
      });
    }
    const name = requireText(args.name, "Numele rasei", 120);
    const last = existing[existing.length - 1];
    const now = new Date().toISOString();
    const id = await ctx.db.insert("breeds", {
      name,
      shortName: optionalText(args.shortName, 60),
      slug: await uniqueSlug(ctx, name),
      summary: optionalText(args.summary, 500),
      blocks: [],
      isPublic: true,
      position: last ? last.position + 1 : 0,
      updatedAt: now,
    });
    await queueTranslation(ctx, "breeds", id);
    return id;
  },
});

export const save = mutation({
  args: {
    id: v.id("breeds"),
    name: v.string(),
    shortName: v.optional(v.string()),
    slug: v.string(),
    summary: v.optional(v.string()),
    blocks: v.array(pageBlockV),
    isPublic: v.boolean(),
    seo: v.optional(pageSeoV),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const breed = await ctx.db.get("breeds", args.id);
    if (!breed) notFound("Rasa");
    const problem = validateBlocks(args.blocks);
    if (problem) throw new ConvexError({ code: "BAD_REQUEST", message: problem });
    const name = requireText(args.name, "Numele rasei", 120);
    const slug = await uniqueSlug(ctx, args.slug || name, args.id);
    await dropUnusedImages(ctx, breed.blocks ?? [], args.blocks);
    await ctx.db.patch("breeds", args.id, {
      name,
      shortName: optionalText(args.shortName, 60),
      slug,
      summary: optionalText(args.summary, 500),
      blocks: args.blocks,
      isPublic: args.isPublic,
      seo: await cleanPageSeo(ctx, args.seo, breed.seo, { withDescription: false }),
      updatedAt: new Date().toISOString(),
    });
    await queueTranslation(ctx, "breeds", args.id);
    return slug;
  },
});

export const setCoverImage = mutation({
  args: { id: v.id("breeds"), image: v.union(v.id("_storage"), v.null()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const breed = await ctx.db.get("breeds", args.id);
    if (!breed) notFound("Rasa");
    if (breed.coverImage && breed.coverImage !== args.image) {
      await ctx.storage.delete(breed.coverImage);
    }
    await ctx.db.patch("breeds", args.id, {
      coverImage: args.image ?? undefined,
      updatedAt: new Date().toISOString(),
    });
    return null;
  },
});

export const move = mutation({
  args: { id: v.id("breeds"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const rows = await ctx.db.query("breeds").withIndex("by_position").take(20);
    const index = rows.findIndex((r) => r._id === args.id);
    if (index < 0) notFound("Rasa");
    const target = args.direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= rows.length) return null;
    const order = rows.map((r) => r._id);
    [order[index], order[target]] = [order[target], order[index]];
    for (const [position, rowId] of order.entries()) {
      const row = rows.find((r) => r._id === rowId);
      if (row && row.position !== position) {
        await ctx.db.patch("breeds", rowId, { position });
      }
    }
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("breeds") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const breed = await ctx.db.get("breeds", args.id);
    if (!breed) notFound("Rasa");
    const [dog, litter] = await Promise.all([
      ctx.db.query("dogs").withIndex("by_breedId", (q) => q.eq("breedId", args.id)).first(),
      ctx.db.query("litters").withIndex("by_breedId", (q) => q.eq("breedId", args.id)).first(),
    ]);
    if (dog || litter) {
      throw new ConvexError({
        code: "CONFLICT",
        message: "Rasa are câini sau fătări asociate. Mută-i mai întâi.",
      });
    }
    if (breed.coverImage) await ctx.storage.delete(breed.coverImage);
    await dropUnusedImages(ctx, breed.blocks ?? [], []);
    await dropSeoImage(ctx, breed.seo);
    await ctx.db.delete("breeds", args.id);
    await deleteTranslations(ctx, "breeds", args.id);
    return null;
  },
});

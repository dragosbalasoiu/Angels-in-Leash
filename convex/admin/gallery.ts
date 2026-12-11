import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { deleteTranslations, queueTranslation } from "../lib/translations";
import { notFound, optionalText } from "../lib/validate";
import { galleryCategoryV } from "../shared/validators";

const MAX_BATCH = 20;

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "gallery");
    const photos = await ctx.db.query("galleryPhotos").withIndex("by_addedAt").order("desc").take(300);
    return await Promise.all(
      photos.map(async (p) => ({
        _id: p._id,
        category: p.category,
        caption: p.caption ?? null,
        addedAt: p.addedAt,
        url: await ctx.storage.getUrl(p.image),
      })),
    );
  },
});

export const add = mutation({
  args: { images: v.array(v.id("_storage")), category: galleryCategoryV },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "gallery");
    if (args.images.length === 0 || args.images.length > MAX_BATCH) {
      throw new ConvexError({ code: "BAD_REQUEST", message: `Adaugă între 1 și ${MAX_BATCH} poze odată.` });
    }
    const now = Date.now();
    // Offset each timestamp so the batch keeps the order it was picked in.
    for (const [i, image] of args.images.entries()) {
      await ctx.db.insert("galleryPhotos", {
        image,
        category: args.category,
        addedAt: new Date(now + i).toISOString(),
      });
    }
    return null;
  },
});

export const update = mutation({
  args: { id: v.id("galleryPhotos"), category: galleryCategoryV, caption: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "gallery");
    const photo = await ctx.db.get("galleryPhotos", args.id);
    if (!photo) notFound("Fotografia");
    await ctx.db.patch("galleryPhotos", args.id, {
      category: args.category,
      caption: optionalText(args.caption, 200),
    });
    await queueTranslation(ctx, "galleryPhotos", args.id);
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("galleryPhotos") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "gallery");
    const photo = await ctx.db.get("galleryPhotos", args.id);
    if (!photo) notFound("Fotografia");
    await ctx.db.delete("galleryPhotos", args.id);
    await deleteTranslations(ctx, "galleryPhotos", args.id);
    await ctx.storage.delete(photo.image);
    return null;
  },
});

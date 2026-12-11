import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { deleteTranslations, queueTranslation } from "../lib/translations";
import { notFound, optionalText, requireText } from "../lib/validate";

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "reviews");
    const rows = await ctx.db.query("reviews").order("desc").take(300);
    return rows.map((r) => ({
      _id: r._id,
      author: r.author,
      location: r.location ?? null,
      body: r.body,
      rating: r.rating,
      isPublic: r.isPublic,
    }));
  },
});

function cleanRating(rating: number): number {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "Nota trebuie să fie între 1 și 5 stele." });
  }
  return rating;
}

const reviewArgs = {
  author: v.string(),
  location: v.optional(v.string()),
  body: v.string(),
  rating: v.number(),
  isPublic: v.boolean(),
};

function clean(args: { author: string; location?: string; body: string; rating: number; isPublic: boolean }) {
  return {
    author: requireText(args.author, "Numele", 120),
    location: optionalText(args.location, 120),
    body: requireText(args.body, "Textul recenziei", 3000),
    rating: cleanRating(args.rating),
    isPublic: args.isPublic,
  };
}

export const create = mutation({
  args: reviewArgs,
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "reviews");
    const id = await ctx.db.insert("reviews", clean(args));
    await queueTranslation(ctx, "reviews", id);
    return id;
  },
});

export const update = mutation({
  args: { id: v.id("reviews"), ...reviewArgs },
  handler: async (ctx, { id, ...rest }) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "reviews");
    if (!(await ctx.db.get("reviews", id))) notFound("Recenzia");
    await ctx.db.replace("reviews", id, clean(rest));
    await queueTranslation(ctx, "reviews", id);
    return null;
  },
});

export const setPublic = mutation({
  args: { id: v.id("reviews"), isPublic: v.boolean() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "reviews");
    if (!(await ctx.db.get("reviews", args.id))) notFound("Recenzia");
    await ctx.db.patch("reviews", args.id, { isPublic: args.isPublic });
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("reviews") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "reviews");
    if (!(await ctx.db.get("reviews", args.id))) notFound("Recenzia");
    await ctx.db.delete("reviews", args.id);
    await deleteTranslations(ctx, "reviews", args.id);
    return null;
  },
});

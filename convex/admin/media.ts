import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { deleteTranslations, queueTranslation } from "../lib/translations";
import { notFound, optionalText, requireText } from "../lib/validate";

function cleanUrl(raw: string): string {
  const trimmed = raw.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ConvexError({ code: "BAD_REQUEST", message: "Linkul nu este valid." });
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ConvexError({ code: "BAD_REQUEST", message: "Linkul trebuie să înceapă cu https:// sau http://." });
  }
  return trimmed;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "mediaAppearances");
    const rows = await ctx.db
      .query("mediaAppearances")
      .withIndex("by_addedAt")
      .order("desc")
      .take(200);
    return await Promise.all(
      rows.map(async (r) => ({
        _id: r._id,
        title: r.title,
        description: r.description ?? null,
        url: r.url,
        image: r.image ?? null,
        imageUrl: r.image ? await ctx.storage.getUrl(r.image) : null,
        isHighlight: r.isHighlight,
        isPublic: r.isPublic,
        addedAt: r.addedAt,
      })),
    );
  },
});

const mediaArgs = {
  title: v.string(),
  description: v.optional(v.string()),
  url: v.string(),
  image: v.optional(v.id("_storage")),
  isHighlight: v.boolean(),
  isPublic: v.boolean(),
};

function clean(args: {
  title: string;
  description?: string;
  url: string;
  image?: string;
  isHighlight: boolean;
  isPublic: boolean;
}) {
  return {
    title: requireText(args.title, "Titlul", 160),
    description: optionalText(args.description, 600),
    url: cleanUrl(args.url),
    isHighlight: args.isHighlight,
    isPublic: args.isPublic,
  };
}

export const create = mutation({
  args: mediaArgs,
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "mediaAppearances");
    const id = await ctx.db.insert("mediaAppearances", {
      ...clean(args),
      image: args.image,
      addedAt: new Date().toISOString(),
    });
    await queueTranslation(ctx, "mediaAppearances", id);
    return id;
  },
});

export const update = mutation({
  args: { id: v.id("mediaAppearances"), ...mediaArgs },
  handler: async (ctx, { id, ...rest }) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "mediaAppearances");
    const existing = await ctx.db.get("mediaAppearances", id);
    if (!existing) notFound("Apariția media");
    if (existing.image && existing.image !== rest.image) {
      await ctx.storage.delete(existing.image);
    }
    await ctx.db.patch("mediaAppearances", id, {
      ...clean(rest),
      image: rest.image,
    });
    await queueTranslation(ctx, "mediaAppearances", id);
    return null;
  },
});

export const setPublic = mutation({
  args: { id: v.id("mediaAppearances"), isPublic: v.boolean() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "mediaAppearances");
    if (!(await ctx.db.get("mediaAppearances", args.id))) notFound("Apariția media");
    await ctx.db.patch("mediaAppearances", args.id, { isPublic: args.isPublic });
    return null;
  },
});

export const setHighlight = mutation({
  args: { id: v.id("mediaAppearances"), isHighlight: v.boolean() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "mediaAppearances");
    if (!(await ctx.db.get("mediaAppearances", args.id))) notFound("Apariția media");
    await ctx.db.patch("mediaAppearances", args.id, { isHighlight: args.isHighlight });
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("mediaAppearances") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "mediaAppearances");
    const existing = await ctx.db.get("mediaAppearances", args.id);
    if (!existing) notFound("Apariția media");
    if (existing.image) await ctx.storage.delete(existing.image);
    await ctx.db.delete("mediaAppearances", args.id);
    await deleteTranslations(ctx, "mediaAppearances", args.id);
    return null;
  },
});

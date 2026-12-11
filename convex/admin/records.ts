import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { notFound, optionalText, requireText } from "../lib/validate";
import { documentKindV } from "../shared/validators";

const MAX_DOC_BYTES = 15 * 1024 * 1024;

export const listDocuments = query({
  args: { dogId: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const docs = await ctx.db.query("documents").withIndex("by_dog", (q) => q.eq("dog", args.dogId)).take(200);
    return await Promise.all(
      docs.map(async (d) => ({
        _id: d._id,
        _creationTime: d._creationTime,
        title: d.title,
        kind: d.kind,
        fileName: d.fileName ?? null,
        url: await ctx.storage.getUrl(d.file),
      })),
    );
  },
});

export const addDocument = mutation({
  args: {
    dogId: v.id("dogs"),
    title: v.string(),
    kind: documentKindV,
    file: v.id("_storage"),
    fileName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    if (!(await ctx.db.get("dogs", args.dogId))) notFound("Câinele");
    const meta = await ctx.db.system.get("_storage", args.file);
    if (!meta) notFound("Fișierul");
    if (meta.size > MAX_DOC_BYTES) {
      await ctx.storage.delete(args.file);
      throw new ConvexError({ code: "BAD_REQUEST", message: "Fișierul depășește 15 MB." });
    }
    return await ctx.db.insert("documents", {
      dog: args.dogId,
      title: requireText(args.title, "Titlul", 160),
      kind: args.kind,
      file: args.file,
      fileName: optionalText(args.fileName, 200),
    });
  },
});

export const removeDocument = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const doc = await ctx.db.get("documents", args.documentId);
    if (!doc) return null;
    await ctx.storage.delete(doc.file);
    await ctx.db.delete("documents", doc._id);
    return null;
  },
});

// ---------------------------------------------------------------- journal

export const listUpdates = query({
  args: { dogId: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const rows = await ctx.db
      .query("dogUpdates")
      .withIndex("by_dog_and_postedAt", (q) => q.eq("dog", args.dogId))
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

export const addUpdate = mutation({
  args: {
    dogId: v.id("dogs"),
    title: v.string(),
    body: v.optional(v.string()),
    photos: v.array(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    if (!(await ctx.db.get("dogs", args.dogId))) notFound("Câinele");
    if (args.photos.length > 8) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Maximum 8 poze pe postare." });
    }
    return await ctx.db.insert("dogUpdates", {
      dog: args.dogId,
      title: requireText(args.title, "Titlul", 160),
      body: optionalText(args.body, 5000),
      photos: args.photos,
      postedAt: new Date().toISOString(),
    });
  },
});

export const removeUpdate = mutation({
  args: { updateId: v.id("dogUpdates") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const update = await ctx.db.get("dogUpdates", args.updateId);
    if (!update) return null;
    for (const p of update.photos) await ctx.storage.delete(p);
    await ctx.db.delete("dogUpdates", update._id);
    return null;
  },
});

import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { getViewer, isBreeder, requireBreeder } from "../lib/auth";
import { notFound } from "../lib/validate";

const EMPTY_PAGE = { page: [], isDone: true, continueCursor: "" };

/** Contact-form inbox, newest first; `unreadOnly` filters before paginating. */
export const list = query({
  args: { paginationOpts: paginationOptsValidator, unreadOnly: v.boolean() },
  handler: async (ctx, args) => {
    if (!isBreeder(await getViewer(ctx))) return EMPTY_PAGE;
    const base = args.unreadOnly
      ? ctx.db.query("contactMessages").withIndex("by_read_and_sentAt", (q) => q.eq("read", false))
      : ctx.db.query("contactMessages").withIndex("by_sentAt");
    return await base.order("desc").paginate(args.paginationOpts);
  },
});

export const setRead = mutation({
  args: { id: v.id("contactMessages"), read: v.boolean() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const message = await ctx.db.get("contactMessages", args.id);
    if (!message) notFound("Mesajul");
    await ctx.db.patch("contactMessages", args.id, { read: args.read });
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("contactMessages") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const message = await ctx.db.get("contactMessages", args.id);
    if (!message) notFound("Mesajul");
    await ctx.db.delete("contactMessages", args.id);
    return null;
  },
});

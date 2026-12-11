import { mutation } from "./_generated/server";
import { requireBreeder } from "./lib/auth";

/** Short-lived upload URL for photos and documents (breeder only for now). */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

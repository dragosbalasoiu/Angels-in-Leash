import { defineTable } from "convex/server";
import { v } from "convex/values";
import { pageBlockV } from "../shared/pageBlocks";
import { pageSeoV } from "../shared/seo";
import { storedSystemPageKeyV } from "../shared/systemPages";
import { postStatusV } from "../shared/validators";

export const pageTables = {
  // Pages built in the visual editor. Blocks live on the page (capped at
  // PAGE_LIMITS.blocks) so a save replaces the layout in one step.
  pages: defineTable({
    slug: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    blocks: v.array(pageBlockV),
    status: postStatusV,
    showInNav: v.boolean(),
    publishedAt: v.optional(v.string()),
    updatedAt: v.string(),
    // Set on the site's built-in pages (home, about, contact, policies).
    systemKey: v.optional(storedSystemPageKeyV),
    seo: v.optional(pageSeoV),
  })
    .index("by_slug", ["slug"])
    .index("by_updatedAt", ["updatedAt"])
    .index("by_showInNav_and_status", ["showInNav", "status"])
    .index("by_systemKey", ["systemKey"]),
};

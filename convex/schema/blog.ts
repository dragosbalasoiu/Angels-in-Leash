import { defineTable } from "convex/server";
import { v } from "convex/values";
import { pageSeoV } from "../shared/seo";
import { postStatusV } from "../shared/validators";

export const blogTables = {
  // Body is Markdown: easy to translate and rendered without raw HTML.
  blogPosts: defineTable({
    slug: v.string(),
    title: v.string(),
    excerpt: v.optional(v.string()),
    body: v.string(),
    cover: v.optional(v.id("_storage")),
    category: v.optional(v.string()),
    breedId: v.optional(v.id("breeds")),
    faqs: v.optional(v.array(v.object({ q: v.string(), a: v.string() }))),
    status: postStatusV,
    publishedAt: v.optional(v.string()),
    updatedAt: v.string(),
    seo: v.optional(pageSeoV),
  })
    .index("by_slug", ["slug"])
    .index("by_status_and_publishedAt", ["status", "publishedAt"])
    .index("by_updatedAt", ["updatedAt"]),
};

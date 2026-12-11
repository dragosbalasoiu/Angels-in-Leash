import { defineTable } from "convex/server";
import { v } from "convex/values";
import { dayV, fixedMetaV } from "../shared/seo";

export const seoTables = {
  // Single record with the site-wide search settings (Setări → SEO).
  seoSettings: defineTable({
    titleTemplate: v.optional(v.string()),
    defaultDescription: v.optional(v.string()),
    shareImage: v.optional(v.id("_storage")),
    googleVerification: v.optional(v.string()),
    address: v.optional(
      v.object({
        street: v.optional(v.string()),
        locality: v.optional(v.string()),
        region: v.optional(v.string()),
        postalCode: v.optional(v.string()),
        country: v.string(),
      }),
    ),
    areaServed: v.optional(v.string()),
    hours: v.optional(
      v.object({
        byAppointment: v.boolean(),
        days: v.array(dayV),
        opens: v.optional(v.string()),
        closes: v.optional(v.string()),
      }),
    ),
    fixedPages: v.optional(
      v.object({ blog: v.optional(fixedMetaV), waitlist: v.optional(fixedMetaV), compat: v.optional(fixedMetaV) }),
    ),
    updatedAt: v.string(),
  }),
};

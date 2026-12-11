import { defineTable } from "convex/server";
import { v } from "convex/values";
import { planV } from "../shared/features";
import { pageBlockV } from "../shared/pageBlocks";
import { pageSeoV } from "../shared/seo";
import { kennelThemeV } from "../shared/theme";
import { galleryCategoryV, roleV, translatedTableV } from "../shared/validators";

export const siteTables = {
  users: defineTable({
    // Stable globally unique end user ID, format: `<issuer>|<subject>` for OIDC or optional with Convex Auth.
    // Imported accounts get an `import|<legacyId>` placeholder until claimed by email.
    tokenIdentifier: v.optional(v.string()),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    image: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    role: v.optional(roleV),
    phone: v.optional(v.string()),
    city: v.optional(v.string()),
    mapsUrl: v.optional(v.string()),
    avatar: v.optional(v.id("_storage")),
    legacyId: v.optional(v.string()),
    // Breeder's dashboard card order (ids from shared/dashboard.ts).
    dashboardLayout: v.optional(v.array(v.string())),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_email", ["email"])
    .index("by_role", ["role"])
    .index("by_legacyId", ["legacyId"]),

  // Single record with the kennel's public identity and settings.
  kennel: defineTable({
    name: v.string(),
    breed: v.optional(v.string()),
    tagline: v.optional(v.string()),
    about: v.optional(v.string()),
    city: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    cover: v.optional(v.id("_storage")),
    logo: v.optional(v.id("_storage")),
    favicon: v.optional(v.id("_storage")),
    socials: v.optional(v.record(v.string(), v.string())),
    gaId: v.optional(v.string()),
    // Verified Hercules Email sender used for contact notifications.
    emailFrom: v.optional(v.string()),
    plan: v.optional(planV),
    maxBreeds: v.optional(v.number()),
    features: v.optional(v.record(v.string(), v.boolean())),
    theme: v.optional(kennelThemeV),
    legacyId: v.optional(v.string()),
  }),

  // 1-3 breeds per kennel (enforced by plan/maxBreeds).
  breeds: defineTable({
    name: v.string(),
    shortName: v.optional(v.string()),
    slug: v.string(),
    summary: v.optional(v.string()),
    blocks: v.optional(v.array(pageBlockV)),
    coverImage: v.optional(v.id("_storage")),
    isPublic: v.boolean(),
    position: v.number(),
    seo: v.optional(pageSeoV),
    updatedAt: v.string(),
  })
    .index("by_slug", ["slug"])
    .index("by_position", ["position"])
    .index("by_isPublic_and_position", ["isPublic", "position"]),

  contactMessages: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    message: v.string(),
    read: v.boolean(),
    sentAt: v.string(),
  })
    .index("by_read_and_sentAt", ["read", "sentAt"])
    .index("by_email_and_sentAt", ["email", "sentAt"])
    .index("by_sentAt", ["sentAt"]),

  galleryPhotos: defineTable({
    image: v.id("_storage"),
    category: galleryCategoryV,
    caption: v.optional(v.string()),
    addedAt: v.string(),
    legacyId: v.optional(v.string()),
  })
    .index("by_addedAt", ["addedAt"])
    .index("by_category_and_addedAt", ["category", "addedAt"]),

  reviews: defineTable({
    author: v.string(),
    location: v.optional(v.string()),
    body: v.string(),
    rating: v.number(),
    isPublic: v.boolean(),
  }).index("by_isPublic", ["isPublic"]),

  mediaAppearances: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    url: v.string(),
    image: v.optional(v.id("_storage")),
    isHighlight: v.boolean(),
    isPublic: v.boolean(),
    addedAt: v.string(),
  })
    .index("by_addedAt", ["addedAt"])
    .index("by_isPublic_and_addedAt", ["isPublic", "addedAt"]),

  // English version of one text field. `source` is the Romanian text it was
  // made from, so a changed original is detected and re-translated.
  translations: defineTable({
    table: translatedTableV,
    docId: v.string(),
    field: v.string(),
    source: v.string(),
    text: v.string(),
    edited: v.boolean(), // corrected by hand in admin
    updatedAt: v.string(),
  }).index("by_table_and_docId", ["table", "docId"]),
  // Email 6-digit OTP login challenges.
  loginCodes: defineTable({
    email: v.string(),
    codeHash: v.string(),
    attempts: v.number(),
    expiresAt: v.number(),
    createdAt: v.number(),
    usedAt: v.optional(v.number()),
  }).index("by_email", ["email"]),
};

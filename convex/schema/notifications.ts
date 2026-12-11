import { defineTable } from "convex/server";
import { v } from "convex/values";

const eventV = v.string();
const recipientV = v.union(v.literal("crescator"), v.literal("proprietar"), v.literal("ambii"));

export const notificationTables = {
  notificationTemplates: defineTable({
    name: v.string(),
    subject: v.string(),
    body: v.string(),
    subjectEn: v.optional(v.string()),
    bodyEn: v.optional(v.string()),
  }),

  // One row per email attempt. Rows with status "trimis" and a `key` stop the same
  // notification from going out twice.
  notificationLog: defineTable({
    key: v.optional(v.string()),
    event: v.string(),
    rule: v.optional(v.id("notificationRules")),
    to: v.optional(v.string()),
    subject: v.optional(v.string()),
    status: v.union(v.literal("trimis"), v.literal("sarit"), v.literal("esuat")),
    reason: v.optional(v.string()),
    test: v.boolean(),
    sentAt: v.string(),
  })
    .index("by_key", ["key"])
    .index("by_sentAt", ["sentAt"]),

  notificationRules: defineTable({
    event: eventV,
    daysBefore: v.number(),
    recipient: recipientV,
    template: v.id("notificationTemplates"),
    enabled: v.boolean(),
  }).index("by_event", ["event"]),
};

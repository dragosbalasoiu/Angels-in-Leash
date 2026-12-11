import { defineTable } from "convex/server";
import { v } from "convex/values";
import {
  contractStatusV,
  financeCategoryV,
  financeTypeV,
  sexV,
} from "../shared/validators";

// Money is stored in bani (1 leu = 100 bani).
export const businessTables = {
  contractSettings: defineTable({
    templateBody: v.string(),
    breederSignature: v.optional(v.string()), // PNG data URL
  }),

  contracts: defineTable({
    token: v.string(),
    status: contractStatusV,
    litter: v.optional(v.id("litters")),
    waitlist: v.optional(v.id("waitlist")),
    user: v.optional(v.id("users")),
    recipientName: v.optional(v.string()),
    recipientEmail: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    sireName: v.optional(v.string()),
    damName: v.optional(v.string()),
    price: v.optional(v.number()),
    deposit: v.optional(v.number()),
    body: v.string(),
    signedBody: v.optional(v.string()),
    buyerName: v.optional(v.string()),
    buyerAddress: v.optional(v.string()),
    buyerCnp: v.optional(v.string()),
    puppySex: v.optional(sexV),
    buyerSignature: v.optional(v.string()),
    breederSignature: v.optional(v.string()),
    signedAt: v.optional(v.string()),
    signedIp: v.optional(v.string()),
    contentHash: v.optional(v.string()),
    // Set for contracts signed here; the hash covers `contractHashPayload` (shared/contract.ts).
    // Imported contracts keep the hash from the old system, which cannot be recomputed.
    hashVersion: v.optional(v.literal(1)),
    microchip: v.optional(v.string()),
    microchipAddedAt: v.optional(v.string()),
    sentAt: v.string(),
  })
    .index("by_token", ["token"])
    .index("by_user", ["user"])
    .index("by_recipientEmail", ["recipientEmail"])
    .index("by_waitlist", ["waitlist"])
    .index("by_status", ["status"]),

  financeEntries: defineTable({
    type: financeTypeV,
    amount: v.number(),
    date: v.string(),
    category: financeCategoryV,
    description: v.optional(v.string()),
    litter: v.optional(v.id("litters")),
    waitlist: v.optional(v.id("waitlist")),
  })
    .index("by_date", ["date"])
    .index("by_waitlist", ["waitlist"])
    .index("by_litter", ["litter"]),

  // Agreed total price per reservation.
  buyerFinance: defineTable({
    waitlist: v.id("waitlist"),
    price: v.number(),
    notes: v.optional(v.string()),
  }).index("by_waitlist", ["waitlist"]),

  // Fallback price per puppy.
  puppyFinance: defineTable({
    puppy: v.id("dogs"),
    price: v.number(),
    notes: v.optional(v.string()),
  }).index("by_puppy", ["puppy"]),
};

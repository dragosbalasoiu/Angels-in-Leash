import { defineTable } from "convex/server";
import { v } from "convex/values";
import {
  dogKindV,
  dogStatusV,
  litterStatusV,
  sexV,
} from "../shared/validators";

// Money is stored in bani (1 leu = 100 bani). Calendar dates are YYYY-MM-DD.
export const dogTables = {
  dogs: defineTable({
    name: v.string(), // official / pedigree name
    callName: v.optional(v.string()),
    sex: sexV,
    kind: dogKindV,
    status: dogStatusV,
    birthDate: v.optional(v.string()),
    color: v.optional(v.string()),
    registrationNo: v.optional(v.string()),
    microchip: v.optional(v.string()),
    titles: v.optional(v.string()),
    healthTests: v.optional(v.string()),
    bio: v.optional(v.string()),
    price: v.optional(v.number()),
    isPublic: v.boolean(),
    owner: v.optional(v.id("users")),
    photo: v.optional(v.id("_storage")),
    photos: v.optional(v.array(v.id("_storage"))),
    sire: v.optional(v.id("dogs")),
    dam: v.optional(v.id("dogs")),
    sireName: v.optional(v.string()),
    damName: v.optional(v.string()),
    litter: v.optional(v.id("litters")),
    collar: v.optional(v.id("collarColors")),
    collarColorLegacy: v.optional(v.string()),
    breedId: v.optional(v.id("breeds")),
    speciesBreed: v.optional(v.string()),
    trackHeat: v.optional(v.boolean()),
    slug: v.optional(v.string()),
    legacyId: v.optional(v.string()),
    characterDescription: v.optional(v.string()),
    characterPublic: v.optional(v.boolean()),
  })
    .index("by_kind_and_isPublic", ["kind", "isPublic"])
    .index("by_litter", ["litter"])
    .index("by_owner", ["owner"])
    .index("by_breedId", ["breedId"])
    .index("by_slug", ["slug"])
    .index("by_legacyId", ["legacyId"]),

  litters: defineTable({
    name: v.string(),
    sire: v.optional(v.id("dogs")),
    dam: v.optional(v.id("dogs")),
    sireName: v.optional(v.string()),
    damName: v.optional(v.string()),
    status: litterStatusV,
    matingDate: v.optional(v.string()),
    expectedDate: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    males: v.optional(v.number()),
    females: v.optional(v.number()),
    price: v.optional(v.number()),
    description: v.optional(v.string()),
    isPublic: v.boolean(),
    acceptingReservations: v.boolean(),
    photos: v.array(v.id("_storage")), // max 12
    breedId: v.optional(v.id("breeds")),
    speciesBreed: v.optional(v.string()),
    trackHeat: v.optional(v.boolean()),
    slug: v.optional(v.string()),
    legacyId: v.optional(v.string()),
    characterDescription: v.optional(v.string()),
    characterPublic: v.optional(v.boolean()),
  })
    .index("by_isPublic", ["isPublic"])
    .index("by_birthDate", ["birthDate"])
    .index("by_breedId", ["breedId"])
    .index("by_slug", ["slug"])
    .index("by_legacyId", ["legacyId"]),

  collarColors: defineTable({
    litter: v.id("litters"),
    label: v.string(),
    hex: v.string(),
    legacyId: v.optional(v.string()),
  })
    .index("by_litter", ["litter"])
    .index("by_legacyId", ["legacyId"]),

  // Manual 4-generation pedigree. pos: S/D path, max 4 letters (e.g. "SD" = sire's dam).
  pedigreeEntries: defineTable({
    dog: v.optional(v.id("dogs")),
    subject: v.optional(v.string()),
    pos: v.string(),
    name: v.string(),
  })
    .index("by_dog", ["dog"])
    .index("by_subject", ["subject"]),
};

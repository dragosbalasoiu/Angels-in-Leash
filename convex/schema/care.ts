import { defineTable } from "convex/server";
import { v } from "convex/values";
import { documentKindV, healthTypeV } from "../shared/validators";

export const careTables = {
  healthEvents: defineTable({
    dog: v.id("dogs"),
    type: healthTypeV,
    title: v.string(),
    date: v.string(),
    done: v.boolean(),
    notes: v.optional(v.string()),
    byOwner: v.boolean(),
  })
    .index("by_dog_and_date", ["dog", "date"])
    .index("by_done_and_date", ["done", "date"])
    .index("by_date", ["date"]),

  dogUpdates: defineTable({
    dog: v.id("dogs"),
    title: v.string(),
    body: v.optional(v.string()),
    photos: v.array(v.id("_storage")),
    postedAt: v.string(),
  }).index("by_dog_and_postedAt", ["dog", "postedAt"]),

  documents: defineTable({
    dog: v.id("dogs"),
    title: v.string(),
    kind: documentKindV,
    file: v.id("_storage"),
    fileName: v.optional(v.string()),
  }).index("by_dog", ["dog"]),

  weightLogs: defineTable({
    dog: v.id("dogs"),
    date: v.string(),
    weightG: v.number(),
    notes: v.optional(v.string()),
  }).index("by_dog_and_date", ["dog", "date"]),

  heatCycles: defineTable({
    dog: v.id("dogs"),
    startDate: v.string(),
    endDate: v.optional(v.string()),
    mated: v.boolean(),
    matingDates: v.array(v.string()),
    ovulationDate: v.optional(v.string()),
    // Male used for the mating: a breeding dog, or a free-text name for an external stud.
    sire: v.optional(v.id("dogs")),
    sireName: v.optional(v.string()),
    notes: v.optional(v.string()),
    legacyId: v.optional(v.string()),
  })
    .index("by_dog_and_startDate", ["dog", "startDate"])
    .index("by_startDate", ["startDate"])
    .index("by_sire", ["sire"])
    .index("by_legacyId", ["legacyId"]),

  progesteroneTests: defineTable({
    cycle: v.id("heatCycles"),
    date: v.string(),
    value: v.number(),
    notes: v.optional(v.string()),
  }).index("by_cycle_and_date", ["cycle", "date"]),

  mucusReadings: defineTable({
    cycle: v.id("heatCycles"),
    date: v.string(),
    reading: v.optional(v.string()),
    /** Numeric value from the vaginal smear, charted over the cycle. */
    value: v.optional(v.number()),
    notes: v.optional(v.string()),
  }).index("by_cycle_and_date", ["cycle", "date"]),
};

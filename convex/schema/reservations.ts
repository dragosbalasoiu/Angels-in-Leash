import { defineTable } from "convex/server";
import { v } from "convex/values";
import {
  letterV,
  questionKindV,
  sexPrefV,
  sexV,
  waitlistStatusV,
} from "../shared/validators";

const qaV = v.object({ question: v.string(), answer: v.string() });

export const reservationTables = {
  waitlist: defineTable({
    user: v.optional(v.id("users")),
    guestName: v.optional(v.string()),
    guestEmail: v.optional(v.string()),
    guestPhone: v.optional(v.string()),
    guestCity: v.optional(v.string()),
    litter: v.optional(v.id("litters")),
    sexPref: sexPrefV,
    colorPref: v.optional(v.string()),
    message: v.optional(v.string()),
    status: waitlistStatusV,
    depositPaid: v.boolean(),
    breederNote: v.optional(v.string()),
    answers: v.array(qaV),
    // Buyer compatibility answers: buyerQuestions id -> letter.
    buyerAnswers: v.optional(v.record(v.string(), letterV)),
    puppy: v.optional(v.id("dogs")),
    puppySex: v.optional(sexV),
    breedId: v.optional(v.id("breeds")),
    requestedAt: v.string(),
    legacyId: v.optional(v.string()),
  })
    .index("by_status", ["status"])
    .index("by_litter", ["litter"])
    .index("by_user", ["user"])
    .index("by_puppy", ["puppy"])
    .index("by_breedId", ["breedId"])
    .index("by_guestEmail_and_requestedAt", ["guestEmail", "requestedAt"])
    .index("by_legacyId", ["legacyId"]),

  waitlistQuestions: defineTable({
    label: v.string(),
    help: v.optional(v.string()),
    kind: questionKindV,
    options: v.optional(v.string()),
    required: v.boolean(),
    active: v.boolean(),
    position: v.number(),
    breedId: v.optional(v.id("breeds")),
  })
    .index("by_position", ["position"])
    .index("by_active_and_position", ["active", "position"]),

  buyerQuestions: defineTable({
    section: v.string(),
    label: v.string(),
    options: v.array(v.object({ key: letterV, text: v.string() })),
    required: v.boolean(),
    active: v.boolean(),
    position: v.number(),
    breedId: v.optional(v.id("breeds")),
    legacyId: v.optional(v.string()),
  })
    .index("by_position", ["position"])
    .index("by_active_and_position", ["active", "position"])
    .index("by_legacyId", ["legacyId"]),

  compatQuestions: defineTable({
    section: v.string(),
    label: v.string(),
    options: v.array(
      v.object({
        key: letterV,
        text: v.string(),
        meaning: v.optional(v.string()),
      }),
    ),
    active: v.boolean(),
    position: v.number(),
    breedId: v.optional(v.id("breeds")),
    legacyId: v.optional(v.string()),
  })
    .index("by_position", ["position"])
    .index("by_active_and_position", ["active", "position"])
    .index("by_legacyId", ["legacyId"]),

  compatVerdicts: defineTable({
    letter: letterV,
    title: v.string(),
    subtitle: v.optional(v.string()),
    body: v.string(),
  }).index("by_letter", ["letter"]),

  // Anonymous results of the public compatibility quiz.
  compatSubmissions: defineTable({
    answers: v.record(v.string(), letterV),
    countA: v.number(),
    countB: v.number(),
    countC: v.number(),
    verdict: letterV,
    submittedAt: v.string(),
  }).index("by_submittedAt", ["submittedAt"]),

  temperamentTests: defineTable({
    position: v.number(),
    title: v.string(),
    shortTitle: v.optional(v.string()),
    situation: v.string(),
    answers: v.array(v.object({ score: v.number(), text: v.string() })),
    legacyId: v.optional(v.string()),
  })
    .index("by_position", ["position"])
    .index("by_legacyId", ["legacyId"]),

  // scores: temperamentTests id -> 1..5
  temperamentResults: defineTable({
    puppy: v.id("dogs"),
    scores: v.record(v.string(), v.number()),
    testedOn: v.optional(v.string()),
    notes: v.optional(v.string()),
  }).index("by_puppy", ["puppy"]),
};

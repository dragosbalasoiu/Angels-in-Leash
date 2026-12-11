import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { getViewer } from "./lib/auth";
import { hasFeature, requireFeature } from "./lib/features";
import { translator } from "./lib/translations";
import { litterAvailability } from "./shared/availability";
import { letterV, localeV, sexPrefV } from "./shared/validators";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PER_DAY = 3;

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

export async function activeWaitlistQuestions(ctx: QueryCtx, breedId?: Id<"breeds">) {
  const rows = await ctx.db
    .query("waitlistQuestions")
    .withIndex("by_active_and_position", (q) => q.eq("active", true))
    .take(100);
  if (!breedId) return rows;
  return rows.filter((q) => !q.breedId || q.breedId === breedId);
}

export async function activeBuyerQuestions(ctx: QueryCtx, breedId?: Id<"breeds">) {
  const rows = await ctx.db
    .query("buyerQuestions")
    .withIndex("by_active_and_position", (q) => q.eq("active", true))
    .take(100);
  if (!breedId) return rows;
  return rows.filter((q) => !q.breedId || q.breedId === breedId);
}

/** Litters a visitor can ask for: public, open for reservations, not finished. */
async function openLitters(ctx: QueryCtx) {
  const litters = await ctx.db
    .query("litters")
    .withIndex("by_isPublic", (q) => q.eq("isPublic", true))
    .take(30);
  const open = litters.filter((l) => l.acceptingReservations && l.status !== "finalizata");
  return await Promise.all(
    open.map(async (litter) => {
      const [puppies, reservations] = await Promise.all([
        ctx.db.query("dogs").withIndex("by_litter", (q) => q.eq("litter", litter._id)).take(40),
        ctx.db.query("waitlist").withIndex("by_litter", (q) => q.eq("litter", litter._id)).take(200),
      ]);
      return {
        _id: litter._id,
        slug: litter.slug ?? litter._id,
        name: litter.name,
        status: litter.status,
        birthDate: litter.birthDate ?? null,
        expectedDate: litter.expectedDate ?? null,
        puppyCount: puppies.length,
        breedId: litter.breedId ?? null,
        availability: litterAvailability(puppies, reservations),
      };
    }),
  );
}

/** Everything the public reservation form needs. */
export const form = query({
  args: { locale: v.optional(localeV), breedId: v.optional(v.id("breeds")) },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "waitlist"))) {
      return { questions: [], buyerQuestions: [], litters: [] };
    }
    const [questions, buyerQuestions, litters] = await Promise.all([
      activeWaitlistQuestions(ctx, args.breedId),
      activeBuyerQuestions(ctx, args.breedId),
      openLitters(ctx),
    ]);
    return {
      questions: await Promise.all(
        questions.map(async (q) => {
          const t = await translator(ctx, "waitlistQuestions", q._id, args.locale);
          return {
            _id: q._id,
            label: t.text("label", q.label),
            help: t.opt("help", q.help),
            kind: q.kind,
            options: q.kind === "select" ? selectOptions(q.options, t.opt("options", q.options)) : [],
            required: q.required,
          };
        }),
      ),
      buyerQuestions: await Promise.all(
        buyerQuestions.map(async (q) => {
          const t = await translator(ctx, "buyerQuestions", q._id, args.locale);
          return {
            _id: q._id,
            section: t.text("section", q.section),
            label: t.text("label", q.label),
            options: q.options.map((o) => ({ key: o.key, text: t.text(`options.${o.key}.text`, o.text) })),
            required: q.required,
          };
        }),
      ),
      litters,
    };
  },
});

/**
 * Select options keep the Romanian value (what the breeder sees and the server
 * checks) with a label in the visitor's language. A translation that lost or
 * gained lines is ignored.
 */
function selectOptions(raw: string | undefined, translated: string | null) {
  const values = splitOptions(raw);
  const labels = splitOptions(translated ?? undefined);
  const usable = labels.length === values.length;
  return values.map((value, i) => ({ value, label: usable ? labels[i] : value }));
}

/** Select options are stored one per line (commas accepted for older entries). */
export function splitOptions(raw: string | undefined): string[] {
  if (!raw) return [];
  const parts = raw.includes("\n") ? raw.split("\n") : raw.split(",");
  return parts.map((p) => p.trim()).filter(Boolean);
}

async function checkRateLimit(ctx: MutationCtx, email: string) {
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const recent = await ctx.db
    .query("waitlist")
    .withIndex("by_guestEmail_and_requestedAt", (q) =>
      q.eq("guestEmail", email).gte("requestedAt", dayAgo),
    )
    .take(MAX_PER_DAY);
  if (recent.length >= MAX_PER_DAY) {
    throw new ConvexError({
      code: "CONFLICT",
      message: "Ai trimis deja câteva cereri azi. Te rugăm să ne scrii pe pagina de contact.",
    });
  }
}

function cleanAnswers(
  questions: Doc<"waitlistQuestions">[],
  given: Record<string, string>,
): Array<{ question: string; answer: string }> {
  const out: Array<{ question: string; answer: string }> = [];
  for (const q of questions) {
    const answer = (given[q._id] ?? "").trim();
    if (!answer) {
      if (q.required) bad(`Răspunde la întrebarea: „${q.label}”.`);
      continue;
    }
    if (answer.length > 3000) bad("Un răspuns este prea lung.");
    if (q.kind === "select" && !splitOptions(q.options).includes(answer)) {
      bad(`Alege o variantă pentru: „${q.label}”.`);
    }
    if (q.kind === "yesno" && answer !== "Da" && answer !== "Nu") {
      bad(`Alege Da sau Nu pentru: „${q.label}”.`);
    }
    out.push({ question: q.label, answer });
  }
  return out;
}

/** Public reservation request. Works for guests and signed-in users. */
export const submit = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    city: v.string(),
    litter: v.optional(v.id("litters")),
    breedId: v.optional(v.id("breeds")),
    sexPref: sexPrefV,
    message: v.optional(v.string()),
    answers: v.record(v.string(), v.string()),
    buyerAnswers: v.record(v.string(), letterV),
    consent: v.boolean(),
    website: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<Id<"waitlist"> | null> => {
    if (args.website) return null; // honeypot
    await requireFeature(ctx, "waitlist");
    if (!args.consent) bad("Trebuie să accepți prelucrarea datelor.");
    const name = args.name.trim();
    const email = args.email.trim().toLowerCase();
    const phone = args.phone.trim();
    const city = args.city.trim();
    const message = args.message?.trim() || undefined;
    if (name.length < 2 || name.length > 120) bad("Numele nu este valid.");
    if (!EMAIL_RE.test(email) || email.length > 200) bad("Adresa de email nu este validă.");
    if (phone.length < 6 || phone.length > 40) bad("Telefonul nu este valid.");
    if (city.length < 2 || city.length > 120) bad("Scrie localitatea.");
    if (message && message.length > 3000) bad("Mesajul este prea lung.");

    let resolvedBreedId = args.breedId;
    if (args.litter) {
      const litter = await ctx.db.get("litters", args.litter);
      if (!litter || !litter.isPublic || !litter.acceptingReservations || litter.status === "finalizata") {
        bad("Fătarea aleasă nu mai primește rezervări.");
      }
      resolvedBreedId = litter.breedId ?? resolvedBreedId;
    }

    await checkRateLimit(ctx, email);

    const [questions, buyerQuestions, viewer] = await Promise.all([
      activeWaitlistQuestions(ctx, resolvedBreedId),
      activeBuyerQuestions(ctx, resolvedBreedId),
      getViewer(ctx),
    ]);
    const answers = cleanAnswers(questions, args.answers);
    const buyerAnswers: Record<string, "A" | "B" | "C"> = {};
    for (const q of buyerQuestions) {
      const letter = args.buyerAnswers[q._id];
      if (letter) buyerAnswers[q._id] = letter;
      else if (q.required) bad(`Alege un răspuns pentru: „${q.label}”.`);
    }

    const id = await ctx.db.insert("waitlist", {
      user: viewer?._id,
      guestName: name,
      guestEmail: email,
      guestPhone: phone,
      guestCity: city,
      litter: args.litter,
      breedId: resolvedBreedId,
      sexPref: args.sexPref,
      message,
      status: "in_asteptare",
      depositPaid: false,
      answers,
      buyerAnswers: Object.keys(buyerAnswers).length > 0 ? buyerAnswers : undefined,
      requestedAt: new Date().toISOString(),
    });
    await ctx.scheduler.runAfter(0, internal.emails.notifyReservation, { waitlistId: id });
    return id;
  },
});

export const notificationData = internalQuery({
  args: { waitlistId: v.id("waitlist") },
  handler: async (ctx, { waitlistId }) => {
    const entry = await ctx.db.get("waitlist", waitlistId);
    if (!entry?.guestEmail) return null;
    return { name: entry.guestName ?? "Un vizitator", email: entry.guestEmail };
  },
});

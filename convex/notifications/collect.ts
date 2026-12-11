import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, internalQuery, query, type QueryCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { averageInterval, summarizeHeats } from "../shared/heat";
import { buildNotificationEmail, DEFAULT_RULES, renderTemplate, type DigestItem } from "../shared/notifications";

const BUCHAREST = "Europe/Bucharest";
const LIMIT = 200;

/** Today's calendar day in Romania, as YYYY-MM-DD. */
export function bucharestToday(now = new Date()): string {
  return now.toLocaleDateString("sv-SE", { timeZone: BUCHAREST });
}

export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function displayDate(day: string): string {
  const [y, m, d] = day.split("-");
  return `${d}.${m}.${y}`;
}

export type Planned = {
  rule: Doc<"notificationRules">["_id"];
  event: string;
  key: string;
  keys: string[];
  to: string;
  subject: string;
  body: string;
};

type Hit = {
  sourceId: string;
  date: string;
  dogName: string;
  owner: Doc<"users"> | null;
  ownerOnly?: boolean;
  extra?: Record<string, string>;
};

const WEIGH_WEEKS = 8;

/** One hit per litter per completed week of life (1 to 8), on the day the week is completed. */
async function weighingHits(ctx: QueryCtx, from: string, to: string): Promise<Hit[]> {
  const litters = await ctx.db
    .query("litters")
    .withIndex("by_birthDate", (q) => q.gte("birthDate", addDays(from, -7 * WEIGH_WEEKS)).lte("birthDate", to))
    .take(LIMIT);
  const hits: Hit[] = [];
  for (const l of litters) {
    if (!l.birthDate) continue;
    for (let week = 1; week <= WEIGH_WEEKS; week++) {
      const date = addDays(l.birthDate, 7 * week);
      if (date < from || date > to) continue;
      hits.push({ sourceId: `${l._id}:w${week}`, date, dogName: l.name, owner: null, extra: { nume_cuib: l.name, saptamana: String(week) } });
    }
  }
  return hits;
}

async function dogHit(ctx: QueryCtx, dog: Doc<"dogs">, sourceId: string, date: string): Promise<Hit> {
  const owner = dog.owner ? await ctx.db.get("users", dog.owner) : null;
  return { sourceId, date, dogName: dog.callName ?? dog.name, owner, ownerOnly: dog.kind === "extern" };
}

async function healthHits(ctx: QueryCtx, type: "vaccin" | "deparazitare", from: string, to: string): Promise<Hit[]> {
  const events = await ctx.db
    .query("healthEvents")
    .withIndex("by_done_and_date", (q) => q.eq("done", false).gte("date", from).lte("date", to))
    .take(LIMIT);
  const hits: Hit[] = [];
  for (const e of events) {
    if (e.type !== type) continue;
    const dog = await ctx.db.get("dogs", e.dog);
    if (dog) hits.push(await dogHit(ctx, dog, e._id, e.date));
  }
  return hits;
}

async function litterHits(ctx: QueryCtx, from: string, to: string): Promise<Hit[]> {
  const litters = await ctx.db.query("litters").take(LIMIT);
  const hits: Hit[] = [];
  for (const l of litters) {
    if (l.status !== "planificata" && l.status !== "confirmata") continue;
    if (!l.expectedDate || l.expectedDate < from || l.expectedDate > to) continue;
    const dam = l.dam ? await ctx.db.get("dogs", l.dam) : null;
    hits.push({ sourceId: l._id, date: l.expectedDate, dogName: dam?.callName ?? dam?.name ?? l.damName ?? l.name, owner: null });
  }
  return hits;
}

async function matingHits(ctx: QueryCtx, from: string, to: string): Promise<Hit[]> {
  const cycles = await ctx.db
    .query("heatCycles")
    .withIndex("by_startDate", (q) => q.gte("startDate", addDays(from, -120)))
    .take(LIMIT);
  const hits: Hit[] = [];
  for (const c of cycles) {
    const date = c.matingDates.find((d) => d >= from && d <= to);
    if (!date) continue;
    const dog = await ctx.db.get("dogs", c.dog);
    if (dog) hits.push(await dogHit(ctx, dog, `${c._id}:${date}`, date));
  }
  return hits;
}

/** Next heat uses the same rhythm calculation as the UI (own average, else dam's average, else 180 days). */
async function heatHits(ctx: QueryCtx, from: string, to: string): Promise<Hit[]> {
  const [breeders, externs] = await Promise.all([
    ctx.db
      .query("dogs")
      .withIndex("by_kind_and_isPublic", (q) => q.eq("kind", "reproducator"))
      .take(LIMIT),
    ctx.db
      .query("dogs")
      .withIndex("by_kind_and_isPublic", (q) => q.eq("kind", "extern"))
      .take(LIMIT),
  ]);
  const dogs = [
    ...breeders.filter((d) => d.sex === "femela" && d.status === "activ"),
    ...externs.filter((d) => d.sex === "femela" && d.trackHeat === true),
  ];
  const hits: Hit[] = [];
  for (const dog of dogs) {
    const cycles = await ctx.db
      .query("heatCycles")
      .withIndex("by_dog_and_startDate", (q) => q.eq("dog", dog._id))
      .order("desc")
      .take(40);
    const last = cycles[0];
    if (!last) continue;
    let damInterval: number | null = null;
    if (cycles.length < 2 && dog.dam) {
      const damCycles = await ctx.db
        .query("heatCycles")
        .withIndex("by_dog_and_startDate", (q) => q.eq("dog", dog.dam!))
        .take(40);
      damInterval = averageInterval(damCycles.map((c) => c.startDate));
    }
    const summary = summarizeHeats(cycles, damInterval);
    const expected = summary.next[0];
    if (expected && expected >= from && expected <= to) {
      hits.push(await dogHit(ctx, dog, `${dog._id}:${last._id}`, expected));
    }
  }
  return hits;
}

function findHits(ctx: QueryCtx, event: string, from: string, to: string): Promise<Hit[]> {
  switch (event) {
    case "vaccin":
    case "deparazitare":
      return healthHits(ctx, event, from, to);
    case "fatare":
      return litterHits(ctx, from, to);
    case "cantarire_pui":
      return weighingHits(ctx, from, to);
    case "monta":
      return matingHits(ctx, from, to);
    case "calduri":
      return heatHits(ctx, from, to);
    default:
      return Promise.resolve([]);
  }
}

export async function breederEmail(ctx: QueryCtx, kennel: Doc<"kennel"> | null): Promise<string | null> {
  if (kennel?.email) return kennel.email;
  const breeder = await ctx.db
    .query("users")
    .withIndex("by_role", (q) => q.eq("role", "breeder"))
    .first();
  return breeder?.email ?? null;
}

function recipientsFor(rule: Doc<"notificationRules">, hit: Hit, breeder: string | null): string[] {
  const out: string[] = [];
  if (!hit.ownerOnly && (rule.recipient === "crescator" || rule.recipient === "ambii") && breeder) out.push(breeder);
  if ((hit.ownerOnly || rule.recipient === "proprietar" || rule.recipient === "ambii") && hit.owner?.email) out.push(hit.owner.email);
  return [...new Set(out)];
}

/** Notifications that are due today and have not been sent yet. */
export const due = internalQuery({
  args: { today: v.string() },
  handler: async (ctx, { today }) => {
    const [rules, kennel] = await Promise.all([
      ctx.db.query("notificationRules").take(LIMIT),
      ctx.db.query("kennel").first(),
    ]);
    const breeder = await breederEmail(ctx, kennel);
    const kennelName = kennel?.name ?? "Canisa";
    const planned: Planned[] = [];
    for (const rule of rules) {
      if (!rule.enabled) continue;
      const template = await ctx.db.get("notificationTemplates", rule.template);
      if (!template) continue;
      const hits = await findHits(ctx, rule.event, today, addDays(today, rule.daysBefore));
      const byRecipient = new Map<string, { recipientName?: string; items: DigestItem[] }>();
      for (const hit of hits) {
        const data = {
          nume_câine: hit.dogName,
          data: displayDate(hit.date),
          nume_proprietar: hit.owner?.name ?? "",
          nume_canisa: kennelName,
          ...hit.extra,
        };
        const label = hit.extra?.saptamana ? `${hit.dogName} (săpt. ${hit.extra.saptamana})` : hit.dogName;
        for (const to of recipientsFor(rule, hit, breeder)) {
          const key = `${rule._id}|${hit.sourceId}|${hit.date}|${to}`;
          const sent = await ctx.db
            .query("notificationLog")
            .withIndex("by_key", (q) => q.eq("key", key))
            .first();
          if (sent?.status === "trimis") continue;
          const group = byRecipient.get(to) ?? { recipientName: hit.owner?.name ?? undefined, items: [] };
          group.items.push({
            key,
            label,
            dateDisplay: data.data,
            subject: renderTemplate(template.subject, data),
            body: renderTemplate(template.body, data),
          });
          byRecipient.set(to, group);
        }
      }
      for (const [to, group] of byRecipient) {
        const email = buildNotificationEmail({
          ruleName: template.name,
          kennelName,
          recipientName: group.recipientName,
          items: group.items,
        });
        planned.push({
          rule: rule._id,
          event: rule.event,
          key: email.keys[0],
          keys: email.keys,
          to,
          subject: email.subject,
          body: email.body,
        });
      }
    }
    return { planned, from: kennel?.emailFrom ?? null, kennelName, replyTo: breeder };
  },
});

/** Events that were emailed before rules existed: they keep working until the breeder defines a rule. */
const LEGACY_EVENTS = ["mesaj_nou", "contract_de_semnat", "contract_semnat", "pui_atribuit"];

/** Enabled rules (with their templates) for an immediate event, plus the sender details. */
export const forEvent = internalQuery({
  args: { event: v.string(), key: v.string() },
  handler: async (ctx, { event, key }) => {
    const [rules, kennel] = await Promise.all([
      ctx.db.query("notificationRules").withIndex("by_event", (q) => q.eq("event", event)).take(20),
      ctx.db.query("kennel").first(),
    ]);
    const messages: { recipient: Doc<"notificationRules">["recipient"]; subject: string; body: string; rule: Doc<"notificationRules">["_id"] | null }[] = [];
    for (const rule of rules) {
      if (!rule.enabled) continue;
      const template = await ctx.db.get("notificationTemplates", rule.template);
      if (template) messages.push({ recipient: rule.recipient, subject: template.subject, body: template.body, rule: rule._id });
    }
    if (rules.length === 0 && LEGACY_EVENTS.includes(event)) {
      const fallback = DEFAULT_RULES.find((d) => d.event === event);
      if (fallback) messages.push({ recipient: fallback.recipient, subject: fallback.subject, body: fallback.body, rule: null });
    }
    return {
      messages,
      from: kennel?.emailFrom ?? null,
      kennelName: kennel?.name ?? "Canisa",
      breeder: await breederEmail(ctx, kennel),
      key,
    };
  },
});

/** True when this exact notification was already sent. */
export const alreadySent = internalQuery({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const sent = await ctx.db.query("notificationLog").withIndex("by_key", (q) => q.eq("key", key)).first();
    return sent?.status === "trimis";
  },
});

export const record = internalMutation({
  args: {
    key: v.optional(v.string()),
    event: v.string(),
    rule: v.optional(v.id("notificationRules")),
    to: v.optional(v.string()),
    subject: v.optional(v.string()),
    status: v.union(v.literal("trimis"), v.literal("sarit"), v.literal("esuat")),
    reason: v.optional(v.string()),
    test: v.boolean(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("notificationLog", { ...args, sentAt: new Date().toISOString() });
    return null;
  },
});

/** Latest sends for the admin page. */
export const recentLog = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    return await ctx.db.query("notificationLog").withIndex("by_sentAt").order("desc").take(30);
  },
});

/** Data for a test email: the rule's template filled with sample values, sent to the signed-in breeder. */
export const testData = query({
  args: { rule: v.id("notificationRules") },
  handler: async (ctx, args) => {
    const breeder = await requireBreeder(ctx);
    const rule = await ctx.db.get("notificationRules", args.rule);
    if (!rule) throw new ConvexError({ code: "NOT_FOUND", message: "Regula nu există." });
    const [template, kennel] = await Promise.all([ctx.db.get("notificationTemplates", rule.template), ctx.db.query("kennel").first()]);
    if (!template) throw new ConvexError({ code: "NOT_FOUND", message: "Șablonul nu există." });
    return {
      event: rule.event,
      subject: template.subject,
      body: template.body,
      to: breeder.email ?? null,
      from: kennel?.emailFrom ?? null,
      kennelName: kennel?.name ?? "Canisa",
    };
  },
});

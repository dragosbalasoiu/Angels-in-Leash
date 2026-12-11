import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { optionalText, requireText } from "../lib/validate";
import { DEFAULT_RULES, NOTIFICATION_EVENTS, type NotificationEvent } from "../shared/notifications";

const MAX_TEMPLATES = 100;
const MAX_RULES = 200;

const recipientV = v.union(v.literal("crescator"), v.literal("proprietar"), v.literal("ambii"));

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

function checkEvent(event: string): NotificationEvent {
  const found = NOTIFICATION_EVENTS.find((e) => e === event);
  if (!found) bad("Eveniment necunoscut.");
  return found;
}

function checkDays(days: number): number {
  if (!Number.isInteger(days) || days < 0 || days > 365) bad("Zilele de avans trebuie să fie între 0 și 365.");
  return days;
}


/** Templates with the rules that use them, for the admin page. */
export const overview = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "notifications");
    const [templates, rules] = await Promise.all([
      ctx.db.query("notificationTemplates").take(MAX_TEMPLATES),
      ctx.db.query("notificationRules").take(MAX_RULES),
    ]);
    return { templates, rules };
  },
});

const templateFields = {
  name: v.string(),
  subject: v.string(),
  body: v.string(),
  subjectEn: v.optional(v.string()),
  bodyEn: v.optional(v.string()),
};

function cleanTemplate(args: { name: string; subject: string; body: string; subjectEn?: string; bodyEn?: string }) {
  const subjectEn = optionalText(args.subjectEn, 200);
  const bodyEn = optionalText(args.bodyEn, 5000);
  return {
    name: requireText(args.name, "Numele șablonului", 80),
    subject: requireText(args.subject, "Subiectul", 200),
    body: requireText(args.body, "Textul", 5000),
    subjectEn,
    bodyEn,
  };
}

export const saveTemplate = mutation({
  args: { id: v.optional(v.id("notificationTemplates")), ...templateFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "notifications");
    const fields = cleanTemplate(args);
    if (args.id) {
      const existing = await ctx.db.get("notificationTemplates", args.id);
      if (!existing) bad("Șablonul nu există.");
      await ctx.db.replace("notificationTemplates", args.id, fields);
      return args.id;
    }
    return await ctx.db.insert("notificationTemplates", fields);
  },
});

export const removeTemplate = mutation({
  args: { id: v.id("notificationTemplates") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "notifications");
    const rules = await ctx.db.query("notificationRules").take(MAX_RULES);
    if (rules.some((r) => r.template === args.id)) bad("Șablonul este folosit de o regulă. Șterge sau schimbă mai întâi regula.");
    await ctx.db.delete("notificationTemplates", args.id);
    return null;
  },
});

const ruleFields = {
  event: v.string(),
  daysBefore: v.number(),
  recipient: recipientV,
  template: v.id("notificationTemplates"),
  enabled: v.boolean(),
};

async function cleanRule(
  ctx: MutationCtx,
  args: { event: string; daysBefore: number; recipient: Doc<"notificationRules">["recipient"]; template: Doc<"notificationTemplates">["_id"]; enabled: boolean },
) {
  const template = await ctx.db.get("notificationTemplates", args.template);
  if (!template) bad("Alege un șablon valid.");
  return {
    event: checkEvent(args.event),
    daysBefore: checkDays(args.daysBefore),
    recipient: args.recipient,
    template: args.template,
    enabled: args.enabled,
  };
}

export const saveRule = mutation({
  args: { id: v.optional(v.id("notificationRules")), ...ruleFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "notifications");
    const fields = await cleanRule(ctx, args);
    if (args.id) {
      const existing = await ctx.db.get("notificationRules", args.id);
      if (!existing) bad("Regula nu există.");
      await ctx.db.replace("notificationRules", args.id, fields);
      return args.id;
    }
    return await ctx.db.insert("notificationRules", fields);
  },
});

export const setRuleEnabled = mutation({
  args: { id: v.id("notificationRules"), enabled: v.boolean() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "notifications");
    await ctx.db.patch("notificationRules", args.id, { enabled: args.enabled });
    return null;
  },
});

export const removeRule = mutation({
  args: { id: v.id("notificationRules") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "notifications");
    await ctx.db.delete("notificationRules", args.id);
    return null;
  },
});

/** Creates the starter templates and (switched off) rules, only when there are none yet. */
export const createDefaults = mutation({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "notifications");
    const existing = await ctx.db.query("notificationTemplates").first();
    if (existing) return null;
    for (const d of DEFAULT_RULES) {
      const template = await ctx.db.insert("notificationTemplates", { name: d.name, subject: d.subject, body: d.body });
      await ctx.db.insert("notificationRules", {
        event: d.event,
        daysBefore: d.days,
        recipient: d.recipient,
        template,
        enabled: false,
      });
    }
    return null;
  },
});

/** Inserts any missing default rules/templates (e.g. newly added events like pui_atribuit). */
export const seedMissingDefaults = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existingRules = await ctx.db.query("notificationRules").take(MAX_RULES);
    const existingEvents = new Set(existingRules.map((r) => r.event));
    let created = 0;
    for (const d of DEFAULT_RULES) {
      if (existingEvents.has(d.event)) continue;
      const template = await ctx.db.insert("notificationTemplates", {
        name: d.name,
        subject: d.subject,
        body: d.body,
      });
      await ctx.db.insert("notificationRules", {
        event: d.event,
        daysBefore: d.days,
        recipient: d.recipient,
        template,
        enabled: d.event === "pui_atribuit",
      });
      created++;
    }
    return { created };
  },
});

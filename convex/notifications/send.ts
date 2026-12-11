"use node";

import escapeHtml from "escape-html";
import { Resend } from "resend";
import { ConvexError, v } from "convex/values";
import { api, internal } from "../_generated/api";
import { action, internalAction } from "../_generated/server";
import { SAMPLE_DATA, renderTemplate } from "../shared/notifications";

function bodyHtml(body: string): string {
  return `<div style="white-space:pre-wrap;font-family:sans-serif">${escapeHtml(body)}</div>`;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 300) : "Eroare necunoscută";
}

async function sendEmail(params: {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY nu este configurat în variabilele de mediu Convex.");
  }
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: params.from,
    to: params.to,
    replyTo: params.replyTo,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
  if (error) {
    throw new Error(error.message || "Trimiterea prin Resend a eșuat.");
  }
}

/** Daily check: sends every due notification once. Without a sender address, only logs "sărit". */
export const runDaily = internalAction({
  args: {},
  handler: async (ctx): Promise<null> => {
    // Dev deployments (SITE_URL on localhost) must not send daily cron emails to real owners.
    if (process.env.SITE_URL?.startsWith("http://localhost")) return null;
    const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Bucharest" });
    const { planned, from, kennelName, replyTo } = await ctx.runQuery(internal.notifications.collect.due, { today });
    if (planned.length === 0) return null;
    if (!from) {
      await ctx.runMutation(internal.notifications.collect.record, {
        event: "toate",
        status: "sarit",
        reason: `${planned.length} notificări de trimis, dar adresa de trimitere nu este setată.`,
        test: false,
      });
      return null;
    }
    for (const item of planned) {
      const common = { event: item.event, rule: item.rule, to: item.to, subject: item.subject, test: false };
      try {
        await sendEmail({
          from: `${kennelName} <${from}>`,
          to: item.to,
          replyTo: replyTo ?? undefined,
          subject: item.subject,
          text: item.body,
          html: bodyHtml(item.body),
        });
        for (const key of item.keys) {
          await ctx.runMutation(internal.notifications.collect.record, { ...common, key, status: "trimis" });
        }
      } catch (error) {
        await ctx.runMutation(internal.notifications.collect.record, {
          ...common,
          key: item.key,
          status: "esuat",
          reason: errorText(error),
        });
      }
    }
    return null;
  },
});

/** Sends the rules of an action-based event (new message, contract...). Each recipient gets it once per `source`. */
export const fire = internalAction({
  args: {
    event: v.string(),
    source: v.string(),
    data: v.record(v.string(), v.string()),
    ownerEmail: v.optional(v.string()),
    replyTo: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<null> => {
    const info = await ctx.runQuery(internal.notifications.collect.forEvent, { event: args.event, key: args.source });
    if (info.messages.length === 0) return null;
    if (!info.from) {
      await ctx.runMutation(internal.notifications.collect.record, {
        event: args.event,
        status: "sarit",
        reason: "Adresa de trimitere nu este setată.",
        test: false,
      });
      return null;
    }
    const values = { ...args.data, nume_canisa: info.kennelName };
    for (const m of info.messages) {
      const targets = [
        ...(m.recipient !== "proprietar" && info.breeder ? [info.breeder] : []),
        ...(m.recipient !== "crescator" && args.ownerEmail ? [args.ownerEmail] : []),
      ];
      for (const to of new Set(targets)) {
        const key = `${args.event}|${args.source}|${m.rule ?? "standard"}|${to}`;
        if (await ctx.runQuery(internal.notifications.collect.alreadySent, { key })) continue;
        const subject = renderTemplate(m.subject, values);
        const body = renderTemplate(m.body, values);
        const common = { key, event: args.event, rule: m.rule ?? undefined, to, subject, test: false };
        try {
          await sendEmail({
            from: `${info.kennelName} <${info.from}>`,
            to,
            replyTo: (to === info.breeder ? args.replyTo : undefined) ?? info.breeder ?? undefined,
            subject,
            text: body,
            html: bodyHtml(body),
          });
          await ctx.runMutation(internal.notifications.collect.record, { ...common, status: "trimis" });
        } catch (error) {
          await ctx.runMutation(internal.notifications.collect.record, { ...common, status: "esuat", reason: errorText(error) });
        }
      }
    }
    return null;
  },
});

/** Sends one rule's template, filled with sample data, to the signed-in breeder. */
export const sendTest = action({
  args: { rule: v.id("notificationRules") },
  handler: async (ctx, args): Promise<null> => {
    const data = await ctx.runQuery(api.notifications.collect.testData, { rule: args.rule });
    if (!data.from) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Setează mai întâi adresa de trimitere în Setări." });
    }
    if (!data.to) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Contul tău nu are o adresă de email." });
    }
    const values = { ...SAMPLE_DATA, nume_canisa: data.kennelName };
    const subject = `[Test] ${renderTemplate(data.subject, values)}`;
    const body = renderTemplate(data.body, values);
    try {
      await sendEmail({
        from: `${data.kennelName} <${data.from}>`,
        to: data.to,
        subject,
        text: body,
        html: bodyHtml(body),
      });
    } catch (error) {
      await ctx.runMutation(internal.notifications.collect.record, {
        event: data.event, rule: args.rule, to: data.to, subject, status: "esuat", reason: errorText(error), test: true,
      });
      throw new ConvexError({ code: "EXTERNAL_SERVICE_ERROR", message: "Emailul de test nu a putut fi trimis. Verifică adresa de trimitere și cheia Resend." });
    }
    await ctx.runMutation(internal.notifications.collect.record, {
      event: data.event, rule: args.rule, to: data.to, subject, status: "trimis", test: true,
    });
    return null;
  },
});

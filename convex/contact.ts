import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalQuery, mutation } from "./_generated/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PER_HOUR = 3;

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

/** Public contact form: stores the message for the admin panel and notifies the breeder. */
export const send = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    message: v.string(),
    consent: v.boolean(),
    // Hidden honeypot field: real visitors leave it empty.
    website: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const name = args.name.trim();
    const email = args.email.trim().toLowerCase();
    const phone = args.phone?.trim() || undefined;
    const message = args.message.trim();

    if (args.website) return null; // silently drop bots
    if (!args.consent) bad("Trebuie să accepți prelucrarea datelor.");
    if (name.length < 2 || name.length > 120) bad("Numele nu este valid.");
    if (!EMAIL_RE.test(email) || email.length > 200)
      bad("Adresa de email nu este validă.");
    if (message.length < 10) bad("Mesajul este prea scurt.");
    if (message.length > 5000) bad("Mesajul este prea lung.");
    if (!phone || phone.length < 6 || phone.length > 40)
      bad("Telefonul nu este valid.");

    const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
    const recent = await ctx.db
      .query("contactMessages")
      .withIndex("by_email_and_sentAt", (q) =>
        q.eq("email", email).gte("sentAt", hourAgo),
      )
      .take(MAX_PER_HOUR);
    if (recent.length >= MAX_PER_HOUR) {
      throw new ConvexError({
        code: "CONFLICT",
        message: "Ai trimis deja câteva mesaje. Încearcă din nou mai târziu.",
      });
    }

    const id = await ctx.db.insert("contactMessages", {
      name,
      email,
      phone,
      message,
      read: false,
      sentAt: new Date().toISOString(),
    });
    await ctx.scheduler.runAfter(0, internal.emails.notifyContact, {
      messageId: id,
    });
    return id;
  },
});

/** Message plus where to send the notification (kennel email, else the breeder's). */
export const notificationData = internalQuery({
  args: { messageId: v.id("contactMessages") },
  handler: async (ctx, { messageId }) => {
    const message = await ctx.db.get("contactMessages", messageId);
    if (!message) return null;
    const kennel = await ctx.db.query("kennel").first();
    const breeder = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "breeder"))
      .first();
    return {
      message,
      kennelName: kennel?.name ?? "Canisa",
      from: kennel?.emailFrom ?? null,
      to: kennel?.email || breeder?.email || null,
    };
  },
});

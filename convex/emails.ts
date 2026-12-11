import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

// Action emails go through the notification rules (Notificări page), so the
// breeder controls the wording and recipients. These wrappers only gather the merge fields.

/** A new contact message reaches the breeder; replies go straight to the visitor. */
export const notifyContact = internalAction({
  args: { messageId: v.id("contactMessages") },
  handler: async (ctx, { messageId }): Promise<null> => {
    const data = await ctx.runQuery(internal.contact.notificationData, { messageId });
    if (!data) return null;
    const { message } = data;
    await ctx.runAction(internal.notifications.send.fire, {
      event: "mesaj_nou",
      source: messageId,
      replyTo: message.email,
      data: {
        nume_proprietar: message.name,
        email: message.email,
        mesaj: [message.phone ? `Telefon: ${message.phone}` : null, message.message].filter((l) => l !== null).join("\n"),
      },
    });
    return null;
  },
});

/** Sends the buyer the secret signing link. */
export const notifyContract = internalAction({
  args: { contractId: v.id("contracts"), appOrigin: v.string() },
  handler: async (ctx, { contractId, appOrigin }): Promise<null> => {
    const data = await ctx.runQuery(internal.contracts.emailData, { contractId });
    if (!data?.recipientEmail) return null;
    await ctx.runAction(internal.notifications.send.fire, {
      event: "contract_de_semnat",
      source: contractId,
      ownerEmail: data.recipientEmail,
      data: {
        nume_proprietar: data.recipientName ?? "",
        email: data.recipientEmail,
        link: `${appOrigin}/contract/${data.token}`,
      },
    });
    return null;
  },
});

/** Tells the breeder a buyer has signed. */
export const notifyContractSigned = internalAction({
  args: { contractId: v.id("contracts") },
  handler: async (ctx, { contractId }): Promise<null> => {
    const data = await ctx.runQuery(internal.contracts.emailData, { contractId });
    if (!data) return null;
    await ctx.runAction(internal.notifications.send.fire, {
      event: "contract_semnat",
      source: contractId,
      ownerEmail: data.recipientEmail ?? undefined,
      data: {
        nume_proprietar: data.buyerName ?? data.recipientName ?? "Un cumpărător",
        email: data.recipientEmail ?? "",
      },
    });
    return null;
  },
});

/** A new reservation request. */
export const notifyReservation = internalAction({
  args: { waitlistId: v.id("waitlist") },
  handler: async (ctx, { waitlistId }): Promise<null> => {
    const data = await ctx.runQuery(internal.waitlist.notificationData, { waitlistId });
    if (!data) return null;
    await ctx.runAction(internal.notifications.send.fire, {
      event: "rezervare_noua",
      source: waitlistId,
      ownerEmail: data.email,
      data: { nume_proprietar: data.name, email: data.email },
    });
    return null;
  },
});

/** Notifies an owner when a puppy is assigned to them so they can sign in and check the portal. */
export const notifyPuppyAssigned = internalAction({
  args: {
    puppyId: v.id("dogs"),
    puppyName: v.string(),
    ownerEmail: v.string(),
    ownerName: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<null> => {
    const baseUrl = (process.env.SITE_URL || "http://localhost:3002").replace(/\/$/, "");
    await ctx.runAction(internal.notifications.send.fire, {
      event: "pui_atribuit",
      source: `${args.puppyId}:${args.ownerEmail.toLowerCase()}`,
      ownerEmail: args.ownerEmail,
      data: {
        nume_proprietar: args.ownerName?.trim() || "Proprietar",
        nume_pui: args.puppyName,
        link: `${baseUrl}/portal`,
      },
    });
    return null;
  },
});

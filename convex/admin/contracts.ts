import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { requireFeature } from "../lib/features";
import { notFound, optionalText, requireAmount } from "../lib/validate";
import { assertSignature, verifyContract } from "../lib/contracts";
import { SEX_WORD, fillTemplate, formatDayRo, leiAmount } from "../shared/contract";
import { contractStatusV } from "../shared/validators";

function conflict(message: string): never {
  throw new ConvexError({ code: "CONFLICT", message });
}

async function getSettings(ctx: QueryCtx) {
  return await ctx.db.query("contractSettings").first();
}

function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeOrigin(raw: string): string {
  try {
    const url = new URL(raw);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol === "https:" || (local && url.protocol === "http:")) return url.origin;
  } catch {
    // fall through
  }
  throw new ConvexError({ code: "BAD_REQUEST", message: "Adresa site-ului nu este validă." });
}

// ---------------------------------------------------------------- template and signature

export const settings = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "contracts");
    const s = await getSettings(ctx);
    return { templateBody: s?.templateBody ?? "", breederSignature: s?.breederSignature ?? null };
  },
});

async function upsertSettings(ctx: MutationCtx, patch: Partial<Doc<"contractSettings">>) {
  const s = await getSettings(ctx);
  if (s) await ctx.db.patch("contractSettings", s._id, patch);
  else await ctx.db.insert("contractSettings", { templateBody: "", ...patch });
}

export const saveTemplate = mutation({
  args: { templateBody: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "contracts");
    const body = args.templateBody.trim();
    if (body.length < 50) throw new ConvexError({ code: "BAD_REQUEST", message: "Șablonul este prea scurt." });
    if (body.length > 60_000) throw new ConvexError({ code: "BAD_REQUEST", message: "Șablonul este prea lung." });
    await upsertSettings(ctx, { templateBody: body });
    return null;
  },
});

export const saveBreederSignature = mutation({
  args: { signature: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "contracts");
    if (args.signature !== null) assertSignature(args.signature);
    await upsertSettings(ctx, { breederSignature: args.signature ?? undefined });
    return null;
  },
});

// ---------------------------------------------------------------- contracts

async function contractRow(ctx: QueryCtx, c: Doc<"contracts">) {
  const litter = c.litter ? await ctx.db.get("litters", c.litter) : null;
  return {
    _id: c._id,
    token: c.token,
    status: c.status,
    recipientName: c.recipientName ?? c.buyerName ?? "Fără nume",
    recipientEmail: c.recipientEmail ?? null,
    buyerName: c.buyerName ?? null,
    litterName: litter?.name ?? null,
    price: c.price ?? null,
    deposit: c.deposit ?? null,
    puppySex: c.puppySex ?? null,
    microchip: c.microchip ?? null,
    sentAt: c.sentAt,
    signedAt: c.signedAt ?? null,
    contentHash: c.contentHash ?? null,
    integrity: await verifyContract(c),
  };
}

export type ContractRow = Awaited<ReturnType<typeof contractRow>>;

export const list = query({
  args: { status: v.optional(contractStatusV) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "contracts");
    const { status } = args;
    const rows = status
      ? await ctx.db.query("contracts").withIndex("by_status", (q) => q.eq("status", status)).order("desc").take(200)
      : await ctx.db.query("contracts").order("desc").take(200);
    const out = await Promise.all(rows.map((c) => contractRow(ctx, c)));
    return out.sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  },
});

/** Active reservations without a live contract, with the defaults the send form needs. */
export const candidates = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "contracts");
    const statuses = ["in_asteptare", "confirmat", "alocat"] as const;
    const groups = await Promise.all(
      statuses.map((s) => ctx.db.query("waitlist").withIndex("by_status", (q) => q.eq("status", s)).take(200)),
    );
    const entries = groups.flat();
    const rows = await Promise.all(
      entries.map(async (e) => {
        const [existing, litter, user, finance] = await Promise.all([
          ctx.db.query("contracts").withIndex("by_waitlist", (q) => q.eq("waitlist", e._id)).take(10),
          e.litter ? ctx.db.get("litters", e.litter) : null,
          e.user ? ctx.db.get("users", e.user) : null,
          ctx.db.query("buyerFinance").withIndex("by_waitlist", (q) => q.eq("waitlist", e._id)).first(),
        ]);
        if (existing.some((c) => c.status !== "anulat")) return null;
        return {
          _id: e._id,
          name: e.guestName ?? user?.name ?? "Fără nume",
          email: e.guestEmail ?? user?.email ?? null,
          litterName: litter?.name ?? null,
          hasLitter: litter !== null,
          puppySex: e.puppySex ?? null,
          price: finance?.price ?? litter?.price ?? null,
          requestedAt: e.requestedAt,
        };
      }),
    );
    return rows
      .filter((r) => r !== null)
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  },
});

async function parentName(ctx: QueryCtx, id: Id<"dogs"> | undefined, fallback: string | undefined) {
  if (id) {
    const dog = await ctx.db.get("dogs", id);
    if (dog) return dog.callName && dog.callName !== dog.name ? `${dog.callName} (${dog.name})` : dog.name;
  }
  return fallback?.trim() || undefined;
}

export const send = mutation({
  args: {
    waitlist: v.id("waitlist"),
    price: v.number(),
    deposit: v.number(),
    // Origin of the admin page, used to build the signing link in the email.
    appOrigin: v.string(),
    emailBuyer: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "contracts");
    const entry = await ctx.db.get("waitlist", args.waitlist);
    if (!entry) notFound("Rezervarea");
    if (entry.status === "arhivat" || entry.status === "anulat") conflict("Rezervarea nu este activă.");
    const existing = await ctx.db
      .query("contracts")
      .withIndex("by_waitlist", (q) => q.eq("waitlist", entry._id))
      .take(10);
    if (existing.some((c) => c.status !== "anulat")) conflict("Rezervarea are deja un contract activ.");

    const price = requireAmount(args.price, "Prețul");
    const deposit = requireAmount(args.deposit, "Avansul");
    if (price === 0) throw new ConvexError({ code: "BAD_REQUEST", message: "Prețul este obligatoriu." });
    if (deposit > price) throw new ConvexError({ code: "BAD_REQUEST", message: "Avansul nu poate depăși prețul." });

    const settings = await getSettings(ctx);
    if (!settings?.templateBody.trim()) conflict("Completează mai întâi șablonul contractului.");
    if (!settings.breederSignature) conflict("Desenează mai întâi semnătura ta în tabul „Șablon”.");

    const [litter, user] = await Promise.all([
      entry.litter ? ctx.db.get("litters", entry.litter) : null,
      entry.user ? ctx.db.get("users", entry.user) : null,
    ]);
    if (!litter) conflict("Alege mai întâi fătarea pentru această rezervare.");
    const [sireName, damName] = await Promise.all([
      parentName(ctx, litter.sire, litter.sireName),
      parentName(ctx, litter.dam, litter.damName),
    ]);
    const birthDate = litter.birthDate ?? litter.expectedDate;
    const recipientEmail = (entry.guestEmail ?? user?.email)?.trim().toLowerCase();

    const body = fillTemplate(settings.templateBody, {
      data_nastere: birthDate ? formatDayRo(birthDate) : undefined,
      tata: sireName,
      mama: damName,
      pret: leiAmount(price),
      avans: leiAmount(deposit),
      rest: leiAmount(price - deposit),
      sex: entry.puppySex ? SEX_WORD[entry.puppySex] : undefined,
    });

    const token = randomToken();
    const id = await ctx.db.insert("contracts", {
      token,
      status: "trimis",
      litter: litter._id,
      waitlist: entry._id,
      user: entry.user,
      recipientName: entry.guestName ?? user?.name,
      recipientEmail,
      birthDate,
      sireName,
      damName,
      price,
      deposit,
      body,
      puppySex: entry.puppySex,
      breederSignature: settings.breederSignature,
      sentAt: new Date().toISOString(),
    });
    if (args.emailBuyer && recipientEmail) {
      await ctx.scheduler.runAfter(0, internal.emails.notifyContract, {
        contractId: id,
        appOrigin: safeOrigin(args.appOrigin),
      });
    }
    return { id, token };
  },
});

export const cancel = mutation({
  args: { id: v.id("contracts") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "contracts");
    const c = await ctx.db.get("contracts", args.id);
    if (!c) notFound("Contractul");
    if (c.status === "semnat") conflict("Un contract semnat nu mai poate fi anulat.");
    await ctx.db.patch("contracts", c._id, { status: "anulat" });
    return null;
  },
});

/** Microchip is filled at handover; it sits outside the signed content, so the hash stays valid. */
export const setMicrochip = mutation({
  args: { id: v.id("contracts"), microchip: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    await requireFeature(ctx, "contracts");
    const c = await ctx.db.get("contracts", args.id);
    if (!c) notFound("Contractul");
    if (c.status !== "semnat") conflict("Microcipul se adaugă după semnare.");
    const microchip = optionalText(args.microchip, 40);
    if (microchip && !/^[0-9A-Za-z]{6,20}$/.test(microchip)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Seria microcipului are 6-20 cifre sau litere." });
    }
    await ctx.db.patch("contracts", c._id, {
      microchip,
      microchipAddedAt: microchip ? new Date().toISOString() : undefined,
    });
    return null;
  },
});

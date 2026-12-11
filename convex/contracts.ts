import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalQuery, mutation, query, type QueryCtx } from "./_generated/server";
import { getViewer } from "./lib/auth";
import { assertSignature, contractView } from "./lib/contracts";
import { hasFeature, requireFeature } from "./lib/features";
import { SEX_WORD, contractHashPayload, fillTemplate, isValidCnp, sha256Hex } from "./shared/contract";
import { sexV } from "./shared/validators";

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

const TOKEN_RE = /^[a-f0-9]{32,64}$/;

async function byTokenDoc(ctx: QueryCtx, token: string) {
  if (!TOKEN_RE.test(token)) return null;
  return await ctx.db.query("contracts").withIndex("by_token", (q) => q.eq("token", token)).unique();
}

async function kennelName(ctx: QueryCtx) {
  return (await ctx.db.query("kennel").first())?.name ?? "Canisa";
}

/** Contract behind a secret link. The token itself is the access key. */
export const byToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!(await hasFeature(ctx, "contracts"))) return null;
    const c = await byTokenDoc(ctx, args.token);
    if (!c) return null;
    return await contractView(c, await kennelName(ctx));
  },
});

/** Buyer signs from the secret link. After this the contract is locked. */
export const sign = mutation({
  args: {
    token: v.string(),
    buyerName: v.string(),
    buyerAddress: v.string(),
    buyerCnp: v.string(),
    puppySex: v.optional(sexV),
    signature: v.string(),
    consent: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireFeature(ctx, "contracts");
    const c = await byTokenDoc(ctx, args.token);
    if (!c) throw new ConvexError({ code: "NOT_FOUND", message: "Contractul nu există." });
    if (c.status === "semnat") throw new ConvexError({ code: "CONFLICT", message: "Contractul este deja semnat." });
    if (c.status === "anulat") throw new ConvexError({ code: "CONFLICT", message: "Contractul a fost anulat." });

    if (!args.consent) bad("Trebuie să confirmi că ai citit și accepți contractul.");
    const buyerName = args.buyerName.trim().replace(/\s+/g, " ");
    const buyerAddress = args.buyerAddress.trim().replace(/\s+/g, " ");
    const buyerCnp = args.buyerCnp.trim();
    if (buyerName.length < 3 || buyerName.length > 120) bad("Numele complet nu este valid.");
    if (buyerAddress.length < 5 || buyerAddress.length > 300) bad("Adresa nu este validă.");
    if (!isValidCnp(buyerCnp)) bad("CNP-ul nu este valid.");
    const puppySex = c.puppySex ?? args.puppySex;
    if (!puppySex) bad("Alege sexul puiului.");
    assertSignature(args.signature);
    if (!c.breederSignature) throw new ConvexError({ code: "CONFLICT", message: "Contractul nu are semnătura crescătorului." });

    const signedAt = new Date().toISOString();
    const signedBody = fillTemplate(c.body, {
      nume: buyerName,
      adresa: buyerAddress,
      cnp: buyerCnp,
      sex: SEX_WORD[puppySex],
    });
    const contentHash = await sha256Hex(
      contractHashPayload({
        token: c.token,
        signedBody,
        buyerName,
        buyerAddress,
        buyerCnp,
        puppySex,
        buyerSignature: args.signature,
        breederSignature: c.breederSignature,
        signedAt,
      }),
    );

    // A signed-in buyer gets the contract in their portal right away.
    const viewer = await getViewer(ctx);
    await ctx.db.patch("contracts", c._id, {
      status: "semnat",
      signedBody,
      buyerName,
      buyerAddress,
      buyerCnp,
      puppySex,
      buyerSignature: args.signature,
      signedAt,
      contentHash,
      hashVersion: 1,
      user: c.user ?? (viewer?.role === "owner" ? viewer._id : undefined),
    });
    await ctx.scheduler.runAfter(0, internal.emails.notifyContractSigned, { contractId: c._id });
    return { contentHash, signedAt };
  },
});

/** Contracts that belong to the signed-in owner: linked to the account or sent to their email. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const [byUser, byEmail] = await Promise.all([
      ctx.db.query("contracts").withIndex("by_user", (q) => q.eq("user", user._id)).take(50),
      user.email
        ? ctx.db.query("contracts").withIndex("by_recipientEmail", (q) => q.eq("recipientEmail", user.email)).take(50)
        : [],
    ]);
    const seen = new Set<string>();
    const all = [...byUser, ...byEmail].filter((c) => {
      if (seen.has(c._id) || c.status === "anulat") return false;
      seen.add(c._id);
      return true;
    });
    const name = await kennelName(ctx);
    const rows = await Promise.all(all.map((c) => contractView(c, name)));
    return rows.sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  },
});

/** Data for contract emails: recipient, link token and the kennel sender. */
export const emailData = internalQuery({
  args: { contractId: v.id("contracts") },
  handler: async (ctx, args) => {
    const c = await ctx.db.get("contracts", args.contractId);
    if (!c) return null;
    const kennel = await ctx.db.query("kennel").first();
    const breeder = await ctx.db.query("users").withIndex("by_role", (q) => q.eq("role", "breeder")).first();
    return {
      token: c.token,
      recipientName: c.recipientName ?? c.buyerName ?? null,
      recipientEmail: c.recipientEmail ?? null,
      buyerName: c.buyerName ?? null,
      kennelName: kennel?.name ?? "Canisa",
      from: kennel?.emailFrom ?? null,
      breederEmail: kennel?.email || breeder?.email || null,
    };
  },
});

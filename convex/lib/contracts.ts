import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { contractHashPayload, sha256Hex } from "../shared/contract";

const SIGNATURE_PREFIX = "data:image/png;base64,";
const MAX_SIGNATURE_CHARS = 300_000;

/** Signatures are PNG data URLs drawn on a canvas; reject anything else or oversized. */
export function assertSignature(signature: string): void {
  if (
    !signature.startsWith(SIGNATURE_PREFIX) ||
    signature.length < SIGNATURE_PREFIX.length + 200 ||
    signature.length > MAX_SIGNATURE_CHARS ||
    !/^[A-Za-z0-9+/=]+$/.test(signature.slice(SIGNATURE_PREFIX.length))
  ) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "Semnătura nu este validă. Desenează din nou." });
  }
}

export type Integrity = "valid" | "modificat" | "importat" | null;

/**
 * Recomputes the hash for contracts signed here. Imported contracts were hashed by
 * the old system with an unknown formula, so they are only labelled as imported.
 */
export async function verifyContract(c: Doc<"contracts">): Promise<Integrity> {
  if (c.status !== "semnat" || !c.contentHash) return null;
  if (c.hashVersion !== 1) return "importat";
  const hash = await sha256Hex(
    contractHashPayload({
      token: c.token,
      signedBody: c.signedBody ?? "",
      buyerName: c.buyerName ?? "",
      buyerAddress: c.buyerAddress ?? "",
      buyerCnp: c.buyerCnp ?? "",
      puppySex: c.puppySex ?? "",
      buyerSignature: c.buyerSignature ?? "",
      breederSignature: c.breederSignature ?? "",
      signedAt: c.signedAt ?? "",
    }),
  );
  return hash === c.contentHash ? "valid" : "modificat";
}

/** "1900422******" so a forwarded link does not expose the full personal code. */
export function maskCnp(cnp: string | undefined): string | null {
  if (!cnp) return null;
  return cnp.length > 7 ? `${cnp.slice(0, 7)}${"*".repeat(cnp.length - 7)}` : cnp;
}

/** What the signing page and the owner portal show for one contract. */
export async function contractView(c: Doc<"contracts">, kennelName: string) {
  const signed = c.status === "semnat";
  return {
    _id: c._id,
    token: c.token,
    status: c.status,
    kennelName,
    recipientName: c.recipientName ?? null,
    body: signed ? (c.signedBody ?? c.body) : c.body,
    puppySex: c.puppySex ?? null,
    price: c.price ?? null,
    deposit: c.deposit ?? null,
    birthDate: c.birthDate ?? null,
    sireName: c.sireName ?? null,
    damName: c.damName ?? null,
    buyerName: c.buyerName ?? null,
    buyerAddress: signed ? (c.buyerAddress ?? null) : null,
    buyerCnpMasked: signed ? maskCnp(c.buyerCnp) : null,
    buyerSignature: signed ? (c.buyerSignature ?? null) : null,
    breederSignature: c.breederSignature ?? null,
    signedAt: c.signedAt ?? null,
    contentHash: c.contentHash ?? null,
    integrity: await verifyContract(c),
    microchip: c.microchip ?? null,
    sentAt: c.sentAt,
  };
}

export type ContractView = Awaited<ReturnType<typeof contractView>>;

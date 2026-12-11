// Contract template helpers shared by the backend and the signing page.

export const TEMPLATE_VARS: { key: string; label: string }[] = [
  { key: "nume", label: "Numele cumpărătorului (completat la semnare)" },
  { key: "adresa", label: "Adresa cumpărătorului (completat la semnare)" },
  { key: "cnp", label: "CNP-ul cumpărătorului (completat la semnare)" },
  { key: "sex", label: "Sexul puiului (din rezervare sau ales la semnare)" },
  { key: "data_nastere", label: "Data nașterii fătării" },
  { key: "tata", label: "Numele tatălui" },
  { key: "mama", label: "Numele mamei" },
  { key: "pret", label: "Prețul total, în lei" },
  { key: "avans", label: "Avansul, în lei" },
  { key: "rest", label: "Restul de plată, în lei" },
];

/** How the puppy's sex reads inside the contract text. */
export const SEX_WORD: Record<"mascul" | "femela", string> = { mascul: "mascul", femela: "femelă" };

const VAR_RE = /\{\{\s*([a-z_]+)\s*\}\}/g;

/** Replaces known `{{var}}` placeholders; unknown or missing ones stay as written. */
export function fillTemplate(body: string, values: Record<string, string | undefined>): string {
  return body.replace(VAR_RE, (match, key: string) => {
    const value = values[key];
    return value !== undefined && value !== "" ? value : match;
  });
}

/** Placeholders still present in a body, in order of first appearance. */
export function remainingVars(body: string): string[] {
  const found = new Set<string>();
  for (const m of body.matchAll(VAR_RE)) found.add(m[1]);
  return [...found];
}

const MONTHS = [
  "ianuarie", "februarie", "martie", "aprilie", "mai", "iunie",
  "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie",
];

/** "29 octombrie 2026" from a YYYY-MM-DD calendar date (no timezone involved). */
export function formatDayRo(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d || m > 12) return day;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Bani to a lei amount without currency, e.g. 300000 -> "3.000". */
export function leiAmount(bani: number): string {
  const lei = Math.round(bani / 100);
  return String(lei).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const CNP_WEIGHTS = [2, 7, 9, 1, 4, 6, 3, 5, 8, 2, 7, 9];

/** Romanian personal numeric code: 13 digits with a valid control digit. */
export function isValidCnp(cnp: string): boolean {
  if (!/^\d{13}$/.test(cnp)) return false;
  const digits = cnp.split("").map(Number);
  const sum = CNP_WEIGHTS.reduce((acc, w, i) => acc + w * digits[i], 0);
  const control = sum % 11 === 10 ? 1 : sum % 11;
  return control === digits[12];
}

export type HashFields = {
  token: string;
  signedBody: string;
  buyerName: string;
  buyerAddress: string;
  buyerCnp: string;
  puppySex: string;
  buyerSignature: string;
  breederSignature: string;
  signedAt: string;
};

/** Canonical text the content hash covers (version 1). Field order is fixed. */
export function contractHashPayload(f: HashFields): string {
  return JSON.stringify([
    "v1",
    f.token,
    f.signedBody,
    f.buyerName,
    f.buyerAddress,
    f.buyerCnp,
    f.puppySex,
    f.buyerSignature,
    f.breederSignature,
    f.signedAt,
  ]);
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

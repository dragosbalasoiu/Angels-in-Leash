import { ConvexError } from "convex/values";

function bad(message: string): never {
  throw new ConvexError({ code: "BAD_REQUEST", message });
}

/** Trimmed non-empty text, or a Romanian validation error. */
export function requireText(value: string, label: string, max = 200): string {
  const trimmed = value.trim();
  if (!trimmed) bad(`${label} este obligatoriu.`);
  if (trimmed.length > max) bad(`${label} este prea lung.`);
  return trimmed;
}

/** Trimmed optional text; blank becomes undefined so the field is cleared. */
export function optionalText(
  value: string | undefined,
  max = 5000,
): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > max) bad("Textul este prea lung.");
  return trimmed;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function requireDay(value: string, label = "Data"): string {
  if (!DAY_RE.test(value) || Number.isNaN(Date.parse(value))) {
    bad(`${label} nu este validă.`);
  }
  return value;
}

export function optionalDay(value: string | undefined): string | undefined {
  return value ? requireDay(value) : undefined;
}

/** Non-negative integer amount (bani, grams). */
export function requireAmount(value: number, label: string, max = 1e9): number {
  if (!Number.isFinite(value) || value < 0 || value > max) {
    bad(`${label} nu este valid.`);
  }
  return Math.round(value);
}

export function optionalAmount(
  value: number | undefined,
  label: string,
): number | undefined {
  return value === undefined ? undefined : requireAmount(value, label);
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function requireHex(value: string): string {
  if (!HEX_RE.test(value)) bad("Culoarea trebuie să fie de forma #RRGGBB.");
  return value.toLowerCase();
}

export function notFound(what: string): never {
  throw new ConvexError({ code: "NOT_FOUND", message: `${what} nu există.` });
}

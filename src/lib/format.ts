import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { enGB, ro } from "date-fns/locale";
import type { Locale } from "@/lib/i18n/locale.ts";

const DATE_LOCALES = { ro, en: enGB } as const;

/** "25 august 2026" from a YYYY-MM-DD calendar date. */
export function formatDate(date: string | null | undefined, locale: Locale = "ro"): string {
  if (!date) return "";
  return format(parseISO(date), "d MMMM yyyy", { locale: DATE_LOCALES[locale] });
}

export function formatYear(date: string | null | undefined): string {
  return date ? date.slice(0, 4) : "";
}

/** Money is stored in bani; displayed in lei. */
export function formatLei(bani: number): string {
  return `${new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(bani / 100)} lei`;
}

export function formatGrams(g: number): string {
  return `${new Intl.NumberFormat("ro-RO").format(g)} g`;
}

/** Inbreeding coefficient (0..1) as "6,25%". */
export function formatCoi(coi: number): string {
  return `${(coi * 100).toLocaleString("ro-RO", { maximumFractionDigits: 2 })}%`;
}

/** Days between two calendar dates, e.g. "peste 12 zile" / "acum 3 zile". */
export function relativeDays(date: string, today: string = todayIso()): string {
  const days = differenceInCalendarDays(parseISO(date), parseISO(today));
  if (days === 0) return "astăzi";
  const n = Math.abs(days);
  const unit = n === 1 ? "zi" : "zile";
  return days > 0 ? `peste ${n} ${unit}` : `acum ${n} ${unit}`;
}

const AGE_UNITS = {
  ro: { unborn: "nenăscut", week: ["săptămână", "săptămâni"], month: ["lună", "luni"], year: ["an", "ani"] },
  en: { unborn: "not born yet", week: ["week", "weeks"], month: ["month", "months"], year: ["year", "years"] },
} as const;

/** Age label like "11 săptămâni" / "11 weeks" or "3 ani" / "3 years" for a birth date. */
export function ageLabel(birthDate: string, today: Date = new Date(), locale: Locale = "ro"): string {
  const u = AGE_UNITS[locale];
  const count = (n: number, [one, many]: readonly [string, string]) => `${n} ${n === 1 ? one : many}`;
  const days = differenceInCalendarDays(today, parseISO(birthDate));
  if (days < 0) return u.unborn;
  if (days < 7 * 16) return count(Math.floor(days / 7), u.week);
  const months = Math.floor(days / 30.44);
  if (months < 24) return count(months, u.month);
  return count(Math.floor(months / 12), u.year);
}

/** Today's calendar date in the user's timezone, as YYYY-MM-DD. */
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function errorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "data" in error &&
    typeof error.data === "object" &&
    error.data !== null &&
    "message" in error.data &&
    typeof error.data.message === "string"
  ) {
    return error.data.message;
  }
  return fallback;
}

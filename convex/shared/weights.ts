// Weight helpers shared by the backend and the UI.

const DAY_MS = 86_400_000;

/** Puppies under this age (days) are weighed by the breeder only. */
export const EARLY_WEIGHT_DAYS = 63;

/** Whole days between two YYYY-MM-DD dates (birth day = day 0). */
export function dayOfLife(birthDate: string, date: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${birthDate}T00:00:00Z`)) / DAY_MS);
}

/** YYYY-MM-DD for `birthDate + days`. */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Weighing done before 9 weeks of age, which only the breeder may change. */
export function isEarlyWeight(birthDate: string | null | undefined, date: string): boolean {
  if (!birthDate) return false;
  return dayOfLife(birthDate, date) < EARLY_WEIGHT_DAYS;
}

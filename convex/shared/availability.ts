import type { Doc } from "../_generated/dataModel";

type Puppy = Pick<Doc<"dogs">, "status" | "sex">;
type Reservation = Pick<Doc<"waitlist">, "status" | "puppy" | "sexPref">;

export type Availability = { mascul: number; femela: number };

/**
 * Puppies still free per sex: available puppies minus confirmed reservations
 * without an allocated puppy that chose that sex.
 */
export function litterAvailability(
  puppies: Puppy[],
  reservations: Reservation[],
): Availability {
  const free: Availability = { mascul: 0, femela: 0 };
  for (const p of puppies) {
    if (p.status === "disponibil") free[p.sex] += 1;
  }
  for (const r of reservations) {
    if (r.status !== "confirmat" || r.puppy) continue;
    if (r.sexPref === "mascul" || r.sexPref === "femela") {
      free[r.sexPref] = Math.max(0, free[r.sexPref] - 1);
    }
  }
  return free;
}

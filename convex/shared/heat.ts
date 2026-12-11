// Heat-cycle estimates shared by the backend, the admin and the owner portal.
import { addDays, dayOfLife } from "./weights";

export const GESTATION_DAYS = 63;
export const DEFAULT_HEAT_INTERVAL = 180;
/** Only the most recent intervals describe the female's current rhythm. */
const RECENT_INTERVALS = 4;

export type HeatInterval = { from: string; to: string; days: number };

export function heatIntervals(startDates: string[]): HeatInterval[] {
  const sorted = [...startDates].sort();
  const out: HeatInterval[] = [];
  for (let i = 1; i < sorted.length; i++) {
    out.push({ from: sorted[i - 1], to: sorted[i], days: dayOfLife(sorted[i - 1], sorted[i]) });
  }
  return out;
}

/** Mean of the last 4 intervals, rounded to whole days; null with fewer than 2 cycles. */
export function averageInterval(startDates: string[]): number | null {
  const recent = heatIntervals(startDates).slice(-RECENT_INTERVALS);
  if (recent.length === 0) return null;
  return Math.round(recent.reduce((sum, i) => sum + i.days, 0) / recent.length);
}

export type HeatSummary = {
  last: string | null;
  intervals: HeatInterval[];
  /** The female's own average, when she has at least 2 cycles. */
  ownAverage: number | null;
  /** Interval behind the estimates and where it came from. */
  interval: number;
  source: "own" | "dam" | "default";
  /** Next two estimated starts; empty without any cycle. */
  next: string[];
};

/**
 * Next heat = last start + average of the last 4 intervals. With fewer than
 * 2 cycles the dam's average is used, else 180 days; before the first cycle,
 * birthDate anchors the first-heat estimate.
 */
export function summarizeHeats(
  cycles: Array<{ startDate: string }>,
  damInterval?: number | null,
  birthDate?: string | null,
): HeatSummary {
  const starts = cycles.map((c) => c.startDate).sort();
  const last = starts.at(-1) ?? null;
  const ownAverage = averageInterval(starts);
  const source: HeatSummary["source"] = ownAverage !== null ? "own" : damInterval ? "dam" : "default";
  const interval = ownAverage ?? damInterval ?? DEFAULT_HEAT_INTERVAL;
  const anchor = last ?? birthDate ?? null;
  return {
    last,
    intervals: heatIntervals(starts),
    ownAverage,
    interval,
    source,
    next: anchor ? [addDays(anchor, interval), addDays(anchor, interval * 2)] : [],
  };
}

/** Due date: ovulation + 63 when known, else first mating + 63. */
export function estimatedWhelping(cycle: { ovulationDate?: string | null; matingDates: string[] }): string | null {
  const base = cycle.ovulationDate ?? [...cycle.matingDates].sort()[0];
  return base ? addDays(base, GESTATION_DAYS) : null;
}

/** Common reading of a progesterone value in ng/ml. */
export function progesteroneStage(value: number): string {
  if (value < 2) return "Bazal";
  if (value < 5) return "Vârf LH";
  if (value < 10) return "Ovulație";
  if (value < 25) return "Fertilă";
  return "Final de perioadă fertilă";
}

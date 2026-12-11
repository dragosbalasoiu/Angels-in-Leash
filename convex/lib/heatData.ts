import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { averageInterval } from "../shared/heat";
import { dayOfLife } from "../shared/weights";

export async function cyclesOf(ctx: QueryCtx, dog: Id<"dogs">) {
  return await ctx.db
    .query("heatCycles")
    .withIndex("by_dog_and_startDate", (q) => q.eq("dog", dog))
    .order("desc")
    .take(100);
}

/** The dam's own average interval, used before a female has 2 cycles of her own. */
export async function damInterval(ctx: QueryCtx, dog: Doc<"dogs">): Promise<number | null> {
  const damId = dog.dam ?? (dog.litter ? (await ctx.db.get("litters", dog.litter))?.dam : undefined);
  if (!damId) return null;
  const dam = await ctx.db.get("dogs", damId);
  if (!dam || dam.kind !== "reproducator") return null;
  const cycles = await cyclesOf(ctx, dam._id);
  return averageInterval(cycles.map((c) => c.startDate));
}

/** Litter born from this cycle: same dam, born 55–72 days after the first mating. */
export function litterForCycle(
  cycle: Doc<"heatCycles">,
  litters: Doc<"litters">[],
): Doc<"litters"> | null {
  const first = [...cycle.matingDates].sort()[0] ?? cycle.ovulationDate ?? null;
  return (
    litters.find((l) => {
      if (l.dam !== cycle.dog) return false;
      if (l.matingDate && cycle.matingDates.includes(l.matingDate)) return true;
      if (!first || !l.birthDate) return false;
      const days = dayOfLife(first, l.birthDate);
      return days >= 55 && days <= 72;
    }) ?? null
  );
}

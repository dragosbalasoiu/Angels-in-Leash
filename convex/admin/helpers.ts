import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

/** Fields every admin list needs to show a dog. */
export async function dogSummary(ctx: QueryCtx, dog: Doc<"dogs">) {
  const [collar, breed] = await Promise.all([
    dog.collar ? ctx.db.get("collarColors", dog.collar) : null,
    dog.breedId ? ctx.db.get("breeds", dog.breedId) : null,
  ]);
  return {
    _id: dog._id,
    name: dog.name,
    callName: dog.callName ?? null,
    sex: dog.sex,
    kind: dog.kind,
    status: dog.status,
    birthDate: dog.birthDate ?? null,
    isPublic: dog.isPublic,
    microchip: dog.microchip ?? null,
    photoUrl: dog.photo ? await ctx.storage.getUrl(dog.photo) : null,
    collar: collar ? { _id: collar._id, label: collar.label, hex: collar.hex } : null,
    breedId: dog.breedId ?? null,
    breedName: breed ? (breed.shortName ?? breed.name) : null,
    owner: dog.owner ?? null,
  };
}

export type DogSummary = Awaited<ReturnType<typeof dogSummary>>;

/** Linked parent's official name, else the free-text name for external parents. */
export async function parentLabel(
  ctx: QueryCtx,
  id: Id<"dogs"> | undefined,
  fallback: string | undefined,
): Promise<string | null> {
  if (id) {
    const parent = await ctx.db.get("dogs", id);
    if (parent) return parent.name;
  }
  return fallback?.trim() || null;
}

export async function litterPuppies(ctx: QueryCtx, litter: Id<"litters">) {
  return await ctx.db
    .query("dogs")
    .withIndex("by_litter", (q) => q.eq("litter", litter))
    .take(40);
}

/** Collar order first (as the breeder defined them), then name. */
export function sortPuppies<T extends { name: string; collar: { _id: string } | null }>(
  puppies: T[],
  collarOrder: string[],
): T[] {
  const rank = (p: T) => (p.collar ? collarOrder.indexOf(p.collar._id) : 999);
  return [...puppies].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "ro"));
}

import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import {
  MAX_GENERATIONS,
  mergeTrees,
  underParent,
  type PedigreeCell,
  type PedigreeConflict,
} from "../shared/pedigree";

type Ctx = QueryCtx;

export async function manualEntries(ctx: Ctx, target: { dog: Id<"dogs"> } | { subject: string }) {
  const rows =
    "dog" in target
      ? await ctx.db.query("pedigreeEntries").withIndex("by_dog", (q) => q.eq("dog", target.dog)).take(60)
      : await ctx.db.query("pedigreeEntries").withIndex("by_subject", (q) => q.eq("subject", target.subject)).take(60);
  return rows;
}

/** Tree of an external dog known only by name (entries stored under `subject`). */
export async function subjectTree(ctx: Ctx, subject: string, maxLen = MAX_GENERATIONS): Promise<PedigreeCell[]> {
  const name = subject.trim();
  if (!name || maxLen <= 0) return [];
  const rows = await manualEntries(ctx, { subject: name });
  return rows
    .filter((r) => r.pos.length <= maxLen)
    .map((r) => ({ pos: r.pos, name: r.name, source: "manual" as const, dogId: null }));
}

/** One parent and everything known above it, positioned under `side`. */
async function parentBranch(
  ctx: Ctx,
  side: "S" | "D",
  id: Id<"dogs"> | undefined,
  name: string | undefined,
  maxLen: number,
): Promise<Array<{ pos: string; name: string; dogId: string | null }>> {
  if (maxLen <= 0) return [];
  const parent = id ? await ctx.db.get("dogs", id) : null;
  if (parent) {
    const above = (await dogTree(ctx, parent, maxLen - 1)).cells;
    return [{ pos: side, name: parent.name, dogId: parent._id }, ...underParent(side, above)];
  }
  const external = name?.trim();
  if (!external) return [];
  const above = await subjectTree(ctx, external, maxLen - 1);
  return [{ pos: side, name: external, dogId: null }, ...underParent(side, above)];
}

/**
 * A dog's pedigree: manual entries plus everything derived from linked parents
 * (recursively), limited to 4 generations. Manual entries win.
 */
export async function dogTree(
  ctx: Ctx,
  dog: Doc<"dogs">,
  maxLen = MAX_GENERATIONS,
): Promise<{ cells: PedigreeCell[]; conflicts: PedigreeConflict[] }> {
  if (maxLen <= 0) return { cells: [], conflicts: [] };
  const [manual, sire, dam] = await Promise.all([
    manualEntries(ctx, { dog: dog._id }),
    parentBranch(ctx, "S", dog.sire, dog.sireName, maxLen),
    parentBranch(ctx, "D", dog.dam, dog.damName, maxLen),
  ]);
  return mergeTrees(
    manual.filter((m) => m.pos.length <= maxLen),
    [...sire, ...dam],
  );
}

/** Hypothetical litter of two parents (linked dogs or external names). */
export async function matingTree(
  ctx: Ctx,
  sire: { id?: Id<"dogs">; name?: string },
  dam: { id?: Id<"dogs">; name?: string },
): Promise<PedigreeCell[]> {
  const [s, d] = await Promise.all([
    parentBranch(ctx, "S", sire.id, sire.name, MAX_GENERATIONS),
    parentBranch(ctx, "D", dam.id, dam.name, MAX_GENERATIONS),
  ]);
  return [...s, ...d].map((c) => ({ ...c, source: "db" as const }));
}

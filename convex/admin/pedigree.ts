import { ConvexError, v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { dogTree, manualEntries, matingTree, subjectTree } from "../lib/pedigreeTree";
import { notFound, requireText } from "../lib/validate";
import { computeCoi, isValidPosition, mergeTrees } from "../shared/pedigree";

const targetV = v.union(
  v.object({ dog: v.id("dogs") }),
  v.object({ subject: v.string() }),
);

function cleanSubject(subject: string): string {
  return requireText(subject, "Numele câinelui extern", 120);
}

/** Merged 4-generation tree of a dog, with conflicts and COI. */
export const forDog = query({
  args: { dogId: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const dog = await ctx.db.get("dogs", args.dogId);
    if (!dog) return null;
    const { cells, conflicts } = await dogTree(ctx, dog);
    return { subjectName: dog.name, cells, conflicts, ...computeCoi(cells) };
  },
});

/** Manual tree of an external dog (stored by name). */
export const forSubject = query({
  args: { subject: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const name = args.subject.trim();
    if (!name) return null;
    const cells = await subjectTree(ctx, name);
    return { subjectName: name, cells, conflicts: [], ...computeCoi(cells) };
  },
});

/** COI of a planned mating between two parents, linked or external. */
export const plan = query({
  args: {
    sire: v.optional(v.id("dogs")),
    sireName: v.optional(v.string()),
    dam: v.optional(v.id("dogs")),
    damName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const hasSire = args.sire || args.sireName?.trim();
    const hasDam = args.dam || args.damName?.trim();
    if (!hasSire || !hasDam) return null;
    const cells = await matingTree(ctx, { id: args.sire, name: args.sireName }, { id: args.dam, name: args.damName });
    return { cells: mergeTrees([], cells).cells, ...computeCoi(cells) };
  },
});

/** External dogs with a typed pedigree, plus external parent names still without one. */
export const listSubjects = query({
  args: {},
  handler: async (ctx) => {
    await requireBreeder(ctx);
    const [entries, breeders, litters] = await Promise.all([
      ctx.db.query("pedigreeEntries").withIndex("by_subject", (q) => q.gt("subject", "")).take(2000),
      ctx.db.query("dogs").withIndex("by_kind_and_isPublic", (q) => q.eq("kind", "reproducator")).take(200),
      ctx.db.query("litters").withIndex("by_birthDate").take(200),
    ]);
    const counts = new Map<string, number>();
    for (const e of entries) if (e.subject) counts.set(e.subject, (counts.get(e.subject) ?? 0) + 1);
    const used = new Set<string>();
    for (const row of [...breeders, ...litters]) {
      for (const n of [row.sireName, row.damName]) if (n?.trim()) used.add(n.trim());
    }
    const names = new Set([...counts.keys(), ...used]);
    return [...names]
      .map((name) => ({ name, entries: counts.get(name) ?? 0 }))
      .sort((a, b) => a.name.localeCompare(b.name, "ro"));
  },
});

/** Sets one manual position; a blank name removes it. */
export const setEntry = mutation({
  args: { target: targetV, pos: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    if (!isValidPosition(args.pos)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Poziția trebuie să fie de forma S, D, SD… (maximum 4 litere)." });
    }
    const target: { dog: Id<"dogs"> } | { subject: string } =
      "dog" in args.target ? { dog: args.target.dog } : { subject: cleanSubject(args.target.subject) };
    if ("dog" in target && !(await ctx.db.get("dogs", target.dog))) notFound("Câinele");

    const existing = (await manualEntries(ctx, target)).filter((e) => e.pos === args.pos);
    const name = args.name.trim();
    if (name.length > 120) throw new ConvexError({ code: "BAD_REQUEST", message: "Numele este prea lung." });
    // Keep a single entry per position.
    for (const extra of existing.slice(name ? 1 : 0)) await ctx.db.delete("pedigreeEntries", extra._id);
    if (!name) return null;
    if (existing[0]) {
      await ctx.db.patch("pedigreeEntries", existing[0]._id, { name });
    } else {
      await ctx.db.insert("pedigreeEntries", { ...target, pos: args.pos, name });
    }
    return null;
  },
});

/** Removes every manual entry of a dog or external subject. */
export const clear = mutation({
  args: { target: targetV },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const target = "dog" in args.target ? { dog: args.target.dog } : { subject: args.target.subject.trim() };
    for (const e of await manualEntries(ctx, target)) await ctx.db.delete("pedigreeEntries", e._id);
    return null;
  },
});

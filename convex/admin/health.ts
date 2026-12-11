import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx } from "../_generated/server";
import { requireBreeder } from "../lib/auth";
import { notFound, optionalText, requireDay, requireText } from "../lib/validate";
import { healthTypeV } from "../shared/validators";
import { litterPuppies } from "./helpers";

export const listForDog = query({
  args: { dogId: v.id("dogs") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    return await ctx.db
      .query("healthEvents")
      .withIndex("by_dog_and_date", (q) => q.eq("dog", args.dogId))
      .order("desc")
      .take(300);
  },
});

const eventFields = {
  type: healthTypeV,
  title: v.string(),
  date: v.string(),
  done: v.boolean(),
  notes: v.optional(v.string()),
};

function cleanEvent(input: { type: typeof healthTypeV.type; title: string; date: string; done: boolean; notes?: string }) {
  return {
    type: input.type,
    title: requireText(input.title, "Titlul", 120),
    date: requireDay(input.date),
    done: input.done,
    notes: optionalText(input.notes, 2000),
  };
}

export const create = mutation({
  args: { dogId: v.id("dogs"), ...eventFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const { dogId, ...input } = args;
    if (!(await ctx.db.get("dogs", dogId))) notFound("Câinele");
    return await ctx.db.insert("healthEvents", { dog: dogId, ...cleanEvent(input), byOwner: false });
  },
});

export const update = mutation({
  args: { eventId: v.id("healthEvents"), ...eventFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const { eventId, ...input } = args;
    if (!(await ctx.db.get("healthEvents", eventId))) notFound("Evenimentul");
    await ctx.db.patch("healthEvents", eventId, cleanEvent(input));
    return null;
  },
});

export const setDone = mutation({
  args: { eventIds: v.array(v.id("healthEvents")), done: v.boolean() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    for (const id of args.eventIds) {
      if (await ctx.db.get("healthEvents", id)) await ctx.db.patch("healthEvents", id, { done: args.done });
    }
    return null;
  },
});

export const remove = mutation({
  args: { eventIds: v.array(v.id("healthEvents")) },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    for (const id of args.eventIds) {
      if (await ctx.db.get("healthEvents", id)) await ctx.db.delete("healthEvents", id);
    }
    return null;
  },
});

// ---------------------------------------------------------------- litter calendar

/** One row per group treatment (same date, type and title) across the litter's puppies. */
export const litterCalendar = query({
  args: { litterId: v.id("litters") },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const puppies = await litterPuppies(ctx, args.litterId);
    const events = (
      await Promise.all(
        puppies.map((p) =>
          ctx.db.query("healthEvents").withIndex("by_dog_and_date", (q) => q.eq("dog", p._id)).take(200),
        ),
      )
    ).flat();

    const nameById = new Map(puppies.map((p) => [p._id, p.callName ?? p.name]));

    type Group = {
      key: string;
      date: string;
      type: (typeof events)[number]["type"];
      title: string;
      notes: string | null;
      eventIds: Id<"healthEvents">[];
      puppyIds: Id<"dogs">[];
      puppyNames: string[];
      doneCount: number;
    };
    const groups = new Map<string, Group>();
    for (const e of events) {
      const key = `${e.date}|${e.type}|${e.title.trim().toLowerCase()}`;
      const group = groups.get(key) ?? {
        key,
        date: e.date,
        type: e.type,
        title: e.title,
        notes: e.notes ?? null,
        eventIds: [],
        puppyIds: [],
        puppyNames: [],
        doneCount: 0,
      };
      group.eventIds.push(e._id);
      group.puppyIds.push(e.dog);
      group.puppyNames.push(nameById.get(e.dog) ?? "Pui");
      if (e.done) group.doneCount += 1;
      groups.set(key, group);
    }
    return {
      puppyCount: puppies.length,
      groups: [...groups.values()].sort((a, b) => a.date.localeCompare(b.date)),
    };
  },
});

/** All kennel health events (breeding dogs + puppies + litters) in a date window for the dashboard calendar. */
export const monthCalendar = query({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const from = requireDay(args.from);
    const to = requireDay(args.to);
    const events = await ctx.db
      .query("healthEvents")
      .withIndex("by_date", (q) => q.gte("date", from).lte("date", to))
      .take(400);

    const dogIds = [...new Set(events.map((e) => e.dog))];
    const dogs = await Promise.all(dogIds.map((id) => ctx.db.get("dogs", id)));
    const dogMap = new Map(
      dogs.filter((d): d is NonNullable<typeof d> => d !== null && d.kind !== "extern").map((d) => [d._id, d]),
    );

    const litterIds = [...new Set(dogs.flatMap((d) => (d?.litter ? [d.litter] : [])))];
    const [litters, litterPupCounts] = await Promise.all([
      Promise.all(litterIds.map((id) => ctx.db.get("litters", id))),
      Promise.all(litterIds.map(async (id) => [id, (await litterPuppies(ctx, id)).length] as const)),
    ]);
    const litterMap = new Map(litters.filter((l): l is NonNullable<typeof l> => l !== null).map((l) => [l._id, l]));
    const pupCountMap = new Map(litterPupCounts);

    type Bucket = {
      key: string;
      date: string;
      type: (typeof events)[number]["type"];
      title: string;
      notes: string | null;
      eventIds: Id<"healthEvents">[];
      dogIds: Id<"dogs">[];
      doneCount: number;
    };
    const buckets = new Map<string, Bucket>();
    for (const e of events) {
      const dog = dogMap.get(e.dog);
      if (!dog) continue;
      const litterKey = dog.litter ? String(dog.litter) : String(e.dog);
      const key = `${e.date}|${e.type}|${e.title.trim().toLowerCase()}|${litterKey}`;
      const bucket = buckets.get(key) ?? {
        key,
        date: e.date,
        type: e.type,
        title: e.title,
        notes: e.notes ?? null,
        eventIds: [],
        dogIds: [],
        doneCount: 0,
      };
      bucket.eventIds.push(e._id);
      bucket.dogIds.push(e.dog);
      if (e.done) bucket.doneCount += 1;
      buckets.set(key, bucket);
    }

    return [...buckets.values()]
      .map((b) => {
        const firstDog = dogMap.get(b.dogIds[0]);
        const litterId = firstDog?.litter ?? null;
        const litter = litterId ? litterMap.get(litterId) : null;
        const totalInLitter = litterId ? (pupCountMap.get(litterId) ?? 0) : 0;
        const wholeLitter = !!litter && b.dogIds.length > 1 && b.dogIds.length >= totalInLitter;
        const dogNames = b.dogIds.map((id) => {
          const d = dogMap.get(id);
          return d ? (d.callName ?? d.name) : "Câine șters";
        });
        return {
          key: b.key,
          date: b.date,
          type: b.type,
          title: b.title,
          notes: b.notes,
          eventIds: b.eventIds,
          doneCount: b.doneCount,
          totalCount: b.eventIds.length,
          dogId: b.dogIds[0],
          litterId: wholeLitter ? litterId : null,
          targetLabel: wholeLitter ? `Cuib ${litter.name}` : dogNames.join(", "),
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  },
});

async function puppiesFor(ctx: MutationCtx, litterId: Id<"litters">, only?: Id<"dogs">[]) {
  const puppies = await litterPuppies(ctx, litterId);
  return only && only.length > 0 ? puppies.filter((p) => only.includes(p._id)) : puppies;
}

/** Adds the same treatment to every chosen puppy (all puppies by default). */
export const createForLitter = mutation({
  args: { litterId: v.id("litters"), puppyIds: v.optional(v.array(v.id("dogs"))), ...eventFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const { litterId, puppyIds, ...input } = args;
    const event = cleanEvent(input);
    const puppies = await puppiesFor(ctx, litterId, puppyIds);
    for (const pup of puppies) {
      await ctx.db.insert("healthEvents", { dog: pup._id, ...event, byOwner: false });
    }
    return puppies.length;
  },
});

/** Edits a whole group at once (date, title, notes, type). */
export const updateGroup = mutation({
  args: { eventIds: v.array(v.id("healthEvents")), ...eventFields },
  handler: async (ctx, args) => {
    await requireBreeder(ctx);
    const { eventIds, done: _done, ...input } = args;
    const event = cleanEvent({ ...input, done: false });
    for (const id of eventIds) {
      if (await ctx.db.get("healthEvents", id)) {
        await ctx.db.patch("healthEvents", id, {
          type: event.type,
          title: event.title,
          date: event.date,
          notes: event.notes,
        });
      }
    }
    return null;
  },
});

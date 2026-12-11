import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { getViewer, requireUser } from "./auth";
import { hasFeature, requireFeature } from "./features";

/** Reservations of an owner: linked to the account, or made as a guest with the same email. */
export async function ownerReservations(ctx: QueryCtx, user: Doc<"users">) {
  const email = user.email;
  const [linked, guest] = await Promise.all([
    ctx.db.query("waitlist").withIndex("by_user", (q) => q.eq("user", user._id)).take(50),
    email
      ? ctx.db.query("waitlist").withIndex("by_guestEmail_and_requestedAt", (q) => q.eq("guestEmail", email)).take(50)
      : [],
  ]);
  const unique = new Map([...linked, ...guest].map((w) => [w._id, w]));
  return [...unique.values()].filter((w) => w.status !== "anulat");
}

/** True when the reservation was made from this account or with its email. */
export function ownsReservation(user: Doc<"users">, entry: Doc<"waitlist">): boolean {
  return entry.user === user._id || (!!user.email && entry.guestEmail === user.email);
}

/** The viewer's dog, or null when signed out, missing, or owned by someone else. */
export async function viewerDog(ctx: QueryCtx, rawId: string) {
  if (!(await hasFeature(ctx, "ownerPortal"))) return null;
  const viewer = await getViewer(ctx);
  if (!viewer) return null;
  const id = ctx.db.normalizeId("dogs", rawId);
  const dog = id ? await ctx.db.get("dogs", id) : null;
  if (!dog || dog.owner !== viewer._id) return null;
  return { viewer, dog };
}

/** Same as `viewerDog`, but throws for mutations. */
export async function requireOwnDog(ctx: QueryCtx, dogId: Id<"dogs">) {
  await requireFeature(ctx, "ownerPortal");
  const user = await requireUser(ctx);
  const dog = await ctx.db.get("dogs", dogId);
  if (!dog || dog.owner !== user._id) {
    throw new ConvexError({ code: "FORBIDDEN", message: "Acest câine nu este în contul tău." });
  }
  return { user, dog };
}

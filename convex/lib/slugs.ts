import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { slugify } from "../shared/slug";

/** Generates a unique URL slug for a dog record. */
export async function uniqueDogSlug(
  ctx: MutationCtx,
  wanted: string,
  self?: Id<"dogs">,
): Promise<string> {
  const base = slugify(wanted) || "caine";
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = await ctx.db
      .query("dogs")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!taken || taken._id === self) return slug;
  }
  throw new ConvexError({ code: "CONFLICT", message: "Adresa câinelui este deja folosită." });
}

/** Generates a unique URL slug for a litter record. */
export async function uniqueLitterSlug(
  ctx: MutationCtx,
  wanted: string,
  self?: Id<"litters">,
): Promise<string> {
  const base = slugify(wanted) || "cuib";
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = await ctx.db
      .query("litters")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!taken || taken._id === self) return slug;
  }
  throw new ConvexError({ code: "CONFLICT", message: "Adresa fătării este deja folosită." });
}

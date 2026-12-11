import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import { getViewer, isSuperadmin, isSuperadminEmail } from "./lib/auth";

// Imported accounts carry this prefix until their owner signs in with the same email.
const IMPORT_PREFIX = "import|";

async function resolveOrCreateVerifiedEmailUser(
  ctx: MutationCtx,
  params: { email?: string; name?: string; image?: string },
): Promise<Id<"users">> {
  const email = params.email?.trim().toLowerCase();
  if (email) {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    if (existing) {
      const patch: { name?: string; image?: string } = {};
      if (!existing.name && params.name?.trim()) patch.name = params.name.trim();
      if (!existing.image && params.image) patch.image = params.image;
      if (Object.keys(patch).length > 0) await ctx.db.patch("users", existing._id, patch);
      return existing._id;
    }
  }
  const existingBreeder = await ctx.db
    .query("users")
    .withIndex("by_role", (q) => q.eq("role", "breeder"))
    .first();
  const initialRole = isSuperadminEmail(email) || existingBreeder ? "owner" : "breeder";
  return await ctx.db.insert("users", {
    email,
    name: params.name?.trim() || undefined,
    image: params.image,
    emailVerificationTime: Date.now(),
    role: initialRole,
  });
}

/** Called by @convex-dev/auth when creating or linking a Google user. */
export const createUserGoogle = internalMutation({
  args: {
    method: v.object({
      name: v.literal("google"),
      profile: vGoogleProfile,
    }),
  },
  returns: v.id("users"),
  handler: async (ctx, { method }): Promise<Id<"users">> => {
    const { profile } = method;
    return await resolveOrCreateVerifiedEmailUser(ctx, {
      email: profile.emailVerified ? profile.email : undefined,
      name: profile.name,
      image: profile.picture,
    });
  },
});

/** Called by @convex-dev/auth when creating a user via 6-digit email OTP. */
export const createUserEmailOtp = internalMutation({
  args: {
    method: v.object({
      name: v.literal("emailOtp"),
      profile: v.object({
        email: v.string(),
        name: v.optional(v.string()),
      }),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx, { method }): Promise<Id<"users">> => {
    return await resolveOrCreateVerifiedEmailUser(ctx, method.profile);
  },
});

export const updateCurrentUser = mutation({
  args: {
    name: v.optional(v.string()),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "User not logged in",
      });
    }

    const viewer = await getViewer(ctx);
    if (viewer) {
      const patch: {
        name?: string;
        email?: string;
        role?: "breeder" | "owner";
      } = {};

      if (args.name?.trim() && !viewer.name) {
        patch.name = args.name.trim();
      }
      const nextEmail = args.email?.trim().toLowerCase();
      if (nextEmail && !viewer.email) {
        patch.email = nextEmail;
      }
      if (!viewer.role) {
        const existingBreeder = await ctx.db
          .query("users")
          .withIndex("by_role", (q) => q.eq("role", "breeder"))
          .first();
        patch.role = isSuperadminEmail(viewer.email) || existingBreeder ? "owner" : "breeder";
      }

      if (Object.keys(patch).length > 0) {
        await ctx.db.patch("users", viewer._id, patch);
      }
      return viewer._id;
    }

    const email = (args.email ?? identity.email)?.trim().toLowerCase();
    const emailVerified = identity.emailVerified !== false;
    if (email && emailVerified) {
      const candidates = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", email))
        .take(10);
      const imported = candidates.find((row) =>
        row.tokenIdentifier?.startsWith(IMPORT_PREFIX),
      );
      if (imported) {
        await ctx.db.patch("users", imported._id, {
          tokenIdentifier: identity.tokenIdentifier,
          name: imported.name ?? args.name?.trim() ?? identity.name,
        });
        return imported._id;
      }
    }

    const existingBreeder = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "breeder"))
      .first();

    return await ctx.db.insert("users", {
      name: args.name?.trim() ?? identity.name,
      email,
      tokenIdentifier: identity.tokenIdentifier,
      role: isSuperadminEmail(email) || existingBreeder ? "owner" : "breeder",
    });
  },
});

/**
 * The signed-in user's row, or `null` when signed out.
 */
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }
    const user = await getViewer(ctx);
    if (user === null) {
      throw new ConvexError({
        code: "USER_NOT_FOUND",
        message:
          "The signed-in user has no account record yet. Sign out and sign in again.",
      });
    }
    return user;
  },
});

/** Minimal profile for layouts and route gates; null when signed out or unsynced. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    return {
      _id: user._id,
      name: user.name ?? null,
      email: user.email ?? null,
      role: user.role ?? "owner",
      isSuperadmin: isSuperadmin(user),
    };
  },
});

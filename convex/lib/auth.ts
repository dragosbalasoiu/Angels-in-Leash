import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type Ctx = QueryCtx | MutationCtx;

/** The signed-in user's row, or null when signed out or not yet synced. */
export async function getViewer(ctx: Ctx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;

  // Check tokenIdentifier first (supports convex-test identities and legacy/OIDC rows).
  const byToken = await ctx.db
    .query("users")
    .withIndex("by_token", (q) =>
      q.eq("tokenIdentifier", identity.tokenIdentifier),
    )
    .unique();
  if (byToken) return byToken;

  // Resolve real @convex-dev/auth v2 sessions via the mounted `auth` component.
  try {
    const userId = await getAuthUserId(ctx);
    if (userId) {
      return await ctx.db.get("users", userId);
    }
  } catch {
    // Component may be absent in minimal unit-test harnesses.
  }

  return null;
}

export async function requireUser(ctx: Ctx): Promise<Doc<"users">> {
  const user = await getViewer(ctx);
  if (!user) {
    throw new ConvexError({
      code: "UNAUTHENTICATED",
      message: "Trebuie să fii autentificat.",
    });
  }
  return user;
}

export function parseSuperadminEmails(): string[] {
  return (process.env.SUPERADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isSuperadminEmail(email: string | null | undefined): boolean {
  const clean = email?.trim().toLowerCase();
  if (!clean) return false;
  return parseSuperadminEmails().includes(clean);
}

export function isSuperadmin(user: Doc<"users"> | null): boolean {
  return Boolean(user && isSuperadminEmail(user.email));
}

export async function requireSuperadmin(ctx: Ctx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (!isSuperadmin(user)) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Doar superadminul platformei are acces.",
    });
  }
  return user;
}

export async function requireBreeder(ctx: Ctx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "breeder" && !isSuperadmin(user)) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Doar crescătorul are acces.",
    });
  }
  return user;
}

export function isBreeder(user: Doc<"users"> | null): boolean {
  return user?.role === "breeder" || isSuperadmin(user);
}

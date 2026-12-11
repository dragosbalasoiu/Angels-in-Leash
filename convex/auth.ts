import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { v, type GenericValidator } from "convex/values";
import type { FunctionReference, RegisteredMutation } from "convex/server";
import { mutation, type MutationCtx } from "./_generated/server";
import { components, internal } from "./_generated/api";

const OTP_MAX_ATTEMPTS = 5;

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

const allowedRedirectOrigins = [
  "http://localhost:5173",
  "http://localhost:3002",
  "http://localhost:3000",
  ...(process.env.SITE_URL ? [process.env.SITE_URL] : []),
];

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(auth, {
  component: components.authGoogle,
  allowedRedirectOrigins,
}).attachUserCallbacks({
  createUser: internal.users.createUserGoogle,
});

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

type TokenBundle = {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: number;
  userId: string;
};

type AuthMethodHelpers = {
  completeSignUp: (args: {
    profile: Record<string, unknown>;
    authenticatedBy: unknown;
  }) => Promise<TokenBundle>;
  completeSignIn: (args: {
    userId: string;
    profile: Record<string, unknown>;
    authenticatedBy: unknown;
  }) => Promise<TokenBundle>;
};

type BoundAuthCore = {
  bindMethod: (opts: {
    name: string;
    createUser: FunctionReference<"mutation", "internal">;
  }) => {
    authMutation: <
      Args extends Record<string, GenericValidator>,
      Ret extends GenericValidator,
    >(fn: {
      args: Args;
      returns: Ret;
      handler: (
        ctx: MutationCtx & { convexAuth: AuthMethodHelpers },
        args: { email: string; code: string; name?: string },
      ) => Promise<unknown>;
    }) => RegisteredMutation<
      "public",
      { email: string; code: string; name?: string },
      Promise<
        | {
            status: "complete";
            tokens: {
              accessToken: string;
              refreshToken: string;
              refreshTokenExpiresAt: number;
              userId: string;
            };
          }
        | { status: "error"; error: string }
      >
    >;
  };
};

const { authMutation: emailOtpMutation } = (auth as unknown as BoundAuthCore).bindMethod({
  name: "emailOtp",
  createUser: internal.users.createUserEmailOtp,
});

// Keep mutation import used cleanly if needed by Convex analyzer
void mutation;

const verifyOtpResultV = v.union(
  v.object({
    status: v.literal("complete"),
    tokens: v.object({
      accessToken: v.string(),
      refreshToken: v.string(),
      refreshTokenExpiresAt: v.number(),
      userId: v.string(),
    }),
  }),
  v.object({
    status: v.literal("error"),
    error: v.string(),
  }),
);

/** Verifies a 6-digit email OTP code and mints a @convex-dev/auth session. */
export const verifyEmailCode = emailOtpMutation({
  args: {
    email: v.string(),
    code: v.string(),
    name: v.optional(v.string()),
  },
  returns: verifyOtpResultV,
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const cleanCode = args.code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return { status: "error" as const, error: "INVALID_CODE" };
    }

    const records = await ctx.db
      .query("loginCodes")
      .withIndex("by_email", (q) => q.eq("email", email))
      .take(20);
    const active = records
      .filter((r) => !r.usedAt)
      .sort((a, b) => b.createdAt - a.createdAt)[0];

    if (!active) return { status: "error" as const, error: "NO_ACTIVE_CODE" };
    if (active.expiresAt <= Date.now()) return { status: "error" as const, error: "EXPIRED_CODE" };
    if (active.attempts >= OTP_MAX_ATTEMPTS) return { status: "error" as const, error: "TOO_MANY_ATTEMPTS" };

    const candidateHash = await sha256Hex(`${email}:${cleanCode}`);
    if (candidateHash !== active.codeHash) {
      await ctx.db.patch("loginCodes", active._id, { attempts: active.attempts + 1 });
      return { status: "error" as const, error: "INCORRECT_CODE" };
    }

    await ctx.db.patch("loginCodes", active._id, { usedAt: Date.now() });

    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    const profile = { email, name: args.name?.trim() || undefined };
    const tokens = existingUser
      ? await ctx.convexAuth.completeSignIn({
          userId: existingUser._id,
          profile,
          authenticatedBy: components.auth,
        })
      : await ctx.convexAuth.completeSignUp({
          profile,
          authenticatedBy: components.auth,
        });

    return { status: "complete" as const, tokens };
  },
});

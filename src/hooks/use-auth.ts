import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useQuery } from "convex/react";
import { useCallback, useMemo } from "react";
import { api } from "@/convex/_generated/api.js";
import type { AuthUser } from "@/components/providers/auth.tsx";

const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

function useOptionalSignOut() {
  if (IS_DEMO_MODE) {
    return async () => {};
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useAuthActions().signOut;
}

export function useAuth() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const convexSignOut = useOptionalSignOut();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");

  const user: AuthUser | null = useMemo(() => {
    if (!isAuthenticated) return null;
    const fullName = me?.name ?? null;
    const parts = fullName ? fullName.trim().split(/\s+/) : [];
    const firstName = parts[0] ?? null;
    const lastName = parts.length > 1 ? parts.slice(1).join(" ") : null;
    return {
      id: me?._id ?? "",
      email: me?.email ?? null,
      name: fullName,
      firstName,
      lastName,
      role: me?.role ?? "owner",
    };
  }, [isAuthenticated, me]);

  const signOut = useCallback(
    async (options?: { returnTo?: string }) => {
      await convexSignOut();
      if (options?.returnTo && typeof window !== "undefined") {
        window.location.href = options.returnTo;
      }
    },
    [convexSignOut],
  );

  return {
    user,
    loading: isLoading || (isAuthenticated && me === undefined),
    signOut,
  };
}

/** The authenticated user (or `null` when signed out), from {@link useAuth}. */
export function useUser() {
  return useAuth().user;
}

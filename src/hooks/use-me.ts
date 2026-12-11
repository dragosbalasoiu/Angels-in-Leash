import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";

/** The signed-in user's profile and role, once Convex auth is ready. */
export function useMe() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  return {
    me: me ?? null,
    loading: isLoading || (isAuthenticated && me === undefined),
  };
}

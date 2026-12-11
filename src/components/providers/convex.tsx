import type { ConvexReactClient } from "convex/react";
import AuthProvider, { type AuthSessionState } from "./auth.tsx";

export default function ConvexAppProvider({
  initialAuth,
  children,
}: {
  client: ConvexReactClient;
  initialAuth?: AuthSessionState;
  children: React.ReactNode;
}) {
  return <AuthProvider initialAuth={initialAuth}>{children}</AuthProvider>;
}

import type { ReactNode } from "react";

export interface AuthUser {
  id: string;
  email: string | null;
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  role: "breeder" | "owner";
}

export type AuthSessionState = {
  user: AuthUser | null;
};

export default function AuthProvider({
  children,
}: {
  initialAuth?: AuthSessionState;
  children: ReactNode;
}) {
  return <>{children}</>;
}

import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Lock, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useAuth } from "@/hooks/use-auth.ts";
import { useMe } from "@/hooks/use-me.ts";
import type { Role } from "@/convex/shared/validators.ts";

function Gate({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: typeof Lock;
  title: string;
  body: string;
  action: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Icon className="size-6" aria-hidden />
        </div>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{body}</p>
        {action}
      </div>
    </div>
  );
}

/** Protects the portal (any signed-in user), admin (breeder/superadmin), and superadmin-only routes. */
export default function RequireRole({
  role,
  superadminOnly,
  children,
}: {
  role?: Role;
  superadminOnly?: boolean;
  children: ReactNode;
}) {
  const { user } = useAuth();
  const { me, loading } = useMe();

  if (!user) {
    return (
      <Gate
        icon={LogIn}
        title="Intră în cont"
        body="Această zonă este disponibilă după autentificare."
        action={
          <Button render={<a href="/auth/sign-in" />} nativeButton={false}>
            Intră în cont
          </Button>
        }
      />
    );
  }
  if (!superadminOnly && (!role || role === "owner")) return children;
  if (loading) {
    return (
      <div className="flex min-h-screen">
        <Skeleton className="hidden h-screen w-60 rounded-none md:block" />
        <div className="flex-1 space-y-4 p-10">
          <Skeleton className="mx-auto h-9 w-64" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }
  if (superadminOnly && !me?.isSuperadmin) {
    return (
      <Gate
        icon={Lock}
        title="Acces restricționat"
        body="Această pagină este disponibilă doar superadminului platformei."
        action={
          <Button render={<Link to="/admin" />} nativeButton={false}>
            Înapoi la dashboard
          </Button>
        }
      />
    );
  }
  if (role === "breeder" && me?.role !== "breeder" && !me?.isSuperadmin) {
    return (
      <Gate
        icon={Lock}
        title="Acces restricționat"
        body="Panoul de administrare este disponibil doar crescătorului."
        action={
          <Button render={<Link to="/portal" />} nativeButton={false}>
            Mergi la contul meu
          </Button>
        }
      />
    );
  }
  if (role && role !== "breeder" && me?.role !== role) {
    return (
      <Gate
        icon={Lock}
        title="Acces restricționat"
        body="Nu ai acces la această secțiune."
        action={
          <Button render={<Link to="/portal" />} nativeButton={false}>
            Mergi la contul meu
          </Button>
        }
      />
    );
  }
  return children;
}

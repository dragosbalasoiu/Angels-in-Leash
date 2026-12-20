import { Navigate, Outlet, createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { ShieldAlert } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import AppShell from "@/components/layout/app-shell.tsx";
import RequireRole from "@/components/layout/require-role.tsx";
import PagePlaceholder from "@/components/page-placeholder.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { filterNavByFeatures, site } from "@/lib/site.ts";

export const Route = createFileRoute("/portal")({
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: PortalLayout,
});

function PortalLayout() {
  const kennel = useKennel();
  const me = useQuery(api.users.me);
  const items = filterNavByFeatures(site.portalNav, kennel.features);
  if (me && (me.role === "breeder" || me.isSuperadmin)) {
    return <Navigate to="/admin" replace />;
  }
  return (
    <RequireRole>
      <AppShell label="Portal proprietar" items={items} rootPath="/portal">
        {kennel.features.ownerPortal ? (
          <Outlet />
        ) : (
          <div className="mx-auto max-w-xl py-12">
            <PagePlaceholder
              icon={ShieldAlert}
              title="Portalul proprietarilor nu este activ"
              description="Această funcționalitate este disponibilă în pachetul Pro."
              action={
                <Button render={<Link to="/" />} nativeButton={false}>
                  Înapoi la site
                </Button>
              }
            />
          </div>
        )}
      </AppShell>
    </RequireRole>
  );
}

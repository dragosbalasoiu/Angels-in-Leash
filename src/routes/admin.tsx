import { useEffect } from "react";
import { Outlet, createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/layout/app-shell.tsx";
import RequireRole from "@/components/layout/require-role.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useMe } from "@/hooks/use-me.ts";
import { filterNavByFeatures, site } from "@/lib/site.ts";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

function AdminLayout() {
  const kennel = useKennel();
  const { me } = useMe();
  const items = filterNavByFeatures(site.adminNav, kennel.features, Boolean(me?.isSuperadmin));

  useEffect(() => {
    document.documentElement.classList.add("admin-light");
    return () => {
      document.documentElement.classList.remove("admin-light");
    };
  }, []);

  return (
    <RequireRole role="breeder">
      <AppShell label="Administrare" items={items} rootPath="/admin">
        <Outlet />
      </AppShell>
    </RequireRole>
  );
}

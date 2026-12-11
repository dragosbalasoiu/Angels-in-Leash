import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { PLAN_CONFIG } from "@/convex/shared/features.ts";
import AdminHeader from "@/components/admin/admin-header.tsx";
import RequireRole from "@/components/layout/require-role.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import AdminsCard from "./-components/admins-card.tsx";
import PlanSettings from "./-components/plan-settings.tsx";

export const Route = createFileRoute("/admin/superadmin")({
  head: () => ({ meta: [{ title: "Superadmin" }] }),
  component: Page,
});

function SuperadminContent() {
  const settings = useQuery(api.admin.settings.get);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <AdminHeader
        title="Superadmin"
        description="Administrare pachet, limite și module active ale platformei."
      />
      {settings === undefined ? (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      ) : (
        <>
          <PlanSettings
            initialPlan={settings?.plan ?? "pro"}
            initialMaxBreeds={settings?.maxBreeds ?? PLAN_CONFIG.pro.maxBreeds}
            initialFeatures={settings?.features ?? PLAN_CONFIG.pro.features}
            disabled={settings === null}
          />
          <AdminsCard
            title="Administratori canisă (Breeder)"
            description="Pre-autorizează sau gestionează conturile cu rol de crescător pentru această instalare."
          />
        </>
      )}
    </div>
  );
}

function Page() {
  return (
    <RequireRole superadminOnly>
      <SuperadminContent />
    </RequireRole>
  );
}

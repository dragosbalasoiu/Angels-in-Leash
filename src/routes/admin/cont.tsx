import { createFileRoute } from "@tanstack/react-router";
import AccountPanel from "@/components/account/account-panel.tsx";
import AdminHeader from "@/components/admin/admin-header.tsx";

export const Route = createFileRoute("/admin/cont")({
  head: () => ({ meta: [{ title: "Cont" }] }),
  component: Page,
});

function Page() {
  return (
    <div className="mx-auto max-w-2xl">
      <AdminHeader title="Contul meu" description="Datele tale de contact și exportul datelor." />
      <AccountPanel />
    </div>
  );
}

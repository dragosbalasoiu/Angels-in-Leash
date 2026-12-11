import { createFileRoute } from "@tanstack/react-router";
import AccountPanel from "@/components/account/account-panel.tsx";
import PageTitle from "@/components/page-title.tsx";

export const Route = createFileRoute("/portal/cont")({
  head: () => ({ meta: [{ title: "Contul meu" }] }),
  component: Page,
});

function Page() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageTitle title="Contul meu" description="Datele de contact, exportul datelor și ștergerea contului." />
      <AccountPanel />
    </div>
  );
}

import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Ban, CheckCircle2, Printer } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import ContractDocument from "@/components/contract/contract-document.tsx";
import SignContract from "@/components/contract/sign-contract.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";

const contractQuery = (token: string) => convexQuery(api.contracts.byToken, { token });

export const Route = createFileRoute("/_public/contract/$token")({
  loader: async ({ context, params }) => {
    const contract = await context.queryClient.ensureQueryData(contractQuery(params.token));
    if (!contract) throw notFound();
    return null;
  },
  head: () => ({
    meta: [
      { title: "Contract de rezervare" },
      // Secret link: never index it, never leak it through the referrer.
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  pendingComponent: Pending,
  component: Page,
});

function Pending() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12">
      <Skeleton className="h-16 w-full rounded-2xl" />
      <Skeleton className="h-[60vh] w-full rounded-2xl" />
    </div>
  );
}

function Banner({ tone, icon: Icon, title, body }: { tone: "ok" | "alert"; icon: typeof Ban; title: string; body: string }) {
  return (
    <div
      className={
        tone === "ok"
          ? "flex gap-3 rounded-2xl border border-primary/30 bg-accent p-4 text-accent-foreground print:hidden"
          : "flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 print:hidden"
      }
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="space-y-0.5">
        <p className="font-semibold">{title}</p>
        <p className="text-sm opacity-90">{body}</p>
      </div>
    </div>
  );
}

function Page() {
  const { token } = Route.useParams();
  const { data: contract } = useSuspenseQuery(contractQuery(token));
  if (!contract) throw notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:py-14">
      {contract.status === "semnat" ? (
        <>
          <Banner
            tone="ok"
            icon={CheckCircle2}
            title="Contract semnat"
            body="Textul este blocat și nu mai poate fi modificat. Îl găsești oricând și în contul tău, la Contracte."
          />
          <div className="flex justify-end print:hidden">
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer aria-hidden />
              Tipărește sau salvează PDF
            </Button>
          </div>
          <ContractDocument contract={contract} />
        </>
      ) : contract.status === "anulat" ? (
        <Banner
          tone="alert"
          icon={Ban}
          title="Contract anulat"
          body="Acest link nu mai este valabil. Dacă e o greșeală, scrie-ne și îți trimitem un link nou."
        />
      ) : (
        <SignContract contract={contract} />
      )}
    </div>
  );
}

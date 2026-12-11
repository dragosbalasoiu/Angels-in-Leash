import { Link, createFileRoute } from "@tanstack/react-router";
import { Authenticated, AuthLoading, useMutation, useQuery } from "convex/react";
import { ClipboardList, ExternalLink, PenLine, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import ConfirmAction from "@/components/confirm-action.tsx";
import PageTitle from "@/components/page-title.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { errorMessage, formatDate, formatLei } from "@/lib/format.ts";
import { SEX_LABEL, SEX_PREF_LABEL, WAITLIST_STATUS_LABEL, WAITLIST_STATUS_TONE } from "@/lib/labels.ts";

export const Route = createFileRoute("/portal/rezervari")({
  head: () => ({ meta: [{ title: "Rezervările mele" }] }),
  component: Page,
});

function ListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 2 }).map((_, i) => (
        <Skeleton key={i} className="h-40 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function Money({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex gap-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{formatLei(value)}</dd>
    </div>
  );
}

function MyReservations() {
  const rows = useQuery(api.portal.account.reservations);
  const cancel = useMutation(api.portal.account.cancelReservation);

  if (rows === undefined) return <ListSkeleton />;
  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClipboardList />
          </EmptyMedia>
          <EmptyTitle>Nicio rezervare</EmptyTitle>
          <EmptyDescription>Cererile trimise cu emailul contului tău apar aici, cu starea lor.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link to="/lista-asteptare" />} nativeButton={false}>
            Trimite o cerere de rezervare
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((r) => {
        const litterDate = r.litter?.birthDate ?? r.litter?.expectedDate ?? null;
        return (
          <article key={r._id} className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold">{r.litter ? `Fătarea ${r.litter.name}` : "Listă de așteptare generală"}</h2>
              <StatusBadge tone={WAITLIST_STATUS_TONE[r.status]}>{WAITLIST_STATUS_LABEL[r.status]}</StatusBadge>
              {r.depositPaid ? <StatusBadge tone="ok">Avans plătit</StatusBadge> : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {[
                `Cerere din ${formatDate(r.requestedAt.slice(0, 10))}`,
                `Preferință: ${SEX_PREF_LABEL[r.sexPref]}`,
                litterDate ? `${r.litter?.birthDate ? "născută" : "estimată"} ${formatDate(litterDate)}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {r.puppy ? (
              <p className="rounded-xl bg-accent/60 px-3 py-2 text-sm text-accent-foreground">
                Puiul tău: <span className="font-medium">{dogDisplayName(r.puppy)}</span> · {SEX_LABEL[r.puppy.sex]}
              </p>
            ) : null}
            {r.finance.total !== null || r.finance.paid > 0 ? (
              <dl className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-sm">
                {r.finance.total !== null ? <Money label="Preț" value={r.finance.total} /> : null}
                <Money label="Plătit" value={r.finance.paid} />
                {r.finance.balance !== null ? <Money label="Rest" value={r.finance.balance} /> : null}
              </dl>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {r.contract ? (
                <Button
                  size="sm"
                  variant={r.contract.status === "trimis" ? "default" : "secondary"}
                  render={<Link to="/contract/$token" params={{ token: r.contract.token }} />}
                  nativeButton={false}
                >
                  {r.contract.status === "trimis" ? <PenLine aria-hidden /> : <ExternalLink aria-hidden />}
                  {r.contract.status === "trimis" ? "Semnează contractul" : "Vezi contractul"}
                </Button>
              ) : null}
              {r.canCancel ? (
                <ConfirmAction
                  trigger={
                    <Button size="sm" variant="ghost" className="text-destructive">
                      <X aria-hidden />
                      Anulează rezervarea
                    </Button>
                  }
                  title="Anulezi rezervarea?"
                  description="Cererea ta va fi retrasă de pe lista de așteptare. Poți trimite oricând una nouă."
                  confirmLabel="Anulează rezervarea"
                  onConfirm={async () => {
                    try {
                      await cancel({ id: r._id });
                      toast.success("Rezervarea a fost anulată.");
                    } catch (error) {
                      toast.error(errorMessage(error, "Anularea nu a reușit."));
                    }
                  }}
                />
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function Page() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageTitle title="Rezervările mele" description="Starea cererilor tale, puiul alocat și situația plăților." />
      <AuthLoading>
        <ListSkeleton />
      </AuthLoading>
      <Authenticated>
        <MyReservations />
      </Authenticated>
    </div>
  );
}

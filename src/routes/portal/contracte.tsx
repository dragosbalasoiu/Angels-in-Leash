import { Link, createFileRoute } from "@tanstack/react-router";
import { Authenticated, AuthLoading, useQuery } from "convex/react";
import { ExternalLink, FileSignature, PenLine } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import IntegrityBadge from "@/components/contract/integrity-badge.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { formatDate, formatLei } from "@/lib/format.ts";
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_TONE, SEX_LABEL } from "@/lib/labels.ts";

export const Route = createFileRoute("/portal/contracte")({
  head: () => ({ meta: [{ title: "Contracte" }] }),
  component: Page,
});

function ListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 2 }).map((_, i) => (
        <Skeleton key={i} className="h-36 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function MyContracts() {
  const contracts = useQuery(api.contracts.mine);
  if (contracts === undefined) return <ListSkeleton />;
  if (contracts.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileSignature />
          </EmptyMedia>
          <EmptyTitle>Niciun contract încă</EmptyTitle>
          <EmptyDescription>Când crescătorul îți trimite contractul, îl găsești aici.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <div className="space-y-3">
      {contracts.map((c) => (
        <article key={c._id} className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">
              Contract de rezervare{c.birthDate ? ` · fătarea din ${formatDate(c.birthDate)}` : ""}
            </h2>
            <StatusBadge tone={CONTRACT_STATUS_TONE[c.status]}>{CONTRACT_STATUS_LABEL[c.status]}</StatusBadge>
            <IntegrityBadge integrity={c.integrity} />
          </div>
          <p className="text-sm text-muted-foreground">
            {[c.sireName && c.damName ? `${c.sireName} × ${c.damName}` : null, c.puppySex ? SEX_LABEL[c.puppySex] : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-sm">
            {c.price !== null ? (
              <div className="flex gap-1.5">
                <dt className="text-muted-foreground">Preț</dt>
                <dd>{formatLei(c.price)}</dd>
              </div>
            ) : null}
            {c.deposit !== null ? (
              <div className="flex gap-1.5">
                <dt className="text-muted-foreground">Avans</dt>
                <dd>{formatLei(c.deposit)}</dd>
              </div>
            ) : null}
            {c.microchip ? (
              <div className="flex gap-1.5">
                <dt className="text-muted-foreground">Microcip</dt>
                <dd>{c.microchip}</dd>
              </div>
            ) : null}
          </dl>
          <Button
            size="sm"
            variant={c.status === "trimis" ? "default" : "secondary"}
            render={<Link to="/contract/$token" params={{ token: c.token }} />}
            nativeButton={false}
          >
            {c.status === "trimis" ? <PenLine aria-hidden /> : <ExternalLink aria-hidden />}
            {c.status === "trimis" ? "Citește și semnează" : "Vezi contractul"}
          </Button>
        </article>
      ))}
    </div>
  );
}

function Page() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Contractele mele</h1>
        <p className="text-sm text-muted-foreground">Contractele trimise pe emailul tău, semnate sau de semnat.</p>
      </div>
      <AuthLoading>
        <ListSkeleton />
      </AuthLoading>
      <Authenticated>
        <MyContracts />
      </Authenticated>
    </div>
  );
}

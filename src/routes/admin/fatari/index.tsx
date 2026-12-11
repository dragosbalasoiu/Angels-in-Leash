import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { Baby, LineChart, Plus } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import AdminHeader from "@/components/admin/admin-header.tsx";
import LitterForm from "@/components/admin/litter-form.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ageLabel, formatDate } from "@/lib/format.ts";
import { LITTER_STATUS_LABEL, LITTER_STATUS_TONE } from "@/lib/labels.ts";

export const Route = createFileRoute("/admin/fatari/")({
  head: () => ({ meta: [{ title: "Fătări" }] }),
  component: LittersPage,
});

function LittersPage() {
  const litters = useQuery(api.admin.litters.list);
  const navigate = Route.useNavigate();
  const [open, setOpen] = useState(false);

  const addButton = (
    <Button onClick={() => setOpen(true)}>
      <Plus aria-hidden />
      Fătare nouă
    </Button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Fătări"
        description="De la cea mai nouă la cea mai veche."
        actions={
          <>
            {addButton}
            <Button variant="secondary" render={<Link to="/admin/fatari/comparatie" />} nativeButton={false}>
              <LineChart aria-hidden />
              Compară greutățile
            </Button>
          </>
        }
      />

      {litters === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : litters.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Baby />
            </EmptyMedia>
            <EmptyTitle>Nicio fătare</EmptyTitle>
            <EmptyDescription>Creează o fătare planificată ca să poți primi rezervări.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{addButton}</EmptyContent>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {litters.map((l) => (
            <li key={l._id}>
              <Link
                to="/admin/fatari/$litterId"
                params={{ litterId: l._id }}
                className="flex cursor-pointer flex-col gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40 sm:flex-row sm:items-center"
              >
                {l.coverUrl ? (
                  <img src={l.coverUrl} alt="" className="h-28 w-full rounded-xl object-cover sm:h-20 sm:w-28" loading="lazy" />
                ) : null}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold">{l.name}</span>
                    <StatusBadge tone={LITTER_STATUS_TONE[l.status]}>{LITTER_STATUS_LABEL[l.status]}</StatusBadge>
                    {l.breedName ? <StatusBadge tone="info">{l.breedName}</StatusBadge> : null}
                    {l.isPublic ? <StatusBadge tone="info">Public</StatusBadge> : null}
                    {l.acceptingReservations ? <StatusBadge tone="ok">Rezervări deschise</StatusBadge> : null}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {[l.sireLabel, l.damLabel].filter(Boolean).join(" × ") || "Părinți nespecificați"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {l.birthDate
                      ? `Născuți pe ${formatDate(l.birthDate)} · ${ageLabel(l.birthDate)}`
                      : l.expectedDate
                        ? `Estimată pe ${formatDate(l.expectedDate)}`
                        : "Dată neplanificată"}
                  </p>
                </div>
                {l.puppyCount > 0 ? (
                  <div className="grid grid-cols-3 gap-3 text-center sm:w-56">
                    <Stat label="Pui" value={l.puppyCount} />
                    <Stat label="Masculi" value={l.males} />
                    <Stat label="Femele" value={l.females} />
                  </div>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Fătare nouă</DialogTitle>
          </DialogHeader>
          <LitterForm
            onDone={(id) => {
              setOpen(false);
              void navigate({ to: "/admin/fatari/$litterId", params: { litterId: id } });
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-muted/60 px-2 py-1.5">
      <p className="font-mono text-lg font-medium">{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Baby, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import AdminHeader, { BackLink } from "@/components/admin/admin-header.tsx";
import LitterForm from "@/components/admin/litter-form.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { ageLabel, errorMessage, formatCoi, formatDate, formatLei } from "@/lib/format.ts";
import { LITTER_STATUS_LABEL, LITTER_STATUS_TONE } from "@/lib/labels.ts";
import CollarsTab from "./-components/collars-tab.tsx";
import HealthTab from "./-components/health-tab.tsx";
import PhotosTab from "./-components/photos-tab.tsx";
import PuppiesTab from "./-components/puppies-tab.tsx";
import WeightsTab from "./-components/weights-tab.tsx";

export const Route = createFileRoute("/admin/fatari/$litterId")({
  validateSearch: z.object({
    tab: z.enum(["pui", "greutati", "sanatate", "zgarzi", "poze"]).optional().catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Fătare" }] }),
  component: LitterPage,
});

const TABS = [
  { value: "pui", label: "Pui" },
  { value: "greutati", label: "Cântăriri" },
  { value: "sanatate", label: "Sănătate" },
  { value: "zgarzi", label: "Zgărzi" },
  { value: "poze", label: "Poze" },
] as const;

function LitterPage() {
  const { litterId } = Route.useParams();
  const { tab = "pui" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const litter = useQuery(api.admin.litters.get, { litterId });
  const hasParents = litter && (litter.sire || litter.sireName) && (litter.dam || litter.damName);
  const coi = useQuery(
    api.admin.pedigree.plan,
    litter && hasParents
      ? {
          sire: litter.sire ?? undefined,
          sireName: litter.sireName ?? undefined,
          dam: litter.dam ?? undefined,
          damName: litter.damName ?? undefined,
        }
      : "skip",
  );
  const remove = useMutation(api.admin.litters.remove);
  const [editing, setEditing] = useState(false);

  if (litter === undefined) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="mx-auto h-9 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }
  if (litter === null) {
    return (
      <Empty className="mx-auto max-w-lg border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Baby />
          </EmptyMedia>
          <EmptyTitle>Fătarea nu există</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link to="/admin/fatari" />} nativeButton={false}>
            Înapoi la fătări
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  const facts: Array<[string, string | null]> = [
    ["Părinți", [litter.sireLabel, litter.damLabel].filter(Boolean).join(" × ") || null],
    ["Monta", litter.matingDate ? formatDate(litter.matingDate) : null],
    ["Estimată", litter.expectedDate ? formatDate(litter.expectedDate) : null],
    ["Născuți", litter.birthDate ? `${formatDate(litter.birthDate)} (${ageLabel(litter.birthDate)})` : null],
    ["Pui", litter.puppyCount ? `${litter.puppyCount} (${litter.males} masculi, ${litter.females} femele)` : null],
    ["Liberi", litter.puppyCount ? `${litter.availability.mascul} masculi, ${litter.availability.femela} femele` : null],
    ["Preț pe pui", litter.price ? formatLei(litter.price) : null],
    ["COI pui (4 gen.)", coi ? formatCoi(coi.coi) : null],
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader title={litter.name} back={<BackLink to="/admin/fatari" label="Fătări" />} />

      <section className="mb-8 space-y-4 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
          <StatusBadge tone={LITTER_STATUS_TONE[litter.status]}>{LITTER_STATUS_LABEL[litter.status]}</StatusBadge>
          <StatusBadge tone={litter.isPublic ? "info" : "neutral"}>{litter.isPublic ? "Public" : "Ascunsă pe site"}</StatusBadge>
          <StatusBadge tone={litter.acceptingReservations ? "ok" : "neutral"}>
            {litter.acceptingReservations ? "Rezervări deschise" : "Rezervări închise"}
          </StatusBadge>
        </div>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {facts
            .filter(([, v]) => v)
            .map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 border-b border-dashed pb-1.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
        </dl>
        {litter.description ? <p className="text-sm text-muted-foreground">{litter.description}</p> : null}
        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <Pencil aria-hidden />
            Editează
          </Button>
          <ConfirmAction
            trigger={
              <Button variant="ghost" size="sm" className="text-destructive">
                <Trash2 aria-hidden />
                Șterge
              </Button>
            }
            title={`Ștergi fătarea ${litter.name}?`}
            description="Se poate șterge doar o fătare fără pui, rezervări sau intrări financiare."
            onConfirm={async () => {
              try {
                await remove({ litterId: litter._id });
                toast.success("Fătarea a fost ștearsă.");
                void navigate({ to: "/admin/fatari" });
              } catch (error) {
                toast.error(errorMessage(error, "Ștergerea nu a reușit."));
              }
            }}
          />
        </div>
      </section>

      <Tabs
        value={tab}
        onValueChange={(value: string) => {
          const next = TABS.find((t) => t.value === value)?.value;
          void navigate({ search: { tab: next }, replace: true });
        }}
      >
        <TabsList className="mx-auto flex h-auto w-full max-w-full flex-wrap justify-center">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="flex-none cursor-pointer px-3">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="pui" className="pt-4">
          <PuppiesTab litter={litter} />
        </TabsContent>
        <TabsContent value="greutati" className="pt-4">
          <WeightsTab litter={litter} />
        </TabsContent>
        <TabsContent value="sanatate" className="pt-4">
          <HealthTab litter={litter} />
        </TabsContent>
        <TabsContent value="zgarzi" className="pt-4">
          <CollarsTab litter={litter} />
        </TabsContent>
        <TabsContent value="poze" className="pt-4">
          <PhotosTab litter={litter} />
        </TabsContent>
      </Tabs>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editează {litter.name}</DialogTitle>
          </DialogHeader>
          <LitterForm litterId={litter._id} initial={litter} onDone={() => setEditing(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

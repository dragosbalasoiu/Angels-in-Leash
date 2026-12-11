import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { CalendarHeart, ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import type { HeatSummary } from "@/convex/shared/heat.ts";
import { dayOfLife } from "@/convex/shared/weights.ts";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart.tsx";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { errorMessage, formatDate, relativeDays } from "@/lib/format.ts";
import CycleForm, { type CycleValues } from "./cycle-form.tsx";
import { MucusPanel, ProgesteronePanel } from "./cycle-panels.tsx";

type Cycle = NonNullable<FunctionReturnType<typeof api.admin.heat.listForDog>>["cycles"][number];

function useHeat(dogId: Id<"dogs">) {
  return useQuery(api.admin.heat.listForDog, { dogId });
}

const SOURCE_LABEL = (s: HeatSummary) => {
  if (s.source === "dam") return `media mamei, ${s.interval} zile`;
  if (s.source === "default") return "valoare implicită";
  const n = Math.min(4, s.intervals.length);
  return n === 1 ? "un singur interval" : `media ultimelor ${n} intervale`;
};

/** Status tiles: last heat, average interval, next estimate. */
export function HeatTiles({ summary }: { summary: HeatSummary }) {
  const tiles = [
    { label: "Ultimele călduri", value: summary.last ? formatDate(summary.last) : "—", hint: summary.last ? relativeDays(summary.last) : "" },
    { label: "Interval mediu", value: `${summary.interval} zile`, hint: SOURCE_LABEL(summary) },
    {
      label: !summary.last && summary.next[0] ? "Primele călduri estimate" : "Următoarele estimate",
      value: summary.next[0] ? formatDate(summary.next[0]) : "—",
      hint: summary.next[1] ? `apoi ${formatDate(summary.next[1])}` : "",
    },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t.label}</p>
          <p className="mt-1 text-lg font-semibold">{t.value}</p>
          {t.hint ? <p className="text-xs text-muted-foreground">{t.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}

const intervalConfig = { days: { label: "Zile", color: "var(--primary)" } } satisfies ChartConfig;

function IntervalChart({ summary }: { summary: HeatSummary }) {
  if (summary.intervals.length < 2) return null;
  const data = summary.intervals.map((i) => ({ label: formatDate(i.to).replace(/ \d{4}$/, ` '${i.to.slice(2, 4)}`), days: i.days }));
  return (
    <div className="rounded-2xl border bg-card p-4">
      <p className="mb-2 text-sm font-semibold">Intervale între călduri</p>
      <ChartContainer config={intervalConfig} className="aspect-auto h-44 w-full">
        <BarChart data={data} margin={{ left: 0, right: 8, top: 6 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={8} />
          <YAxis tickLine={false} axisLine={false} width={40} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ReferenceLine y={summary.interval} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
          <Bar dataKey="days" fill="var(--color-days)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </div>
  );
}

function toFormValues(c: Cycle): CycleValues {
  return {
    startDate: c.startDate,
    endDate: c.endDate,
    mated: c.mated,
    matingDates: c.matingDates,
    ovulationDate: c.ovulationDate,
    sire: c.sire,
    sireName: c.sireName,
    notes: c.notes,
  };
}

function CycleCard({ cycle, onEdit }: { cycle: Cycle; onEdit: () => void }) {
  const remove = useMutation(api.admin.heat.removeCycle);
  const [open, setOpen] = useState(false);
  const length = cycle.endDate ? dayOfLife(cycle.startDate, cycle.endDate) + 1 : null;
  const extras = cycle.tests.length + cycle.mucus.length;

  return (
    <li className="rounded-2xl border bg-card">
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex flex-wrap items-start gap-3 p-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{formatDate(cycle.startDate)}</span>
              {cycle.mated ? <StatusBadge tone="info">Montată</StatusBadge> : <StatusBadge tone="neutral">Nemontată</StatusBadge>}
              {cycle.litter ? (
                <Link
                  to="/admin/fatari/$litterId"
                  params={{ litterId: cycle.litter._id }}
                  className="cursor-pointer text-xs text-primary underline underline-offset-2"
                >
                  Fătarea {cycle.litter.name}
                </Link>
              ) : null}
            </div>
            <dl className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted-foreground">
              {cycle.endDate ? (
                <div>
                  Sfârșit {formatDate(cycle.endDate)}
                  {length ? ` · ${length} zile` : ""}
                </div>
              ) : null}
              {cycle.ovulationDate ? <div>Ovulație {formatDate(cycle.ovulationDate)}</div> : null}
              {cycle.matingDates.length ? <div>Monte: {cycle.matingDates.map((d) => formatDate(d)).join(", ")}</div> : null}
              {cycle.sireLabel ? <div>Mascul: {cycle.sireLabel}</div> : null}
              {cycle.dueDate && !cycle.litter ? <div className="text-foreground">Fătare estimată {formatDate(cycle.dueDate)}</div> : null}
            </dl>
            {cycle.notes ? <p className="text-sm">{cycle.notes}</p> : null}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" aria-label="Editează ciclul" onClick={onEdit}>
              <Pencil />
            </Button>
            <ConfirmAction
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label="Șterge ciclul">
                  <Trash2 />
                </Button>
              }
              title="Ștergi ciclul?"
              description="Se șterg și testele de progesteron și valorile acestui ciclu."
              onConfirm={async () => {
                try {
                  await remove({ cycleId: cycle._id });
                } catch (error) {
                  toast.error(errorMessage(error, "Ștergerea nu a reușit."));
                }
              }}
            />
          </div>
        </div>
        <CollapsibleTrigger
          render={
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-center gap-1 border-t py-2 text-sm text-muted-foreground hover:bg-accent/40 hover:text-foreground"
            />
          }
        >
          {open ? "Ascunde" : "Progesteron și mucus"}
          {extras ? <span className="font-mono text-xs">({extras})</span> : null}
          <ChevronDown className={open ? "size-4 rotate-180 transition-transform" : "size-4 transition-transform"} aria-hidden />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="grid gap-6 border-t p-4 lg:grid-cols-2">
            <ProgesteronePanel cycleId={cycle._id} startDate={cycle.startDate} tests={cycle.tests} />
            <MucusPanel cycleId={cycle._id} startDate={cycle.startDate} readings={cycle.mucus} />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

/** Full heat register of a female for the breeder. */
export default function HeatSection({ dogId }: { dogId: Id<"dogs"> }) {
  const data = useHeat(dogId);
  const create = useMutation(api.admin.heat.createCycle);
  const update = useMutation(api.admin.heat.updateCycle);
  const [editing, setEditing] = useState<Cycle | "new" | null>(null);

  if (data === undefined) {
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }
  if (data === null) return null;

  return (
    <div className="space-y-5">
      <div className="flex justify-center sm:justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          Adaugă călduri
        </Button>
      </div>

      <HeatTiles summary={data.summary} />
      <IntervalChart summary={data.summary} />

      {data.cycles.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarHeart />
            </EmptyMedia>
            <EmptyTitle>Niciun ciclu înregistrat</EmptyTitle>
            <EmptyDescription>Adaugă data de început a căldurilor ca să primești estimări pentru următoarele.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {data.cycles.map((c) => (
            <CycleCard key={c._id} cycle={c} onEdit={() => setEditing(c)} />
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Călduri noi" : "Editează ciclul"}</DialogTitle>
          </DialogHeader>
          {editing !== null ? (
            <CycleForm
              initial={editing === "new" ? undefined : toFormValues(editing)}
              onSubmit={async (values) => {
                try {
                  if (editing === "new") await create({ dogId, ...values });
                  else await update({ cycleId: editing._id, ...values });
                  setEditing(null);
                } catch (error) {
                  toast.error(errorMessage(error, "Salvarea nu a reușit."));
                }
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

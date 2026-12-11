import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Pencil, Plus, Scale, Trash2 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { dayOfLife } from "@/convex/shared/weights.ts";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { errorMessage, formatDate, formatGrams, todayIso } from "@/lib/format.ts";

type Log = Doc<"weightLogs">;
const chartConfig = { weightG: { label: "Greutate", color: "var(--primary)" } } satisfies ChartConfig;

/** Growth curve; labels use day of life when the birth date is known. */
export function WeightChart({ logs, birthDate }: { logs: Array<{ date: string; weightG: number }>; birthDate: string | null }) {
  if (logs.length < 2) return null;
  // Numeric x values (day of life or timestamp) so spacing reflects real time gaps.
  const toX = (date: string) => (birthDate ? dayOfLife(birthDate, date) : Date.parse(`${date}T00:00:00Z`));
  const formatX = (x: number) =>
    birthDate ? `z${x}` : formatDate(new Date(x).toISOString().slice(0, 10));
  const chartData = logs.map((l) => ({ x: toX(l.date), weightG: l.weightG }));
  return (
    <div className="rounded-2xl border bg-card p-4">
      <ChartContainer config={chartConfig} className="aspect-auto h-60 w-full">
        <AreaChart data={chartData} margin={{ left: 4, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="x" type="number" scale="linear" domain={["dataMin", "dataMax"]} tickLine={false} axisLine={false} minTickGap={24} tickFormatter={formatX} />
          <YAxis tickLine={false} axisLine={false} width={64} tickFormatter={(v: number) => `${v} g`} />
          <ChartTooltip
            content={<ChartTooltipContent labelFormatter={(_, p) => (typeof p[0]?.payload?.x === "number" ? (birthDate ? `Ziua ${p[0].payload.x}` : formatX(p[0].payload.x)) : "")} />}
          />
          <Area dataKey="weightG" type="monotone" stroke="var(--color-weightG)" fill="var(--color-weightG)" fillOpacity={0.15} strokeWidth={2} isAnimationActive={false} />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}

export function WeightForm({
  initial,
  minDate,
  onSubmit,
}: {
  initial?: Pick<Log, "date" | "weightG" | "notes">;
  /** Earliest allowed date (inclusive). */
  minDate?: string;
  onSubmit: (v: { date: string; weightG: number; notes?: string }) => Promise<void>;
}) {
  const [date, setDate] = useState(initial?.date ?? todayIso());
  const [grams, setGrams] = useState(initial ? String(initial.weightG) : "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const tooEarly = !!minDate && date < minDate;
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && /^\d+$/.test(grams) && Number(grams) > 0 && !tooEarly;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        setBusy(true);
        void onSubmit({ date, weightG: Number(grams), notes: notes.trim() || undefined }).finally(() => setBusy(false));
      }}
    >
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="w-date">Data</FieldLabel>
            <Input id="w-date" type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} />
            {tooEarly ? (
              <p className="text-xs text-destructive">Primele 9 săptămâni sunt înregistrate de crescător.</p>
            ) : null}
          </Field>
          <Field>
            <FieldLabel htmlFor="w-g">Greutate (grame)</FieldLabel>
            <Input id="w-g" inputMode="numeric" className="font-mono" placeholder="1540" value={grams} onChange={(e) => setGrams(e.target.value.replace(/\D/g, ""))} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="w-notes">Note</FieldLabel>
          <Input id="w-notes" value={notes} placeholder="După masă" onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Button type="submit" disabled={!valid || busy}>
          Salvează
        </Button>
      </FieldGroup>
    </form>
  );
}

export default function WeightSection({ dogId, birthDate }: { dogId: Id<"dogs">; birthDate: string | null }) {
  const logs = useQuery(api.admin.weights.listForDog, { dogId });
  const create = useMutation(api.admin.weights.create);
  const update = useMutation(api.admin.weights.update);
  const remove = useMutation(api.admin.weights.remove);
  const [editing, setEditing] = useState<Log | "new" | null>(null);

  if (logs === undefined) return <Skeleton className="h-64 w-full" />;

  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-5">
      <div className="flex justify-center sm:justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          Adaugă cântărire
        </Button>
      </div>

      {sorted.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Scale />
            </EmptyMedia>
            <EmptyTitle>Nicio cântărire</EmptyTitle>
            <EmptyDescription>Adaugă prima greutate ca să vezi curba de creștere.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <WeightChart logs={sorted} birthDate={birthDate} />
          <ul className="divide-y rounded-2xl border bg-card">
            {[...sorted].reverse().map((log) => (
              <li key={log._id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    {formatDate(log.date)}
                    {birthDate ? <span className="text-muted-foreground"> · ziua {dayOfLife(birthDate, log.date)}</span> : null}
                  </p>
                  {log.notes ? <p className="truncate text-xs text-muted-foreground">{log.notes}</p> : null}
                </div>
                <span className="font-mono text-sm font-medium">{formatGrams(log.weightG)}</span>
                <Button variant="ghost" size="icon-sm" aria-label="Editează" onClick={() => setEditing(log)}>
                  <Pencil />
                </Button>
                <ConfirmAction
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label="Șterge">
                      <Trash2 />
                    </Button>
                  }
                  title="Ștergi cântărirea?"
                  description={`${formatGrams(log.weightG)} din ${formatDate(log.date)} va fi ștearsă.`}
                  onConfirm={() => remove({ logId: log._id })}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Cântărire nouă" : "Editează cântărirea"}</DialogTitle>
          </DialogHeader>
          {editing !== null ? (
            <WeightForm
              initial={editing === "new" ? undefined : editing}
              onSubmit={async (values) => {
                try {
                  if (editing === "new") await create({ dogId, ...values });
                  else await update({ logId: editing._id, ...values });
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

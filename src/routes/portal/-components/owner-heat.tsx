import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { CalendarHeart, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { dayOfLife } from "@/convex/shared/weights.ts";
import { HeatTiles } from "@/components/heat/heat-section.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { errorMessage, formatDate, todayIso } from "@/lib/format.ts";

type CycleInput = { startDate: string; endDate?: string; notes?: string };
type Cycle = { _id: Id<"heatCycles">; startDate: string; endDate: string | null; notes: string | null };

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function HeatForm({ initial, onSubmit }: { initial?: Cycle; onSubmit: (v: CycleInput) => Promise<void> }) {
  const [startDate, setStart] = useState(initial?.startDate ?? todayIso());
  const [endDate, setEnd] = useState(initial?.endDate ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const endBefore = !!endDate && endDate < startDate;
  const valid = DAY_RE.test(startDate) && (!endDate || DAY_RE.test(endDate)) && !endBefore;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        setBusy(true);
        void onSubmit({ startDate, endDate: endDate || undefined, notes: notes.trim() || undefined }).finally(() => setBusy(false));
      }}
    >
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="h-start">Prima zi</FieldLabel>
            <Input id="h-start" type="date" value={startDate} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="h-end">Ultima zi</FieldLabel>
            <Input id="h-end" type="date" value={endDate} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        {endBefore ? <p className="text-sm text-destructive">Sfârșitul nu poate fi înainte de început.</p> : null}
        <Field>
          <FieldLabel htmlFor="h-notes">Note</FieldLabel>
          <Textarea id="h-notes" rows={2} value={notes} placeholder="Sângerare ușoară, comportament normal" onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Button type="submit" disabled={!valid || busy}>
          {busy ? <Spinner /> : null}
          Salvează
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Simplified heat log for owners of females: dates and notes, with the next estimate. */
export default function OwnerHeat({ dogId }: { dogId: Id<"dogs"> }) {
  const data = useQuery(api.portal.records.heat, { dogId });
  const add = useMutation(api.portal.records.addHeat);
  const update = useMutation(api.portal.records.updateHeat);
  const remove = useMutation(api.portal.records.removeHeat);
  const [editing, setEditing] = useState<Cycle | "new" | null>(null);

  if (data === undefined) {
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-20 w-full" />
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

      {data.cycles.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarHeart />
            </EmptyMedia>
            <EmptyTitle>Niciun ciclu înregistrat</EmptyTitle>
            <EmptyDescription>Notează prima zi a căldurilor ca să primești o estimare pentru următoarele.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {data.cycles.map((c) => (
            <li key={c._id} className="flex items-start gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {formatDate(c.startDate)}
                  {c.endDate ? <span className="font-normal text-muted-foreground"> – {formatDate(c.endDate)} · {dayOfLife(c.startDate, c.endDate) + 1} zile</span> : null}
                </p>
                {c.notes ? <p className="text-sm text-muted-foreground">{c.notes}</p> : null}
              </div>
              <Button variant="ghost" size="icon-sm" aria-label="Editează" onClick={() => setEditing(c)}>
                <Pencil />
              </Button>
              <ConfirmAction
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label="Șterge">
                    <Trash2 />
                  </Button>
                }
                title="Ștergi ciclul?"
                description={`Căldurile din ${formatDate(c.startDate)} vor fi șterse.`}
                onConfirm={async () => {
                  try {
                    await remove({ cycleId: c._id });
                  } catch (error) {
                    toast.error(errorMessage(error, "Ștergerea nu a reușit."));
                  }
                }}
              />
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Călduri noi" : "Editează căldurile"}</DialogTitle>
          </DialogHeader>
          {editing !== null ? (
            <HeatForm
              initial={editing === "new" ? undefined : editing}
              onSubmit={async (values) => {
                try {
                  if (editing === "new") await add({ dogId, ...values });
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

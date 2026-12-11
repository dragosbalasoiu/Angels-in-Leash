import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { CalendarClock, Check, HeartPulse, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { errorMessage, formatDate, todayIso } from "@/lib/format.ts";
import { HEALTH_TYPE_LABEL } from "@/lib/labels.ts";
import HealthEventForm from "./health-event-form.tsx";

type HealthEvent = Doc<"healthEvents">;

function dueTone(e: HealthEvent, today: string) {
  if (e.done) return { tone: "ok" as const, label: "Efectuat" };
  if (e.date < today) return { tone: "alert" as const, label: "Întârziat" };
  return { tone: "wait" as const, label: "Programat" };
}

/** Health calendar for one dog: upcoming first, then history. */
export default function HealthSection({ dogId }: { dogId: Id<"dogs"> }) {
  const events = useQuery(api.admin.health.listForDog, { dogId });
  const create = useMutation(api.admin.health.create);
  const update = useMutation(api.admin.health.update);
  const setDone = useMutation(api.admin.health.setDone);
  const remove = useMutation(api.admin.health.remove);
  const [editing, setEditing] = useState<HealthEvent | "new" | null>(null);
  const today = todayIso();

  if (events === undefined) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  const upcoming = events.filter((e) => !e.done).sort((a, b) => a.date.localeCompare(b.date));
  const history = events.filter((e) => e.done);

  const toggle = async (e: HealthEvent) => {
    try {
      await setDone({ eventIds: [e._id], done: !e.done });
    } catch (error) {
      toast.error(errorMessage(error, "Nu s-a putut actualiza."));
    }
  };

  const row = (e: HealthEvent) => {
    const status = dueTone(e, today);
    return (
      <li key={e._id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 sm:flex-nowrap">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{e.title}</span>
            <StatusBadge tone="neutral">{HEALTH_TYPE_LABEL[e.type]}</StatusBadge>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            {e.byOwner ? <StatusBadge tone="info">Adăugat de proprietar</StatusBadge> : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDate(e.date)}
            {e.notes ? ` · ${e.notes}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant={e.done ? "ghost" : "secondary"} size="sm" onClick={() => void toggle(e)}>
            <Check aria-hidden />
            {e.done ? "Anulează bifa" : "Făcut"}
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Editează" onClick={() => setEditing(e)}>
            <Pencil />
          </Button>
          <ConfirmAction
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label="Șterge">
                <Trash2 />
              </Button>
            }
            title="Ștergi evenimentul?"
            description={`„${e.title}” din ${formatDate(e.date)} va fi șters definitiv.`}
            onConfirm={() => remove({ eventIds: [e._id] })}
          />
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-center sm:justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          Adaugă eveniment
        </Button>
      </div>

      {events.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HeartPulse />
            </EmptyMedia>
            <EmptyTitle>Niciun eveniment de sănătate</EmptyTitle>
            <EmptyDescription>Programează vaccinuri, deparazitări și controale.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}

      {upcoming.length > 0 ? (
        <section className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarClock className="size-4 text-primary" aria-hidden />
            De făcut ({upcoming.length})
          </h3>
          <ul className="space-y-2">{upcoming.map(row)}</ul>
        </section>
      ) : null}
      {history.length > 0 ? (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Istoric ({history.length})</h3>
          <ul className="space-y-2">{history.map(row)}</ul>
        </section>
      ) : null}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Eveniment nou" : "Editează evenimentul"}</DialogTitle>
          </DialogHeader>
          {editing !== null ? (
            <HealthEventForm
              initial={
                editing === "new"
                  ? undefined
                  : { type: editing.type, title: editing.title, date: editing.date, done: editing.done, notes: editing.notes ?? "" }
              }
              submitLabel={editing === "new" ? "Adaugă" : "Salvează"}
              onSubmit={async (values) => {
                try {
                  const payload = { ...values, notes: values.notes || undefined };
                  if (editing === "new") await create({ dogId, ...payload });
                  else await update({ eventId: editing._id, ...payload });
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

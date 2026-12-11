import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Check, HeartPulse, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { FunctionReturnType } from "convex/server";
import HealthCalendar, { isoToLocalDate } from "@/components/admin/health-calendar.tsx";
import HealthEventForm from "@/components/admin/health-event-form.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { errorMessage, formatDate, todayIso } from "@/lib/format.ts";
import { HEALTH_TYPE_LABEL } from "@/lib/labels.ts";
import type { LitterDetail } from "./types.ts";

type Group = FunctionReturnType<typeof api.admin.health.litterCalendar>["groups"][number];

/** Group treatments applied to every puppy of the litter at once. */
export default function HealthTab({ litter }: { litter: LitterDetail }) {
  const calendar = useQuery(api.admin.health.litterCalendar, { litterId: litter._id });
  const createForLitter = useMutation(api.admin.health.createForLitter);
  const updateGroup = useMutation(api.admin.health.updateGroup);
  const setDone = useMutation(api.admin.health.setDone);
  const remove = useMutation(api.admin.health.remove);
  const [editing, setEditing] = useState<Group | "new" | null>(null);
  const today = todayIso();
  const [month, setMonth] = useState(() => isoToLocalDate(today));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  if (calendar === undefined) return <Skeleton className="h-48 w-full" />;
  if (litter.puppies.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        Adaugă puii fătării ca să programezi tratamente de grup.
      </p>
    );
  }

  const run = async (fn: () => Promise<unknown>, fallback: string) => {
    try {
      await fn();
    } catch (error) {
      toast.error(errorMessage(error, fallback));
    }
  };

  const calendarMarkers = calendar.groups.map((g) => ({
    date: g.date,
    done: g.doneCount === g.eventIds.length,
  }));
  const visibleGroups = selectedDate
    ? calendar.groups.filter((g) => g.date === selectedDate)
    : calendar.groups;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Tratamentele de grup și individuale ale celor {calendar.puppyCount} pui.
        </p>
        <Button onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          {selectedDate ? `Tratament pe ${formatDate(selectedDate)}` : "Tratament pentru toți puii"}
        </Button>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[auto_1fr]">
        <HealthCalendar
          events={calendarMarkers}
          today={today}
          month={month}
          onMonthChange={setMonth}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />

        {visibleGroups.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            <HeartPulse className="size-6" aria-hidden />
            {selectedDate
              ? `Niciun tratament pe ${formatDate(selectedDate)}.`
              : "Niciun tratament programat pentru fătare."}
          </div>
        ) : (
          <ul className="space-y-2">
            {visibleGroups.map((g) => {
              const allDone = g.doneCount === g.eventIds.length;
              const status = allDone
                ? { tone: "ok" as const, label: "Efectuat" }
                : g.date < today
                  ? { tone: "alert" as const, label: "Întârziat" }
                  : { tone: "wait" as const, label: "Programat" };
              const target =
                g.puppyIds.length < calendar.puppyCount
                  ? g.puppyNames.join(", ")
                  : `Toți (${g.puppyIds.length}/${calendar.puppyCount} pui)`;
              return (
                <li key={g.key} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 sm:flex-nowrap">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{g.title}</span>
                      <StatusBadge tone="neutral">{HEALTH_TYPE_LABEL[g.type]}</StatusBadge>
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatDate(g.date)} · {target}
                      {!allDone && g.doneCount > 0 ? ` · ${g.doneCount} bifați` : ""}
                      {g.notes ? ` · ${g.notes}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant={allDone ? "ghost" : "secondary"}
                      size="sm"
                      onClick={() => void run(() => setDone({ eventIds: g.eventIds, done: !allDone }), "Nu s-a putut actualiza.")}
                    >
                      <Check aria-hidden />
                      {allDone ? "Anulează bifa" : g.eventIds.length === 1 ? "Făcut" : "Făcut la toți"}
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Editează" onClick={() => setEditing(g)}>
                      <Pencil />
                    </Button>
                    <ConfirmAction
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label="Șterge">
                          <Trash2 />
                        </Button>
                      }
                      title={g.eventIds.length === 1 ? "Ștergi tratamentul?" : "Ștergi tratamentul de grup?"}
                      description={
                        g.eventIds.length === 1
                          ? `„${g.title}” va fi șters.`
                          : `„${g.title}” va fi șters de la ${g.eventIds.length} pui.`
                      }
                      onConfirm={() => run(() => remove({ eventIds: g.eventIds }), "Ștergerea nu a reușit.")}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Tratament pentru toți puii" : "Editează tratamentul"}</DialogTitle>
            {editing === "new" ? (
              <DialogDescription>Se adaugă la fiecare pui din {litter.name}.</DialogDescription>
            ) : null}
          </DialogHeader>
          {editing !== null ? (
            <HealthEventForm
              showDone={editing === "new"}
              initial={
                editing === "new"
                  ? selectedDate
                    ? { date: selectedDate }
                    : undefined
                  : { type: editing.type, title: editing.title, date: editing.date, notes: editing.notes ?? "" }
              }
              submitLabel={editing === "new" ? "Adaugă la toți" : "Salvează"}
              onSubmit={async (values) => {
                const payload = { ...values, notes: values.notes || undefined };
                await run(async () => {
                  if (editing === "new") await createForLitter({ litterId: litter._id, ...payload });
                  else await updateGroup({ eventIds: editing.eventIds, ...payload });
                  setEditing(null);
                }, "Salvarea nu a reușit.");
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Lock, Pencil, Plus, Scale, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { EARLY_WEIGHT_DAYS, addDays, dayOfLife } from "@/convex/shared/weights.ts";
import { WeightChart, WeightForm } from "@/components/admin/weight-section.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { errorMessage, formatDate, formatGrams } from "@/lib/format.ts";

type Log = Doc<"weightLogs"> & { locked: boolean };

/** Owner weights: the breeder's first 9 weeks are read-only, later weighings are the owner's. */
export default function OwnerWeights({ dogId, birthDate }: { dogId: Id<"dogs">; birthDate: string | null }) {
  const logs = useQuery(api.portal.records.weights, { dogId });
  const add = useMutation(api.portal.records.addWeight);
  const update = useMutation(api.portal.records.updateWeight);
  const remove = useMutation(api.portal.records.removeWeight);
  const [editing, setEditing] = useState<Log | "new" | null>(null);
  const minDate = birthDate ? addDays(birthDate, EARLY_WEIGHT_DAYS) : undefined;

  if (logs === undefined) return <Skeleton className="h-64 w-full" />;
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <p className="text-center text-sm text-muted-foreground sm:text-left">
          {minDate ? `Greutățile până la ${formatDate(minDate)} sunt din registrul crescătorului.` : "Notează greutatea periodic ca să urmărești creșterea."}
        </p>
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
                {log.locked ? (
                  <span className="flex size-8 items-center justify-center text-muted-foreground" title="Înregistrată de crescător">
                    <Lock className="size-4" aria-label="Înregistrată de crescător" />
                  </span>
                ) : (
                  <>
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
                      onConfirm={async () => {
                        try {
                          await remove({ logId: log._id });
                        } catch (error) {
                          toast.error(errorMessage(error, "Ștergerea nu a reușit."));
                        }
                      }}
                    />
                  </>
                )}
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
              minDate={minDate}
              onSubmit={async (values) => {
                try {
                  if (editing === "new") await add({ dogId, ...values });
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

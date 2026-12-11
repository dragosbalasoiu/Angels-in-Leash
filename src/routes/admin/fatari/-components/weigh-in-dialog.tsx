import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import CollarDot from "@/components/dog/collar-dot.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { errorMessage, todayIso } from "@/lib/format.ts";
import type { LitterDetail } from "./types.ts";

type Log = { dog: Id<"dogs">; date: string; weightG: number };

/** Weigh the whole litter for one day. Blank fields delete that puppy's weight for the day. */
export default function WeighInDialog({
  litter,
  logs,
  date: initialDate,
  onClose,
}: {
  litter: LitterDetail;
  logs: Log[];
  date: string | null;
  onClose: () => void;
}) {
  const saveDay = useMutation(api.admin.weights.saveDay);
  const [date, setDate] = useState(initialDate ?? todayIso());
  const valuesFor = (d: string) =>
    Object.fromEntries(
      litter.puppies.map((p) => [p._id, String(logs.find((l) => l.dog === p._id && l.date === d)?.weightG ?? "")]),
    );
  const [values, setValues] = useState<Record<string, string>>(() => valuesFor(date));
  const [busy, setBusy] = useState(false);
  const [confirmingExit, setConfirmingExit] = useState(false);

  // Unsaved when any field differs from what is stored for the chosen day.
  const saved = valuesFor(date);
  const dirty = litter.puppies.some((p) => (values[p._id] ?? "") !== saved[p._id]);

  // Also warn when the tab is closed or reloaded with unsaved weights.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const requestClose = () => {
    if (busy) return;
    if (dirty) {
      setConfirmingExit(true);
      return;
    }
    onClose();
  };

  const submit = async () => {
    setBusy(true);
    try {
      await saveDay({
        litterId: litter._id,
        date,
        entries: litter.puppies.map((p) => ({
          dogId: p._id,
          weightG: values[p._id] ? Number(values[p._id]) : null,
        })),
      });
      toast.success("Cântărirea a fost salvată.");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && requestClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initialDate ? "Editează cântărirea" : "Cântărire pentru toți puii"}</DialogTitle>
          <DialogDescription>Greutățile sunt în grame. Un câmp gol șterge greutatea acelui pui din ziua respectivă.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Field>
            <FieldLabel htmlFor="wi-date">Data</FieldLabel>
            <Input
              id="wi-date"
              type="date"
              value={date}
              disabled={initialDate !== null}
              onChange={(e) => {
                setDate(e.target.value);
                setValues(valuesFor(e.target.value));
              }}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            {litter.puppies.map((p) => (
              <Field key={p._id}>
                <FieldLabel htmlFor={`wi-${p._id}`} className="flex items-center gap-1.5">
                  {p.collar ? <CollarDot hex={p.collar.hex} label={p.collar.label} /> : null}
                  {dogDisplayName(p)}
                </FieldLabel>
                <Input
                  id={`wi-${p._id}`}
                  inputMode="numeric"
                  className="font-mono"
                  placeholder="g"
                  value={values[p._id] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [p._id]: e.target.value.replace(/\D/g, "") }))}
                />
              </Field>
            ))}
          </div>
          <Button type="submit" className="w-full" disabled={busy || !/^\d{4}-\d{2}-\d{2}$/.test(date)}>
            {busy ? <Spinner /> : null}
            Salvează cântărirea
          </Button>
        </form>
        <AlertDialog open={confirmingExit} onOpenChange={setConfirmingExit}>
          <AlertDialogContent className="z-[60]">
            <AlertDialogHeader>
              <AlertDialogTitle>Ieși fără să salvezi?</AlertDialogTitle>
              <AlertDialogDescription>Greutățile introduse nu au fost salvate și se vor pierde.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Rămân și continui</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={onClose}>
                Ieși fără salvare
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}

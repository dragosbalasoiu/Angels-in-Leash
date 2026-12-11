import { useState } from "react";
import type { FunctionReturnType } from "convex/server";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel";
import { puppyLevel } from "@/convex/shared/match.ts";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { errorMessage, todayIso } from "@/lib/format.ts";
import { LEVEL_LABEL } from "@/lib/labels.ts";
import { cn } from "@/lib/utils.ts";

export type ReportRow = FunctionReturnType<typeof api.admin.temperament.litterReport>[number];

/** Scores one puppy on every test (1..5). */
export default function ScoreDialog({
  puppy,
  tests,
  onClose,
}: {
  puppy: ReportRow;
  tests: Doc<"temperamentTests">[];
  onClose: () => void;
}) {
  const save = useMutation(api.admin.temperament.saveResult);
  const [scores, setScores] = useState<Record<string, number>>(puppy.result?.scores ?? {});
  const [testedOn, setTestedOn] = useState(puppy.result?.testedOn ?? todayIso());
  const [notes, setNotes] = useState(puppy.result?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const level = puppyLevel(Object.values(scores));

  const submit = async () => {
    setBusy(true);
    try {
      await save({ puppy: puppy._id, scores, testedOn: testedOn || undefined, notes });
      toast.success("Rezultatul a fost salvat.");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Rezultatul nu a putut fi salvat."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Temperament: {dogDisplayName(puppy)}</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {tests.map((t) => (
            <fieldset key={t._id} className="space-y-2">
              <legend className="pb-1 font-medium">{t.title}</legend>
              <p className="pb-1 text-sm text-pretty text-muted-foreground">{t.situation}</p>
              <div className="grid gap-1.5">
                {t.answers.map((a) => {
                  const selected = scores[t._id] === a.score;
                  return (
                    <button
                      key={a.score}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setScores((prev) => ({ ...prev, [t._id]: a.score }))}
                      className={cn(
                        "flex cursor-pointer gap-3 rounded-lg border p-2.5 text-left text-sm transition-colors hover:border-primary/50",
                        selected && "border-primary bg-accent/60",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs",
                          selected && "border-primary bg-primary text-primary-foreground",
                        )}
                      >
                        {a.score}
                      </span>
                      <span className="text-pretty">{a.text}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="t-date">Data testului</FieldLabel>
                <Input id="t-date" type="date" value={testedOn} onChange={(e) => setTestedOn(e.target.value)} />
              </Field>
              <div className="flex items-end">
                <p className="w-full rounded-lg bg-muted/60 p-2.5 text-center text-sm">
                  Nivel: <span className="font-medium">{level ? LEVEL_LABEL[level] : "–"}</span>
                </p>
              </div>
            </div>
            <Field>
              <FieldLabel htmlFor="t-notes">Observații</FieldLabel>
              <Textarea id="t-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            <Button disabled={busy} onClick={() => void submit()}>
              {busy ? <Spinner /> : null}
              Salvează rezultatul
            </Button>
          </FieldGroup>
        </div>
      </DialogContent>
    </Dialog>
  );
}

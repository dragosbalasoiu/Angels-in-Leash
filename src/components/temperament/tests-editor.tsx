import { useState } from "react";
import { useMutation } from "convex/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { errorMessage } from "@/lib/format.ts";

type Test = Doc<"temperamentTests">;
const SCORES = [1, 2, 3, 4, 5];

function TestForm({ test, onDone }: { test: Test | null; onDone: () => void }) {
  const save = useMutation(api.admin.temperament.saveTest);
  const [title, setTitle] = useState(test?.title ?? "");
  const [shortTitle, setShortTitle] = useState(test?.shortTitle ?? "");
  const [situation, setSituation] = useState(test?.situation ?? "");
  const [answers, setAnswers] = useState<string[]>(
    SCORES.map((s) => test?.answers.find((a) => a.score === s)?.text ?? ""),
  );
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await save({
        id: test?._id,
        title,
        shortTitle: shortTitle.trim() || undefined,
        situation,
        answers: SCORES.map((score, i) => ({ score, text: answers[i] })),
      });
      toast.success("Testul a fost salvat.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Testul nu a putut fi salvat."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FieldGroup className="gap-4">
      <Field>
        <FieldLabel htmlFor="tt-title">Titlu</FieldLabel>
        <Input id="tt-title" value={title} placeholder="Testul 1: Reacția la zgomot" onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="tt-short">Etichetă scurtă pentru grafic (opțional)</FieldLabel>
        <Input
          id="tt-short"
          value={shortTitle}
          maxLength={40}
          placeholder="Zgomot"
          onChange={(e) => setShortTitle(e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="tt-situation">Situația</FieldLabel>
        <Textarea id="tt-situation" rows={3} value={situation} onChange={(e) => setSituation(e.target.value)} />
      </Field>
      {SCORES.map((score, i) => (
        <Field key={score}>
          <FieldLabel htmlFor={`tt-a${score}`}>Reacția pentru scorul {score}{score === 3 ? " (echilibrat)" : ""}</FieldLabel>
          <Textarea
            id={`tt-a${score}`}
            rows={2}
            value={answers[i]}
            onChange={(e) => setAnswers((prev) => prev.map((a, j) => (j === i ? e.target.value : a)))}
          />
        </Field>
      ))}
      <Button disabled={busy} onClick={() => void submit()}>
        {busy ? <Spinner /> : null}
        Salvează testul
      </Button>
    </FieldGroup>
  );
}

export default function TestsEditor({ tests }: { tests: Test[] }) {
  const remove = useMutation(api.admin.temperament.removeTest);
  const [editing, setEditing] = useState<Test | "new" | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex justify-center sm:justify-end">
        <Button onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          Test nou
        </Button>
      </div>
      <ol className="space-y-3">
        {tests.map((t) => (
          <li key={t._id} className="space-y-2 rounded-2xl border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold">{t.title}</h3>
                {t.shortTitle ? <p className="text-xs text-muted-foreground">Etichetă radar: {t.shortTitle}</p> : null}
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setEditing(t)}>
                  <Pencil aria-hidden />
                  Editează
                </Button>
                <ConfirmAction
                  trigger={
                    <Button size="sm" variant="ghost" className="text-destructive" aria-label="Șterge testul">
                      <Trash2 aria-hidden />
                    </Button>
                  }
                  title="Ștergi testul?"
                  description="Scorurile date deja pentru acest test nu mai sunt luate în calcul."
                  onConfirm={async () => {
                    try {
                      await remove({ id: t._id });
                    } catch (error) {
                      toast.error(errorMessage(error, "Ștergerea nu a reușit."));
                    }
                  }}
                />
              </div>
            </div>
            <p className="text-sm text-pretty text-muted-foreground">{t.situation}</p>
            <p className="font-mono text-xs text-muted-foreground">{t.answers.length} reacții punctate 1–5</p>
          </li>
        ))}
      </ol>
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Test nou" : "Editează testul"}</DialogTitle>
          </DialogHeader>
          {editing !== null ? (
            <TestForm test={editing === "new" ? null : editing} onDone={() => setEditing(null)} />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

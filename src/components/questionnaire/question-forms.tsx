import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import type { Letter } from "@/convex/shared/match.ts";
import type { QuestionKind } from "@/convex/shared/validators.ts";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { errorMessage } from "@/lib/format.ts";
import { QUESTION_KIND_LABEL, QUESTION_KINDS } from "@/lib/labels.ts";

const KEYS: Letter[] = ["A", "B", "C"];

function useSave(onDone: () => void, success = "Întrebarea a fost salvată.") {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      toast.success(success);
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Întrebarea nu a putut fi salvată."));
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

function Toggle({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Field orientation="horizontal">
      <Checkbox id={id} checked={checked} onCheckedChange={(c) => onChange(c === true)} />
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
    </Field>
  );
}

function SaveButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <Button disabled={busy} onClick={onClick}>
      {busy ? <Spinner /> : null}
      Salvează
    </Button>
  );
}

function BreedScopeField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const data = useQuery(api.admin.breeds.list);
  const breeds = data?.breeds ?? [];
  if (breeds.length <= 1) return null;
  return (
    <Field>
      <FieldLabel htmlFor={id}>Rasă (opțional)</FieldLabel>
      <NativeSelect id={id} className="w-full" value={value} onChange={(e) => onChange(e.target.value)}>
        <NativeSelectOption value="">Toate rasele</NativeSelectOption>
        {breeds.map((b) => (
          <NativeSelectOption key={b._id} value={b._id}>
            {b.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

export function WaitlistQuestionForm({ question, onDone }: { question: Doc<"waitlistQuestions"> | null; onDone: () => void }) {
  const save = useMutation(api.admin.questions.saveWaitlistQuestion);
  const { busy, run } = useSave(onDone);
  const [label, setLabel] = useState(question?.label ?? "");
  const [help, setHelp] = useState(question?.help ?? "");
  const [kind, setKind] = useState<QuestionKind>(question?.kind ?? "textarea");
  const [options, setOptions] = useState(question?.options ?? "");
  const [required, setRequired] = useState(question?.required ?? true);
  const [active, setActive] = useState(question?.active ?? true);
  const [breedId, setBreedId] = useState<string>(question?.breedId ?? "");

  return (
    <FieldGroup className="gap-4">
      <BreedScopeField id="wq-breed" value={breedId} onChange={setBreedId} />
      <Field>
        <FieldLabel htmlFor="wq-label">Întrebarea</FieldLabel>
        <Textarea id="wq-label" rows={2} value={label} onChange={(e) => setLabel(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="wq-help">Explicație (opțional)</FieldLabel>
        <Input id="wq-help" value={help} onChange={(e) => setHelp(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="wq-kind">Tip de răspuns</FieldLabel>
        <NativeSelect
          id="wq-kind"
          className="w-full"
          value={kind}
          onChange={(e) => setKind(QUESTION_KINDS.find((k) => k === e.target.value) ?? "text")}
        >
          {QUESTION_KINDS.map((k) => (
            <NativeSelectOption key={k} value={k}>
              {QUESTION_KIND_LABEL[k]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      {kind === "select" ? (
        <Field>
          <FieldLabel htmlFor="wq-options">Opțiuni</FieldLabel>
          <Textarea id="wq-options" rows={4} value={options} placeholder={"Facebook\nGoogle\nRecomandare"} onChange={(e) => setOptions(e.target.value)} />
          <FieldDescription>Câte una pe rând.</FieldDescription>
        </Field>
      ) : null}
      <Toggle id="wq-required" label="Obligatorie" checked={required} onChange={setRequired} />
      <Toggle id="wq-active" label="Activă (apare în formular)" checked={active} onChange={setActive} />
      <SaveButton
        busy={busy}
        onClick={() =>
          void run(() =>
            save({
              id: question?._id,
              label,
              help,
              kind,
              options,
              required,
              active,
              breedId: breedId ? (breedId as Id<"breeds">) : undefined,
            }),
          )
        }
      />
    </FieldGroup>
  );
}

type LetterOption = { key: Letter; text: string; meaning?: string };

function LetterOptions({
  options,
  onChange,
  withMeaning,
}: {
  options: LetterOption[];
  onChange: (options: LetterOption[]) => void;
  withMeaning: boolean;
}) {
  const set = (key: Letter, patch: Partial<LetterOption>) =>
    onChange(options.map((o) => (o.key === key ? { ...o, ...patch } : o)));
  return (
    <div className="space-y-3">
      {options.map((o) => (
        <div key={o.key} className="space-y-2 rounded-xl border p-3">
          <Field>
            <FieldLabel htmlFor={`opt-${o.key}`}>Varianta {o.key}</FieldLabel>
            <Textarea id={`opt-${o.key}`} rows={2} value={o.text} onChange={(e) => set(o.key, { text: e.target.value })} />
          </Field>
          {withMeaning ? (
            <Field>
              <FieldLabel htmlFor={`mean-${o.key}`}>Ce înseamnă (afișat la rezultat)</FieldLabel>
              <Textarea id={`mean-${o.key}`} rows={2} value={o.meaning ?? ""} onChange={(e) => set(o.key, { meaning: e.target.value })} />
            </Field>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function initialOptions(existing: LetterOption[] | undefined): LetterOption[] {
  return KEYS.map((key) => existing?.find((o) => o.key === key) ?? { key, text: "", meaning: "" });
}

export function BuyerQuestionForm({ question, onDone }: { question: Doc<"buyerQuestions"> | null; onDone: () => void }) {
  const save = useMutation(api.admin.questions.saveBuyerQuestion);
  const { busy, run } = useSave(onDone);
  const [section, setSection] = useState(question?.section ?? "");
  const [label, setLabel] = useState(question?.label ?? "");
  const [options, setOptions] = useState(initialOptions(question?.options));
  const [required, setRequired] = useState(question?.required ?? true);
  const [active, setActive] = useState(question?.active ?? true);
  const [breedId, setBreedId] = useState<string>(question?.breedId ?? "");

  return (
    <FieldGroup className="gap-4">
      <BreedScopeField id="bq-breed" value={breedId} onChange={setBreedId} />
      <Field>
        <FieldLabel htmlFor="bq-section">Secțiunea</FieldLabel>
        <Input id="bq-section" value={section} placeholder="Mediul de viață și proprietatea" onChange={(e) => setSection(e.target.value)} />
        <FieldDescription>
          Secțiunea „Mediul…” stabilește tipul de mediu, iar întrebarea despre familie tipul de familie, la sugestiile de pui.
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="bq-label">Întrebarea</FieldLabel>
        <Textarea id="bq-label" rows={2} value={label} onChange={(e) => setLabel(e.target.value)} />
      </Field>
      <LetterOptions options={options} onChange={setOptions} withMeaning={false} />
      <Toggle id="bq-required" label="Obligatorie" checked={required} onChange={setRequired} />
      <Toggle id="bq-active" label="Activă" checked={active} onChange={setActive} />
      <SaveButton
        busy={busy}
        onClick={() =>
          void run(() =>
            save({
              id: question?._id,
              section,
              label,
              required,
              active,
              breedId: breedId ? (breedId as Id<"breeds">) : undefined,
              options: options.map((o) => ({ key: o.key, text: o.text })),
            }),
          )
        }
      />
    </FieldGroup>
  );
}

export function CompatQuestionForm({ question, onDone }: { question: Doc<"compatQuestions"> | null; onDone: () => void }) {
  const save = useMutation(api.admin.questions.saveCompatQuestion);
  const { busy, run } = useSave(onDone);
  const [section, setSection] = useState(question?.section ?? "");
  const [label, setLabel] = useState(question?.label ?? "");
  const [options, setOptions] = useState(initialOptions(question?.options));
  const [active, setActive] = useState(question?.active ?? true);
  const [breedId, setBreedId] = useState<string>(question?.breedId ?? "");

  return (
    <FieldGroup className="gap-4">
      <BreedScopeField id="cq-breed" value={breedId} onChange={setBreedId} />
      <Field>
        <FieldLabel htmlFor="cq-section">Secțiunea</FieldLabel>
        <Input id="cq-section" value={section} onChange={(e) => setSection(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="cq-label">Întrebarea</FieldLabel>
        <Textarea id="cq-label" rows={2} value={label} onChange={(e) => setLabel(e.target.value)} />
      </Field>
      <LetterOptions options={options} onChange={setOptions} withMeaning />
      <Toggle id="cq-active" label="Activă" checked={active} onChange={setActive} />
      <SaveButton
        busy={busy}
        onClick={() =>
          void run(() =>
            save({
              id: question?._id,
              section,
              label,
              active,
              breedId: breedId ? (breedId as Id<"breeds">) : undefined,
              options: options.map((o) => ({ key: o.key, text: o.text, meaning: o.meaning ?? "" })),
            }),
          )
        }
      />
    </FieldGroup>
  );
}

export function VerdictForm({ verdict, letter }: { verdict: Doc<"compatVerdicts"> | undefined; letter: Letter }) {
  const save = useMutation(api.admin.questions.saveVerdict);
  const { busy, run } = useSave(() => undefined, "Verdictul a fost salvat.");
  const [title, setTitle] = useState(verdict?.title ?? "");
  const [subtitle, setSubtitle] = useState(verdict?.subtitle ?? "");
  const [body, setBody] = useState(verdict?.body ?? "");

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4">
      <p className="flex items-center gap-2 font-semibold">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary font-mono text-sm text-primary-foreground">{letter}</span>
        Verdict pentru majoritate {letter}
      </p>
      <FieldGroup className="gap-3">
        <Field>
          <FieldLabel htmlFor={`v-${letter}-title`}>Titlu</FieldLabel>
          <Input id={`v-${letter}-title`} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor={`v-${letter}-sub`}>Subtitlu</FieldLabel>
          <Input id={`v-${letter}-sub`} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor={`v-${letter}-body`}>Text</FieldLabel>
          <Textarea id={`v-${letter}-body`} rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <SaveButton busy={busy} onClick={() => void run(() => save({ letter, title, subtitle, body }))} />
      </FieldGroup>
    </div>
  );
}

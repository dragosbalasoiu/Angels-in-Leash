import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api.js";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { cn } from "@/lib/utils.ts";

export type WaitlistQuestion = FunctionReturnType<typeof api.waitlist.form>["questions"][number];

const TEXT = {
  ro: { yes: "Da", no: "Nu", choose: "Alege…", optional: "(opțional)" },
  en: { yes: "Yes", no: "No", choose: "Choose…", optional: "(optional)" },
} satisfies Record<Locale, { yes: string; no: string; choose: string; optional: string }>;

/** A breeder-defined question in the reservation form. */
export default function CustomQuestion({
  question,
  value,
  onChange,
  invalid,
}: {
  question: WaitlistQuestion;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
}) {
  const t = useT(TEXT);
  const id = `wq-${question._id}`;
  const label = (
    <FieldLabel htmlFor={id} className="text-pretty">
      {question.label}
      {question.required ? null : <span className="font-normal text-muted-foreground"> {t.optional}</span>}
    </FieldLabel>
  );
  const help = question.help ? <FieldDescription>{question.help}</FieldDescription> : null;

  if (question.kind === "yesno") {
    return (
      <Field data-invalid={invalid}>
        {label}
        <div className="flex gap-2" role="radiogroup" aria-labelledby={id}>
          {["Da", "Nu"].map((opt) => (
            <button
              key={opt}
              id={opt === "Da" ? id : undefined}
              type="button"
              role="radio"
              aria-checked={value === opt}
              onClick={() => onChange(opt)}
              className={cn(
                "min-w-20 cursor-pointer rounded-lg border bg-card px-4 py-2 text-sm transition-colors hover:border-primary/50",
                value === opt && "border-primary bg-accent/60 font-medium",
                invalid && !value && "border-destructive/60",
              )}
            >
              {opt === "Da" ? t.yes : t.no}
            </button>
          ))}
        </div>
        {help}
      </Field>
    );
  }

  return (
    <Field data-invalid={invalid}>
      {label}
      {question.kind === "select" ? (
        <NativeSelect id={id} className="w-full" value={value} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)}>
          <NativeSelectOption value="">{t.choose}</NativeSelectOption>
          {question.options.map((o) => (
            <NativeSelectOption key={o.value} value={o.value}>
              {o.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      ) : question.kind === "textarea" ? (
        <Textarea id={id} rows={3} value={value} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input id={id} value={value} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)} />
      )}
      {help}
    </Field>
  );
}

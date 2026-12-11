import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { HealthType } from "@/convex/shared/validators.ts";
import { Button } from "@/components/ui/button.tsx";
import { FieldGroup } from "@/components/ui/field.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { HEALTH_TYPE_LABEL, HEALTH_TYPES } from "@/lib/labels.ts";
import { todayIso } from "@/lib/format.ts";
import { CheckboxField, SelectField, TextAreaField, TextField } from "./form-fields.tsx";

const schema = z.object({
  type: z.enum(["vaccin", "deparazitare", "control", "test", "tratament"]),
  title: z.string().trim().min(1, "Scrie un titlu."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Alege data."),
  done: z.boolean(),
  notes: z.string(),
});

export type HealthEventValues = z.infer<typeof schema>;

/** Shared form for single-dog events and litter group treatments. */
export default function HealthEventForm({
  initial,
  submitLabel,
  showDone = true,
  onSubmit,
}: {
  initial?: Partial<HealthEventValues>;
  submitLabel: string;
  showDone?: boolean;
  onSubmit: (values: HealthEventValues & { type: HealthType }) => Promise<void>;
}) {
  const form = useForm<HealthEventValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: initial?.type ?? "vaccin",
      title: initial?.title ?? "",
      date: initial?.date ?? todayIso(),
      done: initial?.done ?? false,
      notes: initial?.notes ?? "",
    },
  });
  const { control } = form;
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            control={control}
            name="type"
            label="Tip"
            options={HEALTH_TYPES.map((t) => ({ value: t, label: HEALTH_TYPE_LABEL[t] }))}
          />
          <TextField control={control} name="date" label="Data" type="date" />
        </div>
        <TextField control={control} name="title" label="Titlu" placeholder="Vaccin DP Plus" />
        <TextAreaField control={control} name="notes" label="Note" rows={3} placeholder="Produs, doză, observații" />
        {showDone ? <CheckboxField control={control} name="done" label="Efectuat" /> : null}
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner /> : null}
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
}

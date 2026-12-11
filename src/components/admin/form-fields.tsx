import type { ReactNode } from "react";
import {
  useController,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { cn } from "@/lib/utils.ts";

type Base<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  description?: ReactNode;
  className?: string;
};

/** Text, number or date input bound to react-hook-form. Values stay strings. */
export function TextField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  className,
  type = "text",
  placeholder,
  inputMode,
  mono,
}: Base<T> & {
  type?: "text" | "date" | "email" | "tel";
  placeholder?: string;
  inputMode?: "numeric" | "decimal";
  mono?: boolean;
}) {
  const { field, fieldState } = useController({ control, name });
  const id = `f-${name}`;
  return (
    <Field data-invalid={fieldState.invalid} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type={type}
        inputMode={inputMode}
        placeholder={placeholder}
        aria-invalid={fieldState.invalid}
        className={cn(mono && "font-mono")}
        {...field}
        value={typeof field.value === "string" ? field.value : ""}
      />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      <FieldError errors={[fieldState.error]} />
    </Field>
  );
}

export function TextAreaField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  className,
  rows = 4,
  placeholder,
}: Base<T> & { rows?: number; placeholder?: string }) {
  const { field, fieldState } = useController({ control, name });
  const id = `f-${name}`;
  return (
    <Field data-invalid={fieldState.invalid} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        rows={rows}
        placeholder={placeholder}
        aria-invalid={fieldState.invalid}
        {...field}
        value={typeof field.value === "string" ? field.value : ""}
      />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      <FieldError errors={[fieldState.error]} />
    </Field>
  );
}

export type Option = { value: string; label: string };

/** Native select (reliable on mobile). "" means nothing chosen. */
export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  className,
  options,
  emptyLabel,
}: Base<T> & { options: Option[]; emptyLabel?: string }) {
  const {
    field: { name: fieldName, value, onChange, onBlur },
    fieldState,
  } = useController({ control, name });
  const id = `f-${name}`;
  return (
    <Field data-invalid={fieldState.invalid} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect
        id={id}
        className="w-full"
        aria-invalid={fieldState.invalid}
        name={fieldName}
        onBlur={onBlur}
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
      >
        {emptyLabel !== undefined ? <NativeSelectOption value="">{emptyLabel}</NativeSelectOption> : null}
        {options.map((o) => (
          <NativeSelectOption key={o.value} value={o.value}>
            {o.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      <FieldError errors={[fieldState.error]} />
    </Field>
  );
}

export function CheckboxField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  className,
}: Base<T>) {
  const { field } = useController({ control, name });
  const id = `f-${name}`;
  return (
    <Field orientation="horizontal" className={className}>
      <Checkbox
        id={id}
        checked={field.value === true}
        onCheckedChange={(checked) => field.onChange(checked === true)}
      />
      <div className="space-y-0.5">
        <FieldLabel htmlFor={id} className="font-normal">
          {label}
        </FieldLabel>
        {description ? <FieldDescription>{description}</FieldDescription> : null}
      </div>
    </Field>
  );
}

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { sharedNames } from "@/convex/shared/pedigree.ts";
import { Field, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { dogDisplayName } from "@/lib/dog-name.ts";
import CoiSummary from "./coi-summary.tsx";
import PedigreeBracket from "./pedigree-bracket.tsx";

const EXTERNAL = "extern";

type Choice = { id: string; external: string };

function ParentPicker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ _id: string; name: string; callName: string | null }>;
  value: Choice;
  onChange: (c: Choice) => void;
}) {
  const id = `plan-${label}`;
  return (
    <div className="space-y-2">
      <Field>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <NativeSelect id={id} className="w-full" value={value.id} onChange={(e) => onChange({ ...value, id: e.target.value })}>
          <NativeSelectOption value="">Alege</NativeSelectOption>
          {options.map((o) => (
            <NativeSelectOption key={o._id} value={o._id}>
              {dogDisplayName(o)}
            </NativeSelectOption>
          ))}
          <NativeSelectOption value={EXTERNAL}>Extern (scrie numele)</NativeSelectOption>
        </NativeSelect>
      </Field>
      {value.id === EXTERNAL ? (
        <Input
          aria-label={`Nume oficial ${label.toLowerCase()}`}
          placeholder="Nume oficial"
          value={value.external}
          onChange={(e) => onChange({ ...value, external: e.target.value })}
        />
      ) : null}
    </div>
  );
}

/**
 * COI of a planned mating. External parents use the pedigree typed for them
 * by name (see "Pedigree câini externi" on the Monte page).
 */
export default function MatingPlanner({ sire, dam }: { sire?: Id<"dogs">; dam?: Id<"dogs"> }) {
  const options = useQuery(api.admin.dogs.pickerOptions);
  const [sireChoice, setSire] = useState<Choice>({ id: sire ?? "", external: "" });
  const [damChoice, setDam] = useState<Choice>({ id: dam ?? "", external: "" });
  const [sireName] = useDebounce(sireChoice.external, 400);
  const [damName] = useDebounce(damChoice.external, 400);

  const asArgs = (c: Choice, name: string, list: Array<{ _id: Id<"dogs"> }>) =>
    c.id === EXTERNAL ? { name: name.trim() || undefined } : { id: list.find((d) => d._id === c.id)?._id };
  const s = asArgs(sireChoice, sireName, options?.sires ?? []);
  const d = asArgs(damChoice, damName, options?.dams ?? []);
  const ready = Boolean((s.id ?? s.name) && (d.id ?? d.name));
  const result = useQuery(
    api.admin.pedigree.plan,
    ready ? { sire: s.id, sireName: s.name, dam: d.id, damName: d.name } : "skip",
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <ParentPicker label="Tată" options={options?.sires ?? []} value={sireChoice} onChange={setSire} />
        <ParentPicker label="Mamă" options={options?.dams ?? []} value={damChoice} onChange={setDam} />
      </div>
      {!ready ? (
        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
          Alege tatăl și mama ca să vezi coeficientul puilor.
        </p>
      ) : result === undefined ? (
        <Skeleton className="h-32 w-full" />
      ) : result === null ? null : (
        <>
          <CoiSummary coi={result.coi} ancestors={result.ancestors} caption="COI estimat al puilor (4 generații)" />
          <PedigreeBracket cells={result.cells} shared={sharedNames(result.cells)} />
        </>
      )}
    </div>
  );
}

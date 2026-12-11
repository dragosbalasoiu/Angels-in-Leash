import { useState } from "react";
import { useQuery } from "convex/react";
import { Plus, X } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { todayIso } from "@/lib/format.ts";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const EXTERNAL = "extern";

export type CycleValues = {
  startDate: string;
  endDate?: string;
  mated: boolean;
  matingDates: string[];
  ovulationDate?: string;
  sire?: Id<"dogs">;
  sireName?: string;
  notes?: string;
};

/** Heat cycle with optional mating: dates, male (breeding dog or external) and notes. */
export default function CycleForm({
  initial,
  onSubmit,
}: {
  initial?: CycleValues;
  onSubmit: (values: CycleValues) => Promise<void>;
}) {
  const options = useQuery(api.admin.dogs.pickerOptions);
  const [startDate, setStart] = useState(initial?.startDate ?? todayIso());
  const [endDate, setEnd] = useState(initial?.endDate ?? "");
  const [ovulationDate, setOvulation] = useState(initial?.ovulationDate ?? "");
  const [mated, setMated] = useState(initial?.mated ?? false);
  const [matingDates, setMatingDates] = useState<string[]>(initial?.matingDates.length ? initial.matingDates : [""]);
  const [sire, setSire] = useState<string>(initial?.sire ?? (initial?.sireName ? EXTERNAL : ""));
  const [sireName, setSireName] = useState(initial?.sireName ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [busy, setBusy] = useState(false);

  const filledMatings = matingDates.filter((d) => DAY_RE.test(d));
  const valid =
    DAY_RE.test(startDate) &&
    (!endDate || (DAY_RE.test(endDate) && endDate >= startDate)) &&
    filledMatings.every((d) => d >= startDate);

  const submit = () => {
    if (!valid) return;
    const sireId = options?.sires.find((s) => s._id === sire)?._id;
    setBusy(true);
    void onSubmit({
      startDate,
      endDate: endDate || undefined,
      ovulationDate: ovulationDate || undefined,
      mated,
      matingDates: mated ? filledMatings : [],
      sire: mated ? sireId : undefined,
      sireName: mated && sire === EXTERNAL ? sireName.trim() || undefined : undefined,
      notes: notes.trim() || undefined,
    }).finally(() => setBusy(false));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="c-start">Început</FieldLabel>
            <Input id="c-start" type="date" value={startDate} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="c-end">Sfârșit</FieldLabel>
            <Input id="c-end" type="date" value={endDate} onChange={(e) => setEnd(e.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="c-ovu">Ovulație</FieldLabel>
            <Input id="c-ovu" type="date" value={ovulationDate} onChange={(e) => setOvulation(e.target.value)} />
          </Field>
        </div>
        {endDate && endDate < startDate ? <p className="text-sm text-destructive">Sfârșitul nu poate fi înainte de început.</p> : null}

        <Field orientation="horizontal">
          <Checkbox id="c-mated" checked={mated} onCheckedChange={(c) => setMated(c === true)} />
          <FieldLabel htmlFor="c-mated" className="font-normal">
            A fost montată în acest ciclu
          </FieldLabel>
        </Field>

        {mated ? (
          <div className="space-y-4 rounded-xl border bg-muted/30 p-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Date de montă</p>
              {matingDates.map((d, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    type="date"
                    aria-label={`Monta ${i + 1}`}
                    value={d}
                    onChange={(e) => setMatingDates(matingDates.map((x, j) => (j === i ? e.target.value : x)))}
                  />
                  {matingDates.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Elimină data"
                      onClick={() => setMatingDates(matingDates.filter((_, j) => j !== i))}
                    >
                      <X />
                    </Button>
                  ) : null}
                </div>
              ))}
              {filledMatings.some((x) => x < startDate) ? (
                <p className="text-sm text-destructive">Monta nu poate fi înainte de începutul căldurilor.</p>
              ) : null}
              {matingDates.length < 10 ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setMatingDates([...matingDates, ""])}>
                  <Plus aria-hidden />
                  Altă montă
                </Button>
              ) : null}
            </div>
            <Field>
              <FieldLabel htmlFor="c-sire">Mascul</FieldLabel>
              <NativeSelect id="c-sire" className="w-full" value={sire} onChange={(e) => setSire(e.target.value)}>
                <NativeSelectOption value="">Nespecificat</NativeSelectOption>
                {(options?.sires ?? []).map((s) => (
                  <NativeSelectOption key={s._id} value={s._id}>
                    {dogDisplayName(s)}
                  </NativeSelectOption>
                ))}
                <NativeSelectOption value={EXTERNAL}>Extern (scrie numele)</NativeSelectOption>
              </NativeSelect>
              {sire === EXTERNAL ? (
                <Input aria-label="Nume mascul extern" placeholder="Nume oficial" value={sireName} onChange={(e) => setSireName(e.target.value)} />
              ) : null}
              <FieldDescription>Data estimată a fătării se calculează din ovulație sau prima montă (+63 de zile).</FieldDescription>
            </Field>
          </div>
        ) : null}

        <Field>
          <FieldLabel htmlFor="c-notes">Note</FieldLabel>
          <Textarea id="c-notes" rows={2} value={notes} placeholder="Sângerare ușoară, comportament normal" onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Button type="submit" disabled={!valid || busy} className="sm:w-fit sm:px-6">
          {busy ? <Spinner /> : null}
          Salvează
        </Button>
      </FieldGroup>
    </form>
  );
}

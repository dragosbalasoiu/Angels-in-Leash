import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { categoriesFor, leiToBani } from "@/convex/shared/finance.ts";
import type { FinanceCategory, FinanceType } from "@/convex/shared/validators.ts";
import { SelectField, TextField } from "@/components/admin/form-fields.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { FieldGroup } from "@/components/ui/field.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage, todayIso } from "@/lib/format.ts";
import { FINANCE_CATEGORY_LABEL } from "@/lib/labels.ts";

const schema = z.object({
  type: z.enum(["incasare", "cheltuiala"]),
  category: z.string().min(1, "Alege categoria."),
  amount: z.string().refine((v) => (leiToBani(v) ?? 0) > 0, "Introdu o sumă în lei."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Alege data."),
  litter: z.string(),
  waitlist: z.string(),
  description: z.string().max(300, "Maxim 300 de caractere."),
});

type Values = z.infer<typeof schema>;

export type EntryDraft = {
  id?: Id<"financeEntries">;
  type: FinanceType;
  category?: FinanceCategory;
  amount?: number;
  date?: string;
  litter?: Id<"litters"> | null;
  waitlist?: Id<"waitlist"> | null;
  description?: string | null;
};

const TYPE_OPTIONS = [
  { value: "incasare", label: "Încasare" },
  { value: "cheltuiala", label: "Cheltuială" },
];

function defaults(d: EntryDraft): Values {
  return {
    type: d.type,
    category: d.category ?? (d.type === "incasare" ? (d.waitlist ? "avans" : "") : ""),
    amount: d.amount ? String(d.amount / 100).replace(".", ",") : "",
    date: d.date ?? todayIso(),
    litter: d.litter ?? "",
    waitlist: d.waitlist ?? "",
    description: d.description ?? "",
  };
}

function EntryForm({ draft, onDone }: { draft: EntryDraft; onDone: () => void }) {
  const options = useQuery(api.admin.finance.formOptions);
  const add = useMutation(api.admin.finance.addEntry);
  const update = useMutation(api.admin.finance.updateEntry);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults(draft) });
  const { control, setValue, getValues } = form;
  const [type, waitlist] = useWatch({ control, name: ["type", "waitlist"] });

  // Keep the category valid when the type flips, and drop the reservation on expenses.
  useEffect(() => {
    const allowed: string[] = categoriesFor(type);
    if (!allowed.includes(getValues("category"))) setValue("category", "");
    if (type === "cheltuiala") setValue("waitlist", "");
  }, [type, getValues, setValue]);

  if (options === undefined) return <Skeleton className="h-80 w-full rounded-xl" />;

  const reservation = options.reservations.find((r) => r._id === waitlist);

  const onSubmit = async (v: Values) => {
    const category = categoriesFor(v.type).find((c) => c === v.category);
    const amount = leiToBani(v.amount);
    if (!category || amount === null) return;
    const litter = options.litters.find((l) => l._id === v.litter)?._id;
    const res = options.reservations.find((r) => r._id === v.waitlist)?._id;
    const payload = {
      type: v.type,
      category,
      amount,
      date: v.date,
      litter: litter ?? (res ? (reservation?.litter ?? undefined) : undefined),
      waitlist: v.type === "incasare" ? res : undefined,
      description: v.description.trim() || undefined,
    };
    try {
      if (draft.id) await update({ id: draft.id, ...payload });
      else await add(payload);
      toast.success(draft.id ? "Înregistrarea a fost salvată." : "Înregistrarea a fost adăugată.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    }
  };

  return (
    <form onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField control={control} name="type" label="Tip" options={TYPE_OPTIONS} />
          <SelectField
            control={control}
            name="category"
            label="Categorie"
            emptyLabel="Alege"
            options={categoriesFor(type).map((c) => ({ value: c, label: FINANCE_CATEGORY_LABEL[c] }))}
          />
          <TextField control={control} name="amount" label="Sumă (lei)" inputMode="decimal" placeholder="1.500" mono />
          <TextField control={control} name="date" label="Data" type="date" mono />
        </div>
        {type === "incasare" ? (
          <SelectField
            control={control}
            name="waitlist"
            label="Plată de la"
            emptyLabel="Nu ține de o rezervare"
            options={options.reservations.map((r) => ({ value: r._id, label: r.email ? `${r.name} (${r.email})` : r.name }))}
          />
        ) : null}
        <SelectField
          control={control}
          name="litter"
          label="Fătare"
          emptyLabel={reservation?.litter ? "Fătarea rezervării" : "Generală (fără fătare)"}
          options={options.litters.map((l) => ({ value: l._id, label: l.name }))}
        />
        <TextField control={control} name="description" label="Descriere" placeholder="Vaccin pui, săptămâna 6" />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner /> : null}
          {draft.id ? "Salvează" : "Adaugă"}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Add or edit one income or expense line. */
export default function EntryDialog({ draft, onClose }: { draft: EntryDraft | null; onClose: () => void }) {
  return (
    <Dialog open={draft !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{draft?.id ? "Editează înregistrarea" : draft?.waitlist ? "Înregistrează o plată" : "Înregistrare nouă"}</DialogTitle>
          <DialogDescription>Încasările legate de o rezervare scad din soldul cumpărătorului.</DialogDescription>
        </DialogHeader>
        {draft ? <EntryForm key={draft.id ?? "new"} draft={draft} onDone={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

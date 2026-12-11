import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/admin/form-fields.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { FieldGroup } from "@/components/ui/field.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";
import { SEX_PREF_LABEL } from "@/lib/labels.ts";

const schema = z.object({
  litter: z.string(),
  sexPref: z.enum(["mascul", "femela", "oricare"]),
  colorPref: z.string().max(80),
  breederNote: z.string().max(3000),
  depositPaid: z.boolean(),
});

type Values = z.infer<typeof schema>;

type Target = { _id: Id<"users">; name: string | null; email: string | null };

const SEX_OPTIONS = (Object.keys(SEX_PREF_LABEL) as Array<keyof typeof SEX_PREF_LABEL>).map((value) => ({
  value,
  label: SEX_PREF_LABEL[value],
}));

/** Adds a reservation for an owner who never filled in the waitlist form. `owner` undefined = closed. */
export default function OwnerReservationDialog({
  owner,
  onClose,
}: {
  owner: Target | undefined;
  onClose: () => void;
}) {
  return (
    <Dialog open={owner !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rezervare nouă</DialogTitle>
          <DialogDescription>
            Pentru {owner?.name ?? owner?.email ?? "proprietar"}. O găsești apoi în Rezervări, cu starea „Confirmat”.
          </DialogDescription>
        </DialogHeader>
        {owner ? <ReservationForm key={owner._id} owner={owner} onDone={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ReservationForm({ owner, onDone }: { owner: Target; onDone: () => void }) {
  const create = useMutation(api.admin.waitlist.createForOwner);
  const filters = useQuery(api.admin.waitlist.filters);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { litter: "", sexPref: "oricare", colorPref: "", breederNote: "", depositPaid: false },
  });

  const onSubmit = async (v: Values) => {
    const litter = filters?.litters.find((l) => l._id === v.litter)?._id;
    try {
      await create({
        owner: owner._id,
        litter,
        sexPref: v.sexPref,
        colorPref: v.colorPref || undefined,
        breederNote: v.breederNote || undefined,
        depositPaid: v.depositPaid,
      });
      toast.success("Rezervarea a fost adăugată.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Rezervarea nu a putut fi adăugată."));
    }
  };

  return (
    <form onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}>
      <FieldGroup className="gap-4">
        <SelectField
          control={form.control}
          name="litter"
          label="Fătare"
          emptyLabel="Nealocată încă"
          options={(filters?.litters ?? []).map((l) => ({ value: l._id, label: l.name }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField control={form.control} name="sexPref" label="Sex dorit" options={SEX_OPTIONS} />
          <TextField control={form.control} name="colorPref" label="Culoare dorită" placeholder="Auriu / Alb-negru" />
        </div>
        <TextAreaField control={form.control} name="breederNote" label="Notă internă" rows={3} />
        <CheckboxField control={form.control} name="depositPaid" label="Avans plătit" />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner /> : null}
          Adaugă rezervarea
        </Button>
      </FieldGroup>
    </form>
  );
}

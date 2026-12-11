import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import type { OwnerCard } from "@/convex/admin/owners.ts";
import { TextField } from "@/components/admin/form-fields.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { FieldGroup } from "@/components/ui/field.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";

const schema = z.object({
  name: z.string().trim().min(1, "Numele este obligatoriu.").max(120),
  email: z.string().trim().email("Adresa de email nu este validă."),
  phone: z.string().max(40),
  city: z.string().max(80),
  mapsUrl: z.string().max(500),
});

type Values = z.infer<typeof schema>;

/** `owner` undefined = closed, null = new owner, else edit. */
export default function OwnerDialog({
  owner,
  onClose,
}: {
  owner: OwnerCard | null | undefined;
  onClose: () => void;
}) {
  return (
    <Dialog open={owner !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{owner ? "Editează proprietarul" : "Proprietar nou"}</DialogTitle>
          <DialogDescription>
            {owner?.hasAccount
              ? "Emailul vine din contul cu care se autentifică și nu se poate schimba."
              : "Când se autentifică pe site cu acest email, își vede automat câinii și documentele."}
          </DialogDescription>
        </DialogHeader>
        {owner !== undefined ? <OwnerForm key={owner?._id ?? "new"} owner={owner} onDone={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function OwnerForm({ owner, onDone }: { owner: OwnerCard | null; onDone: () => void }) {
  const create = useMutation(api.admin.owners.create);
  const update = useMutation(api.admin.owners.update);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: owner?.name ?? "",
      email: owner?.email ?? "",
      phone: owner?.phone ?? "",
      city: owner?.city ?? "",
      mapsUrl: owner?.mapsUrl ?? "",
    },
  });

  const onSubmit = async (v: Values) => {
    const payload = {
      name: v.name,
      email: v.email,
      phone: v.phone || undefined,
      city: v.city || undefined,
      mapsUrl: v.mapsUrl || undefined,
    };
    try {
      if (owner) await update({ id: owner._id, ...payload });
      else await create(payload);
      toast.success(owner ? "Proprietarul a fost salvat." : "Proprietarul a fost adăugat.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    }
  };

  return (
    <form onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}>
      <FieldGroup className="gap-4">
        <TextField control={form.control} name="name" label="Nume" placeholder="Ana Popescu" />
        {owner?.hasAccount ? (
          <p className="text-sm">
            <span className="text-muted-foreground">Email: </span>
            <span className="font-mono">{owner.email}</span>
          </p>
        ) : (
          <TextField control={form.control} name="email" label="Email" type="email" placeholder="ana.popescu@gmail.com" />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField control={form.control} name="phone" label="Telefon" type="tel" placeholder="0722 123 456" />
          <TextField control={form.control} name="city" label="Oraș" placeholder="Brașov" />
        </div>
        <TextField
          control={form.control}
          name="mapsUrl"
          label="Adresă / Link Google Maps"
          placeholder="https://maps.app.goo.gl/... sau Str. Exemplu 10, Brașov"
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner /> : null}
          {owner ? "Salvează" : "Adaugă proprietarul"}
        </Button>
      </FieldGroup>
    </form>
  );
}

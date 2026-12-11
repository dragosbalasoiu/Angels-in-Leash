import { useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import type { Sex } from "@/convex/shared/validators.ts";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";

export type ExternalPetInitial = {
  _id: Id<"dogs">;
  name: string;
  speciesBreed: string | null;
  sex: Sex;
  birthDate: string | null;
  microchip: string | null;
  trackHeat: boolean;
};

export default function ExternalPetDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: ExternalPetInitial;
}) {
  const createExternal = useMutation(api.portal.dogs.createExternal);
  const updateExternal = useMutation(api.portal.dogs.updateExternal);

  const [name, setName] = useState(initial?.name ?? "");
  const [speciesBreed, setSpeciesBreed] = useState(initial?.speciesBreed ?? "");
  const [sex, setSex] = useState<Sex>(initial?.sex ?? "mascul");
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? "");
  const [microchip, setMicrochip] = useState(initial?.microchip ?? "");
  const [trackHeat, setTrackHeat] = useState(initial?.trackHeat ?? false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        speciesBreed: speciesBreed.trim() || undefined,
        sex,
        birthDate: birthDate || undefined,
        microchip: microchip.trim() || undefined,
        trackHeat: sex === "femela" ? trackHeat : false,
      };
      if (initial) {
        await updateExternal({ dogId: initial._id, ...payload });
        toast.success("Datele au fost salvate.");
      } else {
        await createExternal(payload);
        toast.success("Animalul a fost adăugat în contul tău.");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{initial ? `Editează ${initial.name}` : "Adaugă un animal propriu"}</DialogTitle>
          <DialogDescription>
            Poți monitoriza cântăririle, vaccinurile, deparazitările și primi notificări pe email.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) void submit();
          }}
        >
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="ext-name">Nume *</FieldLabel>
              <Input
                id="ext-name"
                value={name}
                placeholder="Rex, Luna, Sasha..."
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ext-species">Specie / Rasă (opțional)</FieldLabel>
              <Input
                id="ext-species"
                value={speciesBreed}
                placeholder="Câine, Pisică, Golden Retriever..."
                onChange={(e) => setSpeciesBreed(e.target.value)}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="ext-sex">Sex</FieldLabel>
                <NativeSelect id="ext-sex" value={sex} onChange={(e) => setSex(e.target.value as Sex)}>
                  <NativeSelectOption value="mascul">Mascul</NativeSelectOption>
                  <NativeSelectOption value="femela">Femelă</NativeSelectOption>
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="ext-birth">Dată naștere (opțional)</FieldLabel>
                <Input id="ext-birth" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="ext-chip">Microcip (opțional)</FieldLabel>
              <Input id="ext-chip" value={microchip} onChange={(e) => setMicrochip(e.target.value)} />
            </Field>
            {sex === "femela" ? (
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={trackHeat} onCheckedChange={(v) => setTrackHeat(v === true)} />
                Monitorizează căldurile (pentru femele nesterilizate)
              </label>
            ) : null}
            <Button type="submit" disabled={!name.trim() || busy}>
              {busy ? <Spinner /> : null}
              {initial ? "Salvează" : "Adaugă"}
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}

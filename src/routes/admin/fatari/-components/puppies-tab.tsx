import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { Mail, MapPin, Phone, Plus, User } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import type { Sex } from "@/convex/shared/validators.ts";
import CollarDot from "@/components/dog/collar-dot.tsx";
import DogAvatar from "@/components/dog/dog-avatar.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { errorMessage } from "@/lib/format.ts";
import { DOG_STATUS_LABEL, DOG_STATUS_TONE, SEX_LABEL } from "@/lib/labels.ts";
import type { LitterDetail } from "./types.ts";

function AddPuppyDialog({ litter, open, onOpenChange }: { litter: LitterDetail; open: boolean; onOpenChange: (o: boolean) => void }) {
  const addPuppy = useMutation(api.admin.litters.addPuppy);
  const [name, setName] = useState("");
  const [sex, setSex] = useState<Sex>("mascul");
  const [collar, setCollar] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await addPuppy({
        litterId: litter._id,
        name,
        sex,
        collar: collar ? (collar as Id<"collarColors">) : undefined,
      });
      setName("");
      setCollar("");
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, "Puiul nu a putut fi adăugat."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adaugă pui în {litter.name}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="p-name">Nume</FieldLabel>
              <Input id="p-name" value={name} placeholder="Verde" onChange={(e) => setName(e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="p-sex">Sex</FieldLabel>
                <NativeSelect id="p-sex" className="w-full" value={sex} onChange={(e) => setSex(e.target.value === "femela" ? "femela" : "mascul")}>
                  <NativeSelectOption value="mascul">Mascul</NativeSelectOption>
                  <NativeSelectOption value="femela">Femelă</NativeSelectOption>
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="p-collar">Zgardă</FieldLabel>
                <NativeSelect id="p-collar" className="w-full" value={collar} onChange={(e) => setCollar(e.target.value)}>
                  <NativeSelectOption value="">Fără</NativeSelectOption>
                  {litter.collars.map((c) => (
                    <NativeSelectOption key={c._id} value={c._id}>
                      {c.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <p className="text-xs text-muted-foreground">Data nașterii, părinții și prețul se preiau de la fătare.</p>
            <Button type="submit" disabled={!name.trim() || busy}>
              Adaugă puiul
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type Puppy = LitterDetail["puppies"][number];
type SelectedOwner = { puppyName: string; owner: NonNullable<Puppy["ownerInfo"]> };

function OwnerDetailsDialog({
  selected,
  onOpenChange,
}: {
  selected: SelectedOwner | null;
  onOpenChange: (o: boolean) => void;
}) {
  const owner = selected?.owner;
  return (
    <Dialog open={selected !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{owner?.name ?? "Proprietar"}</DialogTitle>
        </DialogHeader>
        {owner ? (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Pui alocat: <span className="font-medium text-foreground">{selected.puppyName}</span>
            </p>
            <div className="space-y-2 rounded-xl border bg-muted/30 p-3 text-sm">
              {owner.email ? (
                <a href={`mailto:${owner.email}`} className="flex items-center gap-2 text-foreground hover:underline">
                  <Mail className="size-4 text-muted-foreground" aria-hidden />
                  <span>{owner.email}</span>
                </a>
              ) : null}
              {owner.phone ? (
                <a href={`tel:${owner.phone}`} className="flex items-center gap-2 text-foreground hover:underline">
                  <Phone className="size-4 text-muted-foreground" aria-hidden />
                  <span>{owner.phone}</span>
                </a>
              ) : null}
              {owner.city ? (
                <div className="flex items-start gap-2 text-muted-foreground">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{owner.city}</span>
                </div>
              ) : null}
              {!owner.email && !owner.phone && !owner.city ? (
                <p className="text-muted-foreground">Fără date de contact completate.</p>
              ) : null}
            </div>
            <div className="flex justify-end">
              {owner.kind === "user" ? (
                <Button
                  render={<Link to="/admin/proprietari" search={{ q: owner.email ?? owner.name }} />}
                  nativeButton={false}
                >
                  Vezi în Proprietari
                </Button>
              ) : (
                <Button render={<Link to="/admin/lista-asteptare" />} nativeButton={false}>
                  Vezi în Rezervări
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export default function PuppiesTab({ litter }: { litter: LitterDetail }) {
  const [open, setOpen] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState<SelectedOwner | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex justify-center sm:justify-end">
        <Button onClick={() => setOpen(true)}>
          <Plus aria-hidden />
          Adaugă pui
        </Button>
      </div>
      {litter.puppies.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Niciun pui încă. Adaugă-i manual sau importă un fișier de cântăriri.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {litter.puppies.map((p) => (
            <li key={p._id} className="flex flex-col rounded-2xl border bg-card transition-colors hover:border-primary/40">
              <Link
                to="/admin/caini/$dogId"
                params={{ dogId: p._id }}
                className="flex cursor-pointer items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-accent/40"
              >
                <DogAvatar url={p.photoUrl} name={p.name} />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="flex items-center gap-1.5 truncate font-medium">
                    {p.collar ? <CollarDot hex={p.collar.hex} label={p.collar.label} /> : null}
                    <span className="truncate">{dogDisplayName(p)}</span>
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <StatusBadge tone="neutral">{SEX_LABEL[p.sex]}</StatusBadge>
                    <StatusBadge tone={DOG_STATUS_TONE[p.status]}>{DOG_STATUS_LABEL[p.status]}</StatusBadge>
                  </div>
                </div>
              </Link>
              {p.ownerInfo ? (
                <button
                  type="button"
                  onClick={() => setSelectedOwner({ puppyName: dogDisplayName(p), owner: p.ownerInfo! })}
                  className="flex w-full cursor-pointer items-center gap-1.5 border-t border-dashed px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground"
                >
                  <User className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{p.ownerInfo.name}</span>
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <AddPuppyDialog litter={litter} open={open} onOpenChange={setOpen} />
      <OwnerDetailsDialog selected={selectedOwner} onOpenChange={(o) => !o && setSelectedOwner(null)} />
    </div>
  );
}

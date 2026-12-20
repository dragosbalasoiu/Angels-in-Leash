import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import type { DogKind, DogStatus, Sex } from "@/convex/shared/validators.ts";
import { Button } from "@/components/ui/button.tsx";
import { FieldGroup } from "@/components/ui/field.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { errorMessage } from "@/lib/format.ts";
import {
  BREEDER_STATUSES,
  DOG_STATUS_LABEL,
  PUPPY_STATUSES,
  SEX_LABEL,
} from "@/lib/labels.ts";
import { CheckboxField, SelectField, TextAreaField, TextField } from "./form-fields.tsx";

const leiField = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d+(?:[.,]\d{1,2})?$/.test(v), "Introdu o sumă în lei.");

const schema = z.object({
  name: z.string().trim().min(1, "Numele oficial este obligatoriu."),
  callName: z.string(),
  sex: z.enum(["mascul", "femela"]),
  status: z.enum(["activ", "retras", "disponibil", "rezervat", "vandut"]),
  birthDate: z.string(),
  color: z.string(),
  registrationNo: z.string(),
  microchip: z.string(),
  titles: z.string(),
  healthTests: z.string(),
  bio: z.string(),
  price: leiField,
  isPublic: z.boolean(),
  owner: z.string(),
  sire: z.string(),
  dam: z.string(),
  sireName: z.string(),
  damName: z.string(),
  collar: z.string(),
  breedId: z.string(),
});

export type DogFormValues = z.infer<typeof schema>;

export type DogFormInitial = {
  name: string;
  callName: string | null;
  sex: Sex;
  status: DogStatus;
  birthDate: string | null;
  color: string | null;
  registrationNo: string | null;
  microchip: string | null;
  titles: string | null;
  healthTests?: string | null;
  bio: string | null;
  price: number | null;
  isPublic: boolean;
  owner: Id<"users"> | null;
  sire: Id<"dogs"> | null;
  dam: Id<"dogs"> | null;
  sireName: string | null;
  damName: string | null;
  collar: { _id: Id<"collarColors"> } | null;
  breedId?: Id<"breeds"> | null;
};

function toValues(d: DogFormInitial | undefined, kind: DogKind): DogFormValues {
  return {
    name: d?.name ?? "",
    callName: d?.callName ?? "",
    sex: d?.sex ?? "femela",
    status: d?.status ?? (kind === "pui" ? "disponibil" : "activ"),
    birthDate: d?.birthDate ?? "",
    color: d?.color ?? "",
    registrationNo: d?.registrationNo ?? "",
    microchip: d?.microchip ?? "",
    titles: d?.titles ?? "",
    healthTests: d?.healthTests ?? "",
    bio: d?.bio ?? "",
    price: d?.price ? String(d.price / 100) : "",
    isPublic: d?.isPublic ?? kind === "reproducator",
    owner: d?.owner ?? "",
    sire: d?.sire ?? "",
    dam: d?.dam ?? "",
    sireName: d?.sireName ?? "",
    damName: d?.damName ?? "",
    collar: d?.collar?._id ?? "",
    breedId: d?.breedId ?? "",
  };
}

const opt = (s: string) => (s.trim() === "" ? undefined : s.trim());

/** Creates a breeding dog, or edits any dog (breeding dog or puppy). */
export default function DogForm({
  kind,
  dogId,
  initial,
  collars,
  onDone,
}: {
  kind: DogKind;
  dogId?: Id<"dogs">;
  initial?: DogFormInitial;
  collars?: Array<{ _id: Id<"collarColors">; label: string }>;
  onDone: (id: Id<"dogs">) => void;
}) {
  const options = useQuery(api.admin.dogs.pickerOptions);
  const create = useMutation(api.admin.dogs.create);
  const update = useMutation(api.admin.dogs.update);
  const form = useForm<DogFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toValues(initial, kind),
  });
  const [sire, dam] = useWatch({ control: form.control, name: ["sire", "dam"] });
  const { isSubmitting } = form.formState;

  const onSubmit = async (values: DogFormValues) => {
    const payload = {
      name: values.name,
      callName: opt(values.callName),
      sex: values.sex,
      status: values.status,
      birthDate: opt(values.birthDate),
      color: opt(values.color),
      registrationNo: opt(values.registrationNo),
      microchip: opt(values.microchip),
      titles: opt(values.titles),
      healthTests: opt(values.healthTests),
      bio: opt(values.bio),
      price: values.price ? Math.round(Number(values.price.replace(",", ".")) * 100) : undefined,
      isPublic: values.isPublic,
      owner: values.owner ? (values.owner as Id<"users">) : undefined,
      sire: values.sire ? (values.sire as Id<"dogs">) : undefined,
      dam: values.dam ? (values.dam as Id<"dogs">) : undefined,
      sireName: opt(values.sireName),
      damName: opt(values.damName),
      collar: values.collar ? (values.collar as Id<"collarColors">) : undefined,
      breedId: values.breedId
        ? (values.breedId as Id<"breeds">)
        : options?.breeds.length === 1
          ? options.breeds[0]._id
          : undefined,
    };
    try {
      if (dogId) {
        await update({ dogId, ...payload });
        toast.success("Modificările au fost salvate.");
        onDone(dogId);
      } else {
        const id = await create({ ...payload, kind });
        toast.success("Câinele a fost adăugat.");
        onDone(id);
      }
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    }
  };

  const statuses = (kind === "pui" ? PUPPY_STATUSES : BREEDER_STATUSES).map((s) => ({
    value: s,
    label: DOG_STATUS_LABEL[s],
  }));
  const parentOptions = (list: Array<{ _id: string; name: string; callName: string | null }>) =>
    list.filter((d) => d._id !== dogId).map((d) => ({ value: d._id, label: dogDisplayName(d) }));

  const { control } = form;
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField control={control} name="name" label="Nume oficial (pedigree)" placeholder="Nume oficial din pedigree" />
          <TextField control={control} name="callName" label="Nume de alint" placeholder="Luna" />
          {(options?.breeds.length ?? 0) > 1 ? (
            <SelectField
              control={control}
              name="breedId"
              label="Rasă"
              emptyLabel="Selectează rasa"
              options={(options?.breeds ?? []).map((b) => ({ value: b._id, label: b.name }))}
            />
          ) : null}
          <SelectField
            control={control}
            name="sex"
            label="Sex"
            options={(["femela", "mascul"] as const).map((s) => ({ value: s, label: SEX_LABEL[s] }))}
          />
          <SelectField control={control} name="status" label="Status" options={statuses} />
          <TextField control={control} name="birthDate" label="Data nașterii" type="date" />
          <TextField control={control} name="color" label="Culoare" placeholder="Negru" />
          <TextField control={control} name="registrationNo" label="Nr. înregistrare" mono placeholder="COR A 1312-20/CRCO" />
          <TextField control={control} name="microchip" label="Microcip" mono inputMode="numeric" placeholder="642099300014298" />
          {kind === "pui" ? (
            <TextField control={control} name="price" label="Preț (lei)" mono inputMode="decimal" placeholder="3000" />
          ) : (
            <>
              <TextField control={control} name="titles" label="Titluri" placeholder="CAC, Junior Champion" />
              <TextField control={control} name="healthTests" label="Teste de sănătate" placeholder="HD-A, ED-0, ECVO Clear, PRA1/2 Clear" />
            </>
          )}
          {collars && collars.length > 0 ? (
            <SelectField
              control={control}
              name="collar"
              label="Culoare zgardă"
              emptyLabel="Fără zgardă"
              options={collars.map((c) => ({ value: c._id, label: c.label }))}
            />
          ) : null}
          <SelectField
            control={control}
            name="owner"
            label="Proprietar"
            emptyLabel={kind === "pui" ? "Încă la canisă" : "Canisa"}
            options={(options?.owners ?? []).map((o) => ({ value: o._id, label: o.email ? `${o.name} (${o.email})` : o.name }))}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-3">
            <SelectField
              control={control}
              name="sire"
              label="Tată"
              emptyLabel="Extern / necunoscut"
              options={parentOptions(options?.sires ?? [])}
            />
            {!sire ? <TextField control={control} name="sireName" label="Nume tată (extern)" placeholder="Tătaru" /> : null}
          </div>
          <div className="space-y-3">
            <SelectField
              control={control}
              name="dam"
              label="Mamă"
              emptyLabel="Externă / necunoscută"
              options={parentOptions(options?.dams ?? [])}
            />
            {!dam ? <TextField control={control} name="damName" label="Nume mamă (externă)" placeholder="Braica" /> : null}
          </div>
        </div>

        <TextAreaField control={control} name="bio" label="Descriere" rows={5} placeholder="Câteva rânduri despre caracterul câinelui." />
        <CheckboxField
          control={control}
          name="isPublic"
          label="Vizibil pe site-ul public"
          description={kind === "reproducator" ? "Apare la „Câinii noștri”." : undefined}
        />
        <Button type="submit" disabled={isSubmitting} className="sm:w-fit sm:px-6">
          {isSubmitting ? <Spinner /> : null}
          {dogId ? "Salvează" : "Adaugă câinele"}
        </Button>
      </FieldGroup>
    </form>
  );
}

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import type { LitterStatus } from "@/convex/shared/validators.ts";
import { addDays } from "@/convex/shared/weights.ts";
import { Button } from "@/components/ui/button.tsx";
import { FieldGroup } from "@/components/ui/field.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { errorMessage, formatDate, todayIso } from "@/lib/format.ts";
import { LITTER_STATUS_LABEL, LITTER_STATUSES } from "@/lib/labels.ts";
import { CheckboxField, SelectField, TextAreaField, TextField } from "./form-fields.tsx";

const GESTATION_DAYS = 63;

const count = z.string().trim().refine((v) => v === "" || /^\d{1,2}$/.test(v), "Introdu un număr.");

const schema = z.object({
  name: z.string().trim().min(1, "Numele fătării este obligatoriu."),
  status: z.enum(["planificata", "confirmata", "nascuta", "finalizata"]),
  sire: z.string(),
  dam: z.string(),
  sireName: z.string(),
  damName: z.string(),
  matingDate: z.string(),
  expectedDate: z.string(),
  birthDate: z.string(),
  males: count,
  females: count,
  price: z.string().trim().refine((v) => v === "" || /^\d+(?:[.,]\d{1,2})?$/.test(v), "Introdu o sumă în lei."),
  description: z.string(),
  isPublic: z.boolean(),
  acceptingReservations: z.boolean(),
  breedId: z.string(),
});

type Values = z.infer<typeof schema>;

export type LitterFormInitial = {
  name: string;
  status: LitterStatus;
  sire: Id<"dogs"> | null;
  dam: Id<"dogs"> | null;
  sireName: string | null;
  damName: string | null;
  matingDate: string | null;
  expectedDate: string | null;
  birthDate: string | null;
  plannedMales: number | null;
  plannedFemales: number | null;
  price: number | null;
  description: string | null;
  isPublic: boolean;
  acceptingReservations: boolean;
  breedId?: Id<"breeds"> | null;
};

/** Weeks and days left until a date, e.g. "în 3 săptămâni și 2 zile". */
function weeksUntil(date: string): string {
  const days = Math.round((Date.parse(date) - Date.parse(todayIso())) / 86_400_000);
  if (days < 0) return `acum ${Math.abs(days)} zile`;
  const w = Math.floor(days / 7);
  const d = days % 7;
  const parts = [w ? `${w} ${w === 1 ? "săptămână" : "săptămâni"}` : "", d ? `${d} ${d === 1 ? "zi" : "zile"}` : ""].filter(Boolean);
  return parts.length ? `peste ${parts.join(" și ")}` : "astăzi";
}

const opt = (s: string) => (s.trim() === "" ? undefined : s.trim());
const optNum = (s: string) => (s.trim() === "" ? undefined : Number(s));

export default function LitterForm({
  litterId,
  initial,
  onDone,
}: {
  litterId?: Id<"litters">;
  initial?: LitterFormInitial;
  onDone: (id: Id<"litters">) => void;
}) {
  const options = useQuery(api.admin.dogs.pickerOptions);
  const create = useMutation(api.admin.litters.create);
  const update = useMutation(api.admin.litters.update);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? "",
      status: initial?.status ?? "planificata",
      sire: initial?.sire ?? "",
      dam: initial?.dam ?? "",
      sireName: initial?.sireName ?? "",
      damName: initial?.damName ?? "",
      matingDate: initial?.matingDate ?? "",
      expectedDate: initial?.expectedDate ?? "",
      birthDate: initial?.birthDate ?? "",
      males: initial?.plannedMales != null ? String(initial.plannedMales) : "",
      females: initial?.plannedFemales != null ? String(initial.plannedFemales) : "",
      price: initial?.price ? String(initial.price / 100) : "",
      description: initial?.description ?? "",
      isPublic: initial?.isPublic ?? false,
      acceptingReservations: initial?.acceptingReservations ?? false,
      breedId: initial?.breedId ?? "",
    },
  });
  const { control } = form;
  const [sire, dam, matingDate, expectedDate] = useWatch({
    control,
    name: ["sire", "dam", "matingDate", "expectedDate"],
  });

  const onSubmit = async (v: Values) => {
    const payload = {
      name: v.name,
      status: v.status,
      sire: v.sire ? (v.sire as Id<"dogs">) : undefined,
      dam: v.dam ? (v.dam as Id<"dogs">) : undefined,
      sireName: opt(v.sireName),
      damName: opt(v.damName),
      matingDate: opt(v.matingDate),
      expectedDate: opt(v.expectedDate),
      birthDate: opt(v.birthDate),
      males: optNum(v.males),
      females: optNum(v.females),
      price: v.price ? Math.round(Number(v.price.replace(",", ".")) * 100) : undefined,
      description: opt(v.description),
      isPublic: v.isPublic,
      acceptingReservations: v.acceptingReservations,
      breedId: v.breedId
        ? (v.breedId as Id<"breeds">)
        : options?.breeds.length === 1
          ? options.breeds[0]._id
          : undefined,
    };
    try {
      if (litterId) {
        await update({ litterId, ...payload });
        toast.success("Fătarea a fost salvată.");
        onDone(litterId);
      } else {
        const id = await create(payload);
        toast.success("Fătarea a fost creată.");
        onDone(id);
      }
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    }
  };

  const dogOptions = (list: Array<{ _id: string; name: string; callName: string | null }>) =>
    list.map((d) => ({ value: d._id, label: dogDisplayName(d) }));
  const suggestedDue = /^\d{4}-\d{2}-\d{2}$/.test(matingDate) ? addDays(matingDate, GESTATION_DAYS) : null;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField control={control} name="name" label="Nume" placeholder="G - 2027" />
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
            name="status"
            label="Status"
            options={LITTER_STATUSES.map((s) => ({ value: s, label: LITTER_STATUS_LABEL[s] }))}
          />
          <div className="space-y-3">
            <SelectField control={control} name="sire" label="Tată" emptyLabel="Extern" options={dogOptions(options?.sires ?? [])} />
            {!sire ? <TextField control={control} name="sireName" label="Nume tată (extern)" /> : null}
          </div>
          <div className="space-y-3">
            <SelectField control={control} name="dam" label="Mamă" emptyLabel="Externă" options={dogOptions(options?.dams ?? [])} />
            {!dam ? <TextField control={control} name="damName" label="Nume mamă (externă)" /> : null}
          </div>
          <TextField control={control} name="matingDate" label="Data montei" type="date" />
          <TextField
            control={control}
            name="expectedDate"
            label="Data estimată a fătării"
            type="date"
            description={
              expectedDate && /^\d{4}-\d{2}-\d{2}$/.test(expectedDate) ? (
                weeksUntil(expectedDate)
              ) : suggestedDue ? (
                <button
                  type="button"
                  className="cursor-pointer text-primary underline underline-offset-2"
                  onClick={() => form.setValue("expectedDate", suggestedDue)}
                >
                  Folosește {formatDate(suggestedDue)} (63 de zile)
                </button>
              ) : undefined
            }
          />
          <TextField control={control} name="birthDate" label="Data fătării" type="date" />
          <TextField control={control} name="price" label="Preț implicit pe pui (lei)" mono inputMode="decimal" placeholder="3000" />
          <TextField control={control} name="males" label="Masculi (anunțați)" mono inputMode="numeric" />
          <TextField control={control} name="females" label="Femele (anunțate)" mono inputMode="numeric" />
        </div>
        <TextAreaField control={control} name="description" label="Descriere publică" rows={3} placeholder="Fătarea este estimată pentru luna mai 2027." />
        <div className="space-y-3">
          <CheckboxField control={control} name="isPublic" label="Vizibilă pe site-ul public" />
          <CheckboxField control={control} name="acceptingReservations" label="Acceptă rezervări" />
        </div>
        <Button type="submit" disabled={form.formState.isSubmitting} className="sm:w-fit sm:px-6">
          {form.formState.isSubmitting ? <Spinner /> : null}
          {litterId ? "Salvează" : "Creează fătarea"}
        </Button>
      </FieldGroup>
    </form>
  );
}

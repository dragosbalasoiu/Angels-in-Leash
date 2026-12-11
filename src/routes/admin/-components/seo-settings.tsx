import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ImagePlus, Trash2 } from "lucide-react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import { applyTitleTemplate, DAY_CODES, FIXED_SEO_KEYS, FIXED_SEO_PAGES, SEO_LIMITS, type DayCode, type FixedSeoKey } from "@/convex/shared/seo.ts";
import SettingsCard from "@/components/account/settings-card.tsx";
import { CheckboxField, TextAreaField, TextField } from "@/components/admin/form-fields.tsx";
import { GooglePreview } from "@/components/admin/seo-preview.tsx";
import { Button } from "@/components/ui/button.tsx";
import { FieldGroup } from "@/components/ui/field.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

type Seo = FunctionReturnType<typeof api.admin.seo.get>;

const DAY_LABEL: Record<DayCode, string> = { Mo: "Lu", Tu: "Ma", We: "Mi", Th: "Jo", Fr: "Vi", Sa: "Sâ", Su: "Du" };
const time = z.string().refine((v) => v === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Scrie ora ca 09:00.");
const fixedSchema = z.object({
  title: z.string().trim().max(SEO_LIMITS.titleMax),
  description: z.string().trim().max(SEO_LIMITS.descriptionMax),
});

const schema = z
  .object({
    titleTemplate: z
      .string()
      .trim()
      .max(120)
      .refine((v) => v === "" || v.includes("{titlu}"), "Modelul trebuie să conțină {titlu}."),
    defaultDescription: z.string().trim().max(SEO_LIMITS.descriptionMax),
    googleVerification: z.string().trim().max(300),
    street: z.string().trim().max(200),
    locality: z.string().trim().max(80),
    region: z.string().trim().max(80),
    postalCode: z.string().trim().max(12),
    country: z.string().trim().regex(/^[A-Za-z]{2}$/, "Două litere, de exemplu RO."),
    areaServed: z.string().trim().max(200),
    byAppointment: z.boolean(),
    days: z.array(z.enum(DAY_CODES)),
    opens: time,
    closes: time,
    blog: fixedSchema,
    waitlist: fixedSchema,
    compat: fixedSchema,
  })
  .superRefine((v, ctx) => {
    if (v.byAppointment) return;
    if (v.days.length === 0) ctx.addIssue({ code: "custom", path: ["days"], message: "Alege cel puțin o zi." });
    if (!v.opens) ctx.addIssue({ code: "custom", path: ["opens"], message: "Ora de deschidere lipsește." });
    if (!v.closes) ctx.addIssue({ code: "custom", path: ["closes"], message: "Ora de închidere lipsește." });
    if (v.opens && v.closes && v.opens >= v.closes) ctx.addIssue({ code: "custom", path: ["closes"], message: "Trebuie să fie după deschidere." });
  });
type Values = z.infer<typeof schema>;

function toValues(s: Seo): Values {
  return {
    titleTemplate: s.titleTemplate,
    defaultDescription: s.defaultDescription,
    googleVerification: s.googleVerification,
    ...s.address,
    areaServed: s.areaServed,
    ...s.hours,
    blog: s.fixedPages.blog,
    waitlist: s.fixedPages.waitlist,
    compat: s.fixedPages.compat,
  };
}

function ShareImageCard({ url, fallbackUrl }: { url: string | null; fallbackUrl: string | null }) {
  const setImage = useMutation(api.admin.seo.setShareImage);
  const upload = useUpload();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const shown = url ?? fallbackUrl;

  const run = async (file: File | null) => {
    setBusy(true);
    try {
      await setImage({ image: file ? await upload(file) : null });
      toast.success(file ? "Imaginea a fost salvată." : "Imaginea a fost eliminată.");
    } catch (error) {
      toast.error(errorMessage(error, "Imaginea nu a putut fi salvată."));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <SettingsCard
      title="Imagine implicită la distribuire"
      description="Apare când cineva trimite un link spre site pe Facebook sau WhatsApp și pagina nu are o imagine proprie. Ideal 1200 × 630."
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex aspect-[1.91/1] w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted sm:w-56">
          {shown ? <img src={shown} alt="Imaginea de distribuire" className="size-full object-cover" /> : <span className="text-xs text-muted-foreground">Fără imagine</span>}
        </div>
        <div className="space-y-2">
          {!url && fallbackUrl ? <p className="text-xs text-muted-foreground">Acum se folosește coperta canisei.</p> : null}
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void run(file);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? <Spinner /> : <ImagePlus aria-hidden />}
              {url ? "Schimbă" : "Încarcă"}
            </Button>
            {url ? (
              <Button type="button" size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => void run(null)}>
                <Trash2 aria-hidden />
                Elimină
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </SettingsCard>
  );
}

function DaysPicker({ control, onToggle }: { control: Control<Values>; onToggle: (day: DayCode) => void }) {
  const days = useWatch({ control, name: "days" });
  return (
    <div className="flex flex-wrap gap-1.5">
      {DAY_CODES.map((d) => {
        const on = days.includes(d);
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(d)}
            className={cn(
              "cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
              on ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {DAY_LABEL[d]}
          </button>
        );
      })}
    </div>
  );
}

function TitlePreview({ control, kennelName, description }: { control: Control<Values>; kennelName: string; description: string }) {
  const template = useWatch({ control, name: "titleTemplate" });
  const fallback = useWatch({ control, name: "defaultDescription" });
  return (
    <GooglePreview title={applyTitleTemplate(template, "Contact", kennelName)} description={description || fallback} path="/contact" />
  );
}

function FixedPageFields({ control, k, kennelName }: { control: Control<Values>; k: FixedSeoKey; kennelName: string }) {
  const def = FIXED_SEO_PAGES[k];
  const template = useWatch({ control, name: "titleTemplate" });
  return (
    <div className="space-y-3 py-4 first:pt-0 last:pb-0">
      <p className="text-sm font-medium">
        {def.label} <span className="font-mono text-xs font-normal text-muted-foreground">{def.path}</span>
      </p>
      <TextField control={control} name={`${k}.title`} label="Titlu în Google" placeholder={applyTitleTemplate(template, def.title.ro, kennelName)} />
      <TextAreaField control={control} name={`${k}.description`} label="Descriere în Google" rows={2} placeholder={def.description.ro} />
    </div>
  );
}

export default function SeoSettings({ seo }: { seo: Seo }) {
  const save = useMutation(api.admin.seo.save);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(seo) });
  const { control } = form;
  const byAppointment = useWatch({ control, name: "byAppointment" });

  const toggleDay = (day: DayCode) => {
    const days = form.getValues("days");
    form.setValue("days", days.includes(day) ? days.filter((d) => d !== day) : [...days, day], { shouldDirty: true, shouldValidate: true });
  };

  const onSubmit = async (v: Values) => {
    try {
      await save({
        titleTemplate: v.titleTemplate,
        defaultDescription: v.defaultDescription,
        googleVerification: v.googleVerification,
        address: { street: v.street, locality: v.locality, region: v.region, postalCode: v.postalCode, country: v.country },
        areaServed: v.areaServed,
        hours: { byAppointment: v.byAppointment, days: v.days, opens: v.opens, closes: v.closes },
        fixedPages: { blog: v.blog, waitlist: v.waitlist, compat: v.compat },
      });
      form.reset(v);
      toast.success("Setările SEO au fost salvate. Engleza se traduce automat.");
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    }
  };

  return (
    <div className="space-y-4">
      <ShareImageCard url={seo.shareImageUrl} fallbackUrl={seo.coverUrl} />
      <form noValidate className="space-y-4" onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}>
        <SettingsCard title="Titluri și descrieri" description="Valorile de bază pentru toate paginile. Fiecare pagină le poate schimba din panoul ei SEO.">
          <FieldGroup className="gap-4">
            <TitlePreview control={control} kennelName={seo.kennelName} description="" />
            <TextField
              control={control}
              name="titleTemplate"
              label="Modelul titlului"
              placeholder="{titlu} | {canisa}"
              mono
              description="{titlu} = numele paginii, {canisa} = numele canisei. Exemplu: {titlu} | {canisa}"
            />
            <TextAreaField
              control={control}
              name="defaultDescription"
              label="Descrierea implicită"
              rows={3}
              placeholder={seo.tagline || "Canisă etică. Câini crescuți în familie, cu pedigree și teste de sănătate."}
              description="Folosită pe paginile fără descriere proprie."
            />
          </FieldGroup>
        </SettingsCard>

        <SettingsCard title="Pagini fără editor" description="Lasă gol ca să rămână textele de acum.">
          <div className="divide-y">
            {FIXED_SEO_KEYS.map((k) => (
              <FixedPageFields key={k} control={control} k={k} kennelName={seo.kennelName} />
            ))}
          </div>
        </SettingsCard>

        <SettingsCard
          title="Adresa canisei"
          description="Ajută Google să arate canisa în căutările locale și pe hartă. Strada poate rămâne goală dacă nu vrei să fie publică."
        >
          <FieldGroup className="gap-4">
            <TextField control={control} name="street" label="Strada și numărul" placeholder="Str. Principală 12" />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField control={control} name="locality" label="Localitatea" placeholder={seo.kennelCity || "Brașov"} />
              <TextField control={control} name="region" label="Județul" placeholder="Brașov" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField control={control} name="postalCode" label="Cod poștal" placeholder="827000" />
              <TextField control={control} name="country" label="Țara" placeholder="RO" mono />
            </div>
            <TextField
              control={control}
              name="areaServed"
              label="Zona deservită"
              placeholder="Toată România și Europa"
              description="Unde pot ajunge puii, în cuvintele tale."
            />
          </FieldGroup>
        </SettingsCard>

        <SettingsCard title="Program de vizită">
          <FieldGroup className="gap-4">
            <CheckboxField control={control} name="byAppointment" label="Doar cu programare" description="Nu afișăm un program fix." />
            {byAppointment ? null : (
              <>
                <DaysPicker control={control} onToggle={toggleDay} />
                {form.formState.errors.days ? <p className="text-sm text-destructive">{form.formState.errors.days.message}</p> : null}
                <div className="grid grid-cols-2 gap-4">
                  <TextField control={control} name="opens" label="De la" placeholder="10:00" mono />
                  <TextField control={control} name="closes" label="Până la" placeholder="18:00" mono />
                </div>
              </>
            )}
          </FieldGroup>
        </SettingsCard>

        <SettingsCard title="Google Search Console" description="Dovedește că site-ul e al tău, ca să vezi în Google ce căutări îți aduc vizitatori.">
          <TextField
            control={control}
            name="googleVerification"
            label="Cod de verificare"
            mono
            placeholder="ab12Cd34Ef56…"
            description='În Search Console alege „Etichetă HTML” și lipește aici codul sau toată eticheta.'
          />
        </SettingsCard>

        <div className="sticky bottom-4 z-10 flex justify-center">
          <Button type="submit" size="lg" className="shadow-lg" disabled={form.formState.isSubmitting || !form.formState.isDirty}>
            {form.formState.isSubmitting ? <Spinner /> : null}
            Salvează setările SEO
          </Button>
        </div>
      </form>
    </div>
  );
}

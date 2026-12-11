import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ShieldCheck, UserMinus } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import SettingsCard from "@/components/account/settings-card.tsx";
import AdminHeader from "@/components/admin/admin-header.tsx";
import { TextAreaField, TextField } from "@/components/admin/form-fields.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { FieldGroup } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { errorMessage } from "@/lib/format.ts";
import BrandImages from "./-components/brand-images.tsx";
import PlanSettings from "./-components/plan-settings.tsx";
import SeoSettings from "./-components/seo-settings.tsx";
import ThemeSettings from "./-components/theme-settings.tsx";

export const Route = createFileRoute("/admin/setari")({
  validateSearch: z.object({
    tab: z.enum(["canisa", "tema", "pachet", "seo"]).optional().catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Setări" }] }),
  component: Page,
});

const SHOW_PLAN_EDITOR = import.meta.env.VITE_ENABLE_PLAN_EDITOR === "true";

type Settings = NonNullable<FunctionReturnType<typeof api.admin.settings.get>>;

const httpsUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https:\/\/\S+\.\S+/.test(v), "Linkul trebuie să înceapă cu https://");
const optionalEmail = z
  .string()
  .trim()
  .refine((v) => v === "" || z.string().email().safeParse(v).success, "Adresa de email nu este validă.");

const schema = z.object({
  name: z.string().trim().min(1, "Numele canisei este obligatoriu.").max(120),
  breed: z.string().trim().max(120),
  tagline: z.string().trim().max(200),
  about: z.string().trim().max(5000),
  city: z.string().trim().max(80),
  email: optionalEmail,
  phone: z.string().trim().max(40),
  facebook: httpsUrl,
  instagram: httpsUrl,
  youtube: httpsUrl,
  tiktok: httpsUrl,
  gaId: z
    .string()
    .trim()
    .refine((v) => v === "" || /^G-[A-Z0-9]{4,16}$/i.test(v), "Codul arată ca G-XXXXXXXXXX."),
  emailFrom: optionalEmail,
});
type Values = z.infer<typeof schema>;

const SOCIALS = [
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/canisa" },
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/canisa" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@canisa" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@canisa" },
] as const;

function toValues(s: Settings | null): Values {
  return {
    name: s?.name ?? "",
    breed: s?.breed ?? "",
    tagline: s?.tagline ?? "",
    about: s?.about ?? "",
    city: s?.city ?? "",
    email: s?.email ?? "",
    phone: s?.phone ?? "",
    facebook: s?.socials.facebook ?? "",
    instagram: s?.socials.instagram ?? "",
    youtube: s?.socials.youtube ?? "",
    tiktok: s?.socials.tiktok ?? "",
    gaId: s?.gaId ?? "",
    emailFrom: s?.emailFrom ?? "",
  };
}

const blank = (v: string) => v || undefined;

function SettingsForm({ settings }: { settings: Settings | null }) {
  const save = useMutation(api.admin.settings.save);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(settings) });
  const { control } = form;

  const onSubmit = async (v: Values) => {
    try {
      await save({
        name: v.name,
        breed: blank(v.breed),
        tagline: blank(v.tagline),
        about: blank(v.about),
        city: blank(v.city),
        email: blank(v.email),
        phone: blank(v.phone),
        socials: { facebook: v.facebook, instagram: v.instagram, youtube: v.youtube, tiktok: v.tiktok },
        gaId: blank(v.gaId),
        emailFrom: blank(v.emailFrom),
      });
      form.reset(v);
      toast.success("Setările au fost salvate.");
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    }
  };

  return (
    <form noValidate className="space-y-4" onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}>
      <SettingsCard title="Canisa" description="Numele și descrierea apar pe tot site-ul și în contracte.">
        <FieldGroup className="gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField control={control} name="name" label="Numele canisei" placeholder="Canisa Exemplu" />
            <TextField control={control} name="breed" label="Rasa principală (fallback)" placeholder="Rasa canisei" />
          </div>
          <TextField control={control} name="tagline" label="Slogan" placeholder="Câini crescuți responsabil pentru familii" />
          <TextAreaField control={control} name="about" label="Despre canisă" rows={6} />
        </FieldGroup>
      </SettingsCard>

      <SettingsCard title="Contact" description="Afișate în subsolul site-ului. Mesajele din formularul de contact ajung la acest email.">
        <FieldGroup className="gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField control={control} name="email" label="Email" type="email" placeholder="contact@canisa.ro" />
            <TextField control={control} name="phone" label="Telefon" type="tel" placeholder="0722 123 456" />
          </div>
          <TextField control={control} name="city" label="Localitate" placeholder="Brașov" />
        </FieldGroup>
      </SettingsCard>

      <SettingsCard title="Rețele sociale" description="Lasă gol ce nu folosești.">
        <FieldGroup className="gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {SOCIALS.map((s) => (
              <TextField key={s.key} control={control} name={s.key} label={s.label} placeholder={s.placeholder} />
            ))}
          </div>
        </FieldGroup>
      </SettingsCard>

      <SettingsCard title="Emailuri și statistici">
        <FieldGroup className="gap-4">
          <TextField
            control={control}
            name="emailFrom"
            label="Adresa de la care pleacă emailurile"
            type="email"
            placeholder="noreply@canisa.ro"
            description="Trebuie verificată în Resend (domeniul canisei). Fără ea, contractele și notificările nu se trimit pe email."
          />
          <TextField
            control={control}
            name="gaId"
            label="Google Analytics"
            placeholder="G-XXXXXXXXXX"
            mono
            description="Se încarcă doar după ce vizitatorul acceptă cookie-urile."
          />
        </FieldGroup>
      </SettingsCard>

      <div className="sticky bottom-4 z-10 flex justify-center">
        <Button type="submit" size="lg" className="shadow-lg" disabled={form.formState.isSubmitting || !form.formState.isDirty}>
          {form.formState.isSubmitting ? <Spinner /> : null}
          Salvează setările
        </Button>
      </div>
    </form>
  );
}

function AdminsCard() {
  const admins = useQuery(api.admin.settings.listAdmins);
  const promote = useMutation(api.admin.settings.promoteToAdmin);
  const demote = useMutation(api.admin.settings.demoteAdmin);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (!email.trim()) return;
    setBusy(true);
    try {
      await promote({ email: email.trim(), name: name.trim() || undefined });
      toast.success("Administrator adăugat.");
      setEmail("");
      setName("");
    } catch (error) {
      toast.error(errorMessage(error, "Nu am putut adăuga administratorul."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsCard
      title="Administratori"
      description="Utilizatorii cu rol de administrator au acces complet la panoul de administrare."
    >
      <div className="space-y-4">
        {admins === undefined ? (
          <Skeleton className="h-16 w-full" />
        ) : (
          <ul className="divide-y rounded-xl border">
            {admins.map((a) => (
              <li key={a._id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <ShieldCheck className="size-4 text-primary" aria-hidden />
                    <span>{a.name ?? a.email ?? "Administrator"}</span>
                    {a.isSelf ? <StatusBadge tone="ok">Tu</StatusBadge> : null}
                    {!a.hasAccount ? <StatusBadge tone="neutral">Nu s-a autentificat încă</StatusBadge> : null}
                  </p>
                  {a.email && a.name ? <p className="text-xs text-muted-foreground">{a.email}</p> : null}
                </div>
                {!a.isSelf ? (
                  <ConfirmAction
                    trigger={
                      <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive">
                        <UserMinus aria-hidden />
                        Retrage admin
                      </Button>
                    }
                    title="Retragi rolul de administrator?"
                    description={`„${a.name ?? a.email ?? "Utilizatorul"}” va deveni utilizator obișnuit (proprietar).`}
                    confirmLabel="Retrage rolul"
                    onConfirm={async () => {
                      try {
                        await demote({ userId: a._id });
                        toast.success("Rolul de admin a fost retras.");
                      } catch (error) {
                        toast.error(errorMessage(error, "Rolul nu a putut fi retras."));
                      }
                    }}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <Input
            type="email"
            placeholder="Email utilizator (existent sau nou)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            placeholder="Nume (opțional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sm:max-w-48"
          />
          <Button type="submit" variant="secondary" disabled={!email.trim() || busy}>
            {busy ? <Spinner /> : null}
            Adaugă admin
          </Button>
        </form>
      </div>
    </SettingsCard>
  );
}

function Page() {
  const { tab = "canisa" } = Route.useSearch();
  const settings = useQuery(api.admin.settings.get, tab !== "seo" ? {} : "skip");
  const seo = useQuery(api.admin.seo.get, tab === "seo" ? {} : "skip");
  const navigate = Route.useNavigate();
  return (
    <div className="mx-auto max-w-2xl">
      <AdminHeader title="Setări" description="Identitatea canisei, tema vizuală, pachetul și SEO." />
      <Tabs
        value={tab}
        onValueChange={(v: string) =>
          void navigate({
            search: { tab: v === "canisa" ? undefined : (v as "tema" | "pachet" | "seo") },
            replace: true,
          })
        }
      >
        <TabsList className="mb-6 flex-wrap">
          <TabsTrigger value="canisa">Canisa</TabsTrigger>
          <TabsTrigger value="tema">Temă</TabsTrigger>
          {SHOW_PLAN_EDITOR ? <TabsTrigger value="pachet">Pachet & Module</TabsTrigger> : null}
          <TabsTrigger value="seo">SEO</TabsTrigger>
        </TabsList>
      </Tabs>
      {tab === "seo" ? (
        seo === undefined ? (
          <div className="space-y-4">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        ) : (
          <SeoSettings seo={seo} />
        )
      ) : settings === undefined ? (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      ) : tab === "tema" ? (
        <ThemeSettings initial={settings?.theme ?? {
          preset: "moss-paper",
          primary: "#2f5d4a",
          accent: "#eaf3ee",
          background: "#faf8f3",
          foreground: "#1f2933",
          fontHeading: "dm-sans",
          fontBody: "dm-sans",
          radius: "soft",
          headerStyle: "sticky",
          footerStyle: "columns",
        }} disabled={settings === null} />
      ) : tab === "pachet" && SHOW_PLAN_EDITOR ? (
        <PlanSettings
          initialPlan={settings?.plan ?? "pro"}
          initialMaxBreeds={settings?.maxBreeds ?? 3}
          initialFeatures={settings?.features ?? {
            waitlist: true,
            compatQuiz: true,
            temperament: true,
            heatAndMating: true,
            puppyTracking: true,
            contracts: true,
            ownerPortal: true,
            finance: true,
            notifications: true,
            blog: true,
            translations: true,
          }}
          disabled={settings === null}
        />
      ) : (
        <div className="space-y-4">
          <BrandImages
            disabled={settings === null}
            urls={{ logo: settings?.logoUrl ?? null, favicon: settings?.faviconUrl ?? null, cover: settings?.coverUrl ?? null }}
          />
          <SettingsForm settings={settings} />
          <AdminsCard />
        </div>
      )}
    </div>
  );
}

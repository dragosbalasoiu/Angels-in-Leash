import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import type { FunctionReturnType } from "convex/server";
import { useMutation } from "convex/react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import type { Letter } from "@/convex/shared/match.ts";
import type { SexPref } from "@/convex/shared/validators.ts";
import LetterQuestion from "@/components/questionnaire/letter-question.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useAuth } from "@/hooks/use-auth.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import { errorMessage, formatDate } from "@/lib/format.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { SEX_PREF_LABEL } from "@/lib/labels.ts";
import { cn } from "@/lib/utils.ts";
import CustomQuestion from "./custom-question.tsx";

type FormData = FunctionReturnType<typeof api.waitlist.form>;

type Text = {
  nameError: string;
  emailError: string;
  phoneError: string;
  cityError: string;
  consentError: string;
  step: string;
  missingAnswers: string;
  submitError: string;
  receivedTitle: string;
  receivedBody: string;
  backHome: string;
  myReservations: string;
  yourDetails: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  cityPlaceholder: string;
  puppyTitle: string;
  desiredLitter: string;
  bornOn: string;
  expected: string;
  planned: string;
  free: string;
  anyLitter: string;
  generalList: string;
  sexPreference: string;
  aboutYou: string;
  aboutYouDescription: string;
  quizTitle: string;
  quizDescription: string;
  answers: string;
  messageLabel: string;
  messagePlaceholder: string;
  consentBefore: string;
  privacyPolicy: string;
  submit: string;
  sexPref: Record<SexPref, string>;
};

const TEXT = {
  ro: {
    nameError: "Scrie-ți numele.",
    emailError: "Adresa de email nu este validă.",
    phoneError: "Scrie un număr de telefon.",
    cityError: "Scrie localitatea.",
    consentError: "Este necesar acordul tău.",
    step: "Pasul",
    missingAnswers: "Mai ai câteva întrebări fără răspuns.",
    submitError: "Cererea nu a putut fi trimisă.",
    receivedTitle: "Am primit cererea ta",
    receivedBody:
      "Citim cu atenție fiecare răspuns și te contactăm personal. Dacă ai un cont, vezi starea rezervării în contul tău.",
    backHome: "Înapoi acasă",
    myReservations: "Rezervările mele",
    yourDetails: "Datele tale",
    fullName: "Nume și prenume",
    email: "Email",
    phone: "Telefon",
    city: "Localitate",
    cityPlaceholder: "Brașov",
    puppyTitle: "Ce pui cauți",
    desiredLitter: "Fătarea dorită",
    bornOn: "Născuți pe",
    expected: "Estimat",
    planned: "Planificată",
    free: "libere",
    anyLitter: "Oricare / o fătare viitoare",
    generalList: "Te punem pe lista generală.",
    sexPreference: "Preferința de sex",
    aboutYou: "Despre tine",
    aboutYouDescription: "Răspunsurile ne ajută să înțelegem ce fel de casă va avea puiul.",
    quizTitle: "Chestionar de compatibilitate",
    quizDescription:
      "Alege varianta cea mai apropiată de realitatea ta, nu pe cea care sună cel mai bine. Ne folosim de ea ca să-ți potrivim puiul.",
    answers: "răspunsuri",
    messageLabel: "Mesaj pentru noi (opțional)",
    messagePlaceholder: "Orice altceva vrei să știm.",
    consentBefore: "Sunt de acord cu prelucrarea datelor mele pentru gestionarea rezervării, conform",
    privacyPolicy: "politicii de confidențialitate",
    submit: "Trimite cererea de rezervare",
    sexPref: SEX_PREF_LABEL,
  },
  en: {
    nameError: "Please enter your name.",
    emailError: "The email address is not valid.",
    phoneError: "Please enter a phone number.",
    cityError: "Please enter your city.",
    consentError: "Your consent is required.",
    step: "Step",
    missingAnswers: "You still have a few unanswered questions.",
    submitError: "The request could not be sent.",
    receivedTitle: "We received your request",
    receivedBody:
      "We read every answer carefully and will contact you personally. If you have an account, you can follow your reservation status there.",
    backHome: "Back home",
    myReservations: "My reservations",
    yourDetails: "Your details",
    fullName: "Full name",
    email: "Email",
    phone: "Phone",
    city: "City",
    cityPlaceholder: "Brașov",
    puppyTitle: "The puppy you're looking for",
    desiredLitter: "Desired litter",
    bornOn: "Born on",
    expected: "Expected",
    planned: "Planned",
    free: "available",
    anyLitter: "Any / a future litter",
    generalList: "We'll add you to the general list.",
    sexPreference: "Sex preference",
    aboutYou: "About you",
    aboutYouDescription: "Your answers help us understand what kind of home the puppy will have.",
    quizTitle: "Compatibility questionnaire",
    quizDescription:
      "Choose the option closest to your reality, not the one that sounds best. We use it to match you with the right puppy.",
    answers: "answers",
    messageLabel: "Message for us (optional)",
    messagePlaceholder: "Anything else you'd like us to know.",
    consentBefore: "I agree to the processing of my data for managing the reservation, in accordance with the",
    privacyPolicy: "privacy policy",
    submit: "Send reservation request",
    sexPref: { mascul: "Male", femela: "Female", oricare: "Any" },
  },
} satisfies Record<Locale, Text>;

const makeSchema = (t: Text) =>
  z.object({
    name: z.string().trim().min(2, t.nameError),
    email: z.string().trim().email(t.emailError),
    phone: z.string().trim().min(6, t.phoneError),
    city: z.string().trim().min(2, t.cityError),
    message: z.string().trim().max(3000).optional(),
    consent: z.boolean().refine((v) => v, t.consentError),
    website: z.string().optional(),
  });
type Values = z.infer<ReturnType<typeof makeSchema>>;

const SEX_PREFS: SexPref[] = ["oricare", "mascul", "femela"];

function SectionTitle({ n, title, description }: { n: number; title: string; description?: string }) {
  const t = useT(TEXT);
  return (
    <div className="space-y-1 border-b border-dashed pb-3">
      <p className="font-mono text-xs tracking-[0.18em] text-primary uppercase">{t.step} {n}</p>
      <h2 className="text-lg font-semibold">{title}</h2>
      {description ? <p className="text-sm text-pretty text-muted-foreground">{description}</p> : null}
    </div>
  );
}

function groupBySection<T extends { section: string }>(rows: T[]): Array<[string, T[]]> {
  const map = new Map<string, T[]>();
  for (const r of rows) map.set(r.section, [...(map.get(r.section) ?? []), r]);
  return [...map.entries()];
}

function ChoiceButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-xl border bg-card p-3 text-left text-sm transition-colors hover:border-primary/50",
        selected && "border-primary bg-accent/60",
      )}
    >
      {children}
    </button>
  );
}

export default function WaitlistForm({
  data,
  initialLitter,
}: {
  data: FormData;
  initialLitter?: string;
}) {
  const { user } = useAuth();
  const t = useT(TEXT);
  const locale = useLocale();
  const schema = useMemo(() => makeSchema(t), [t]);
  const submit = useMutation(api.waitlist.submit);
  const [sent, setSent] = useState(false);
  const matchedInitial = initialLitter
    ? data.litters.find((l) => l._id === initialLitter || l.slug === initialLitter)?._id
    : undefined;
  const [litter, setLitter] = useState<Id<"litters"> | "">(
    matchedInitial ?? (data.litters.length === 1 ? data.litters[0]._id : ""),
  );
  const [sexPref, setSexPref] = useState<SexPref>("oricare");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [letters, setLetters] = useState<Record<string, Letter>>({});
  const [showErrors, setShowErrors] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user ? [user.firstName, user.lastName].filter(Boolean).join(" ") : "",
      email: user?.email ?? "",
      phone: "",
      city: "",
      message: "",
      consent: false,
      website: "",
    },
  });
  const { errors, isSubmitting } = form.formState;

  const missingCustom = data.questions.filter((q) => q.required && !answers[q._id]?.trim());
  const missingLetters = data.buyerQuestions.filter((q) => q.required && !letters[q._id]);
  const answered = data.buyerQuestions.filter((q) => letters[q._id]).length;

  const onSubmit = async (values: Values) => {
    setShowErrors(true);
    if (missingCustom.length > 0 || missingLetters.length > 0) {
      toast.error(t.missingAnswers);
      return;
    }
    try {
      await submit({
        name: values.name,
        email: values.email,
        phone: values.phone,
        city: values.city,
        message: values.message || undefined,
        litter: litter || undefined,
        sexPref,
        answers,
        buyerAnswers: letters,
        consent: values.consent,
        website: values.website || undefined,
      });
      setSent(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      toast.error(locale === "en" ? t.submitError : errorMessage(error, t.submitError));
    }
  };

  if (sent) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border bg-card p-8 text-center">
        <CheckCircle2 className="size-10 text-primary" aria-hidden />
        <h2 className="text-xl font-semibold">{t.receivedTitle}</h2>
        <p className="text-sm text-pretty text-muted-foreground">
          {t.receivedBody}
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Button render={<Link to="/" />} nativeButton={false}>
            {t.backHome}
          </Button>
          {user ? (
            <Button variant="secondary" render={<Link to="/portal/rezervari" />} nativeButton={false}>
              {t.myReservations}
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit, () => setShowErrors(true))} noValidate className="mx-auto max-w-3xl space-y-8">
      <section className="space-y-5 rounded-2xl border bg-card p-5 sm:p-7">
        <SectionTitle n={1} title={t.yourDetails} />
        <FieldGroup className="gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="w-name">{t.fullName}</FieldLabel>
              <Input id="w-name" placeholder="Ion Popescu" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="w-email">{t.email}</FieldLabel>
              <Input id="w-email" type="email" placeholder="ion.popescu@gmail.com" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
              <FieldError errors={[errors.email]} />
            </Field>
            <Field data-invalid={!!errors.phone}>
              <FieldLabel htmlFor="w-phone">{t.phone}</FieldLabel>
              <Input id="w-phone" type="tel" placeholder="0722 123 456" autoComplete="tel" aria-invalid={!!errors.phone} {...form.register("phone")} />
              <FieldError errors={[errors.phone]} />
            </Field>
            <Field data-invalid={!!errors.city}>
              <FieldLabel htmlFor="w-city">{t.city}</FieldLabel>
              <Input id="w-city" placeholder={t.cityPlaceholder} autoComplete="address-level2" aria-invalid={!!errors.city} {...form.register("city")} />
              <FieldError errors={[errors.city]} />
            </Field>
          </div>
        </FieldGroup>
      </section>

      <section className="space-y-5 rounded-2xl border bg-card p-5 sm:p-7">
        <SectionTitle n={2} title={t.puppyTitle} />
        <div className="space-y-2">
          <p className="text-sm font-medium">{t.desiredLitter}</p>
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
            {data.litters.map((l) => (
              <div key={l._id} className="space-y-1">
                <ChoiceButton selected={litter === l._id} onClick={() => setLitter(l._id)}>
                  <span className="block font-medium">{l.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {l.birthDate ? `${t.bornOn} ${formatDate(l.birthDate, locale)}` : l.expectedDate ? `${t.expected} ${formatDate(l.expectedDate, locale)}` : t.planned}
                    {l.puppyCount > 0 ? ` · ${l.availability.mascul} M / ${l.availability.femela} F ${t.free}` : ""}
                  </span>
                </ChoiceButton>
                <Link
                  to="/fatari/$slug"
                  params={{ slug: l.slug }}
                  className="inline-block px-1 text-xs text-primary hover:underline"
                >
                  {locale === "en" ? "View litter page →" : "Vezi pagina cuibului →"}
                </Link>
              </div>
            ))}
            <ChoiceButton selected={litter === ""} onClick={() => setLitter("")}>
              <span className="block font-medium">{t.anyLitter}</span>
              <span className="block text-xs text-muted-foreground">{t.generalList}</span>
            </ChoiceButton>
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">{t.sexPreference}</p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup">
            {SEX_PREFS.map((s) => (
              <ChoiceButton key={s} selected={sexPref === s} onClick={() => setSexPref(s)}>
                <span className="block text-center font-medium">{t.sexPref[s]}</span>
              </ChoiceButton>
            ))}
          </div>
        </div>
      </section>

      {data.questions.length > 0 ? (
        <section className="space-y-5 rounded-2xl border bg-card p-5 sm:p-7">
          <SectionTitle n={3} title={t.aboutYou} description={t.aboutYouDescription} />
          <FieldGroup className="gap-5">
            {data.questions.map((q) => (
              <CustomQuestion
                key={q._id}
                question={q}
                value={answers[q._id] ?? ""}
                onChange={(value) => setAnswers((prev) => ({ ...prev, [q._id]: value }))}
                invalid={showErrors && missingCustom.includes(q)}
              />
            ))}
          </FieldGroup>
        </section>
      ) : null}

      {data.buyerQuestions.length > 0 ? (
        <section className="space-y-6 rounded-2xl border bg-card p-5 sm:p-7">
          <SectionTitle
            n={data.questions.length > 0 ? 4 : 3}
            title={t.quizTitle}
            description={t.quizDescription}
          />
          {groupBySection(data.buyerQuestions).map(([section, rows]) => (
            <div key={section} className="space-y-6">
              <h3 className="font-mono text-xs tracking-[0.14em] text-muted-foreground uppercase">{section}</h3>
              {rows.map((q) => (
                <LetterQuestion
                  key={q._id}
                  id={`bq-${q._id}`}
                  index={data.buyerQuestions.indexOf(q) + 1}
                  label={q.label}
                  options={q.options}
                  value={letters[q._id]}
                  onChange={(letter) => setLetters((prev) => ({ ...prev, [q._id]: letter }))}
                  invalid={showErrors && missingLetters.includes(q)}
                />
              ))}
            </div>
          ))}
          <p className="text-right font-mono text-xs text-muted-foreground">
            {answered}/{data.buyerQuestions.length} {t.answers}
          </p>
        </section>
      ) : null}

      <section className="space-y-5 rounded-2xl border bg-card p-5 sm:p-7">
        <FieldGroup className="gap-5">
          <Field>
            <FieldLabel htmlFor="w-message">{t.messageLabel}</FieldLabel>
            <Textarea id="w-message" rows={4} placeholder={t.messagePlaceholder} {...form.register("message")} />
          </Field>
          <div className="hidden" aria-hidden>
            <label htmlFor="w-website">Website</label>
            <input id="w-website" tabIndex={-1} autoComplete="off" {...form.register("website")} />
          </div>
          <Field orientation="horizontal" data-invalid={!!errors.consent}>
            <Controller
              control={form.control}
              name="consent"
              render={({ field }) => (
                <Checkbox
                  id="w-consent"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  aria-invalid={!!errors.consent}
                />
              )}
            />
            <FieldLabel htmlFor="w-consent" className="font-normal">
              <span>
                {t.consentBefore}{" "}
                <Link to="/politica-confidentialitate" className="cursor-pointer text-primary underline underline-offset-2">
                  {t.privacyPolicy}
                </Link>
                .
              </span>
            </FieldLabel>
          </Field>
          <FieldError errors={[errors.consent]} />
          <Button type="submit" size="lg" disabled={isSubmitting} className="sm:w-fit sm:px-6">
            {isSubmitting ? <Spinner /> : null}
            {t.submit}
          </Button>
        </FieldGroup>
      </section>
    </form>
  );
}

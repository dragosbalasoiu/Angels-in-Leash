import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import { errorMessage } from "@/lib/format.ts";
import type { Locale } from "@/lib/i18n/locale.ts";

type Text = {
  nameError: string;
  emailError: string;
  messageError: string;
  phoneError: string;
  consentError: string;
  sendError: string;
  thanksTitle: string;
  thanksBody: string;
  sendAnother: string;
  name: string;
  namePlaceholder: string;
  email: string;
  phone: string;
  messageLabel: string;
  messagePlaceholder: string;
  consentBefore: string;
  privacyPolicy: string;
  submit: string;
};

const TEXT = {
  ro: {
    nameError: "Scrie-ți numele.",
    emailError: "Adresa de email nu este validă.",
    messageError: "Mesajul este prea scurt.",
    phoneError: "Scrie un număr de telefon valid.",
    consentError: "Este necesar acordul tău.",
    sendError: "Mesajul nu a putut fi trimis.",
    thanksTitle: "Mulțumim, am primit mesajul",
    thanksBody: "Îți răspundem cât de curând.",
    sendAnother: "Trimite alt mesaj",
    name: "Nume",
    namePlaceholder: "Ion Popescu",
    email: "Email",
    phone: "Telefon",
    messageLabel: "Mesaj",
    messagePlaceholder: "Spune-ne puțin despre tine și ce cauți.",
    consentBefore: "Sunt de acord cu prelucrarea datelor mele pentru a primi un răspuns, conform",
    privacyPolicy: "politicii de confidențialitate",
    submit: "Trimite mesajul",
  },
  en: {
    nameError: "Please enter your name.",
    emailError: "The email address is not valid.",
    messageError: "The message is too short.",
    phoneError: "Please enter a valid phone number.",
    consentError: "Your consent is required.",
    sendError: "The message could not be sent.",
    thanksTitle: "Thank you, we received your message",
    thanksBody: "We'll get back to you as soon as possible.",
    sendAnother: "Send another message",
    name: "Name",
    namePlaceholder: "John Smith",
    email: "Email",
    phone: "Phone",
    messageLabel: "Message",
    messagePlaceholder: "Tell us a little about yourself and what you're looking for.",
    consentBefore: "I agree to the processing of my data in order to receive a reply, in accordance with the",
    privacyPolicy: "privacy policy",
    submit: "Send message",
  },
} satisfies Record<Locale, Text>;

const makeSchema = (t: Text) =>
  z.object({
    name: z.string().trim().min(2, t.nameError),
    email: z.string().trim().email(t.emailError),
    phone: z.string().trim().min(6, t.phoneError).max(40, t.phoneError),
    message: z.string().trim().min(10, t.messageError),
    consent: z.boolean().refine((v) => v, t.consentError),
    website: z.string().optional(),
  });

type Values = z.infer<ReturnType<typeof makeSchema>>;

export default function ContactForm() {
  const t = useT(TEXT);
  const locale = useLocale();
  const schema = useMemo(() => makeSchema(t), [t]);
  const send = useMutation(api.contact.send);
  const [sent, setSent] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      message: "",
      consent: false,
      website: "",
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = async (values: Values) => {
    try {
      await send({
        name: values.name,
        email: values.email,
        phone: values.phone || undefined,
        message: values.message,
        consent: values.consent,
        website: values.website || undefined,
      });
      setSent(true);
      form.reset();
    } catch (error) {
      toast.error(locale === "en" ? t.sendError : errorMessage(error, t.sendError));
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-8 text-center">
        <CheckCircle2 className="size-10 text-primary" aria-hidden />
        <h2 className="text-lg font-semibold">{t.thanksTitle}</h2>
        <p className="text-sm text-muted-foreground">{t.thanksBody}</p>
        <Button variant="secondary" onClick={() => setSent(false)}>
          {t.sendAnother}
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl border bg-card p-5 sm:p-7"
    >
      <FieldGroup className="gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="c-name">{t.name}</FieldLabel>
            <Input
              id="c-name"
              placeholder={t.namePlaceholder}
              autoComplete="name"
              aria-invalid={!!errors.name}
              {...form.register("name")}
            />
            <FieldError errors={[errors.name]} />
          </Field>
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="c-email">{t.email}</FieldLabel>
            <Input
              id="c-email"
              type="email"
              placeholder="ion.popescu@gmail.com"
              autoComplete="email"
              aria-invalid={!!errors.email}
              {...form.register("email")}
            />
            <FieldError errors={[errors.email]} />
          </Field>
        </div>
        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="c-phone">{t.phone}</FieldLabel>
          <Input
            id="c-phone"
            type="tel"
            placeholder="0722 123 456"
            autoComplete="tel"
            aria-invalid={!!errors.phone}
            {...form.register("phone")}
          />
          <FieldError errors={[errors.phone]} />
        </Field>
        <Field data-invalid={!!errors.message}>
          <FieldLabel htmlFor="c-message">{t.messageLabel}</FieldLabel>
          <Textarea
            id="c-message"
            rows={6}
            placeholder={t.messagePlaceholder}
            aria-invalid={!!errors.message}
            {...form.register("message")}
          />
          <FieldError errors={[errors.message]} />
        </Field>
        {/* Honeypot: hidden from people, filled in by bots. */}
        <div className="hidden" aria-hidden>
          <label htmlFor="c-website">Website</label>
          <input
            id="c-website"
            tabIndex={-1}
            autoComplete="off"
            {...form.register("website")}
          />
        </div>
        <Field orientation="horizontal" data-invalid={!!errors.consent}>
          <Controller
            control={form.control}
            name="consent"
            render={({ field }) => (
              <Checkbox
                id="c-consent"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                aria-invalid={!!errors.consent}
              />
            )}
          />
          <FieldLabel htmlFor="c-consent" className="font-normal">
            <span>
              {t.consentBefore}{" "}
              <Link
                to="/politica-confidentialitate"
                className="cursor-pointer text-primary underline underline-offset-2"
              >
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
    </form>
  );
}

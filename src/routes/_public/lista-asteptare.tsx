import { createFileRoute, Link } from "@tanstack/react-router";
import { loadFixedHead, pageHead } from "@/lib/seo-head.ts";
import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import PagePlaceholder from "@/components/page-placeholder.tsx";
import PageTitle from "@/components/page-title.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import WaitlistForm from "@/components/waitlist/waitlist-form.tsx";

const formQuery = (locale: Locale) => convexQuery(api.waitlist.form, { locale });

export const Route = createFileRoute("/_public/lista-asteptare")({
  validateSearch: (search: Record<string, unknown>): { cuib?: string } =>
    typeof search.cuib === "string" && search.cuib ? { cuib: search.cuib } : {},
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(formQuery(context.locale));
    return await loadFixedHead(context, "waitlist");
  },
  head: ({ loaderData, match }) => pageHead(match.context.locale, loaderData, "/lista-asteptare", match.context.origin),
  pendingComponent: Pending,
  component: Page,
});

function Pending() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-14">
      <Skeleton className="mx-auto h-10 w-72" />
      <Skeleton className="h-64 w-full rounded-2xl" />
      <Skeleton className="h-48 w-full rounded-2xl" />
    </div>
  );
}

const TEXT = {
  ro: {
    eyebrow: "Lista de așteptare",
    title: "Rezervă un pui",
    titleFor: (breed: string) => `Rezervă un pui de ${breed}`,
    description: "Completează cererea și te contactăm personal. Nu e nevoie de cont, iar rezervarea devine fermă abia după ce vorbim.",
    disabledTitle: "Cererile se trimit prin pagina de contact",
    disabledDescription: "Scrie-ne direct prin formularul de contact și îți răspundem personal.",
    contact: "Mergi la contact",
  },
  en: {
    eyebrow: "Waiting list",
    title: "Reserve a puppy",
    titleFor: (breed: string) => `Reserve a ${breed} puppy`,
    description: "Fill in the request and we'll contact you personally. No account is needed, and the reservation only becomes firm after we speak.",
    disabledTitle: "Applications are handled via the contact page",
    disabledDescription: "Write to us directly through the contact form and we will reply personally.",
    contact: "Go to contact",
  },
} satisfies Record<Locale, {
  eyebrow: string;
  title: string;
  titleFor: (breed: string) => string;
  description: string;
  disabledTitle: string;
  disabledDescription: string;
  contact: string;
}>;

function Page() {
  const t = useT(TEXT);
  const kennel = useKennel();
  const { cuib } = Route.useSearch();
  const { data } = useSuspenseQuery(formQuery(useLocale()));
  if (!kennel.features.waitlist) {
    return (
      <div className="px-4 py-14 sm:px-6 sm:py-20">
        <PagePlaceholder
          icon={Mail}
          title={t.disabledTitle}
          description={t.disabledDescription}
          action={
            <Button render={<Link to="/contact" />} nativeButton={false}>
              {t.contact}
            </Button>
          }
        />
      </div>
    );
  }
  const singleBreed = kennel.breeds.length === 1 ? kennel.breeds[0].name : kennel.breed;
  const heading = singleBreed ? t.titleFor(singleBreed) : t.title;
  return (
    <div className="px-4 py-14 sm:px-6 sm:py-20">
      <div className="space-y-12">
        <PageTitle
          eyebrow={t.eyebrow}
          title={heading}
          description={t.description}
        />
        <WaitlistForm data={data} initialLitter={cuib} />
      </div>
    </div>
  );
}

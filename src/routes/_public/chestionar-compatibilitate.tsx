import { createFileRoute, Link } from "@tanstack/react-router";
import { loadFixedHead, pageHead } from "@/lib/seo-head.ts";
import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ListChecks } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import PagePlaceholder from "@/components/page-placeholder.tsx";
import PageTitle from "@/components/page-title.tsx";
import CompatQuiz from "@/components/questionnaire/compat-quiz.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { cn } from "@/lib/utils.ts";

const questionsQuery = (locale: Locale, breedId?: Id<"breeds">) =>
  convexQuery(api.compat.questions, { locale, breedId });

export const Route = createFileRoute("/_public/chestionar-compatibilitate")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(questionsQuery(context.locale));
    return await loadFixedHead(context, "compat");
  },
  head: ({ loaderData, match }) => pageHead(match.context.locale, loaderData, "/chestionar-compatibilitate", match.context.origin),
  pendingComponent: () => (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-14">
      <Skeleton className="mx-auto h-10 w-80" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  ),
  component: Page,
});

const TEXT = {
  ro: {
    eyebrow: "Chestionar de compatibilitate",
    title: "Ți se potrivește rasa?",
    titleFor: (breed: string) => `Ți se potrivește un ${breed}?`,
    description: "Răspunde sincer la câteva întrebări despre casa și stilul tău de viață. La final afli ce profil ai și ce înseamnă fiecare răspuns.",
    breedLabel: "Alege rasa",
    allBreeds: "Toate rasele",
    emptyTitle: "Chestionarul revine curând",
    emptyDescription: "Lucrăm la întrebări. Între timp, scrie-ne pe pagina de contact.",
    disabledTitle: "Chestionarul nu este activ",
    disabledDescription: "Scrie-ne direct pe pagina de contact pentru a discuta despre rasă și stilul tău de viață.",
    contact: "Contactează-ne",
  },
  en: {
    eyebrow: "Compatibility test",
    title: "Is the breed right for you?",
    titleFor: (breed: string) => `Is a ${breed} right for you?`,
    description: "Answer a few questions honestly about your home and lifestyle. At the end you'll see your profile and what each answer means.",
    breedLabel: "Choose breed",
    allBreeds: "All breeds",
    emptyTitle: "The test is coming back soon",
    emptyDescription: "We're working on the questions. In the meantime, write to us on the contact page.",
    disabledTitle: "The compatibility test is not enabled",
    disabledDescription: "Write to us on the contact page to discuss the breed and your lifestyle.",
    contact: "Contact us",
  },
} satisfies Record<Locale, {
  eyebrow: string;
  title: string;
  titleFor: (breed: string) => string;
  description: string;
  breedLabel: string;
  allBreeds: string;
  emptyTitle: string;
  emptyDescription: string;
  disabledTitle: string;
  disabledDescription: string;
  contact: string;
}>;

function Page() {
  const locale = useLocale();
  const kennel = useKennel();
  const [breedId, setBreedId] = useState<Id<"breeds"> | undefined>(
    kennel.breeds.length === 1 ? kennel.breeds[0]._id : undefined,
  );
  const { data: questions } = useSuspenseQuery(questionsQuery(locale, breedId));
  const t = useT(TEXT);
  if (!kennel.features.compatQuiz) {
    return (
      <div className="px-4 py-14 sm:px-6 sm:py-20">
        <PagePlaceholder
          icon={ListChecks}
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
  const activeBreed =
    kennel.breeds.find((b) => b._id === breedId) ??
    (kennel.breeds.length === 1 ? kennel.breeds[0] : null);
  const heading = activeBreed
    ? t.titleFor(activeBreed.shortName ?? activeBreed.name)
    : kennel.breed
      ? t.titleFor(kennel.breed)
      : t.title;
  return (
    <div className="px-4 py-14 sm:px-6 sm:py-20">
      <div className="space-y-10">
        <PageTitle eyebrow={t.eyebrow} title={heading} description={t.description} />
        {kennel.breeds.length > 1 ? (
          <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">{t.breedLabel}:</span>
            <button
              type="button"
              onClick={() => setBreedId(undefined)}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                breedId === undefined ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {t.allBreeds}
            </button>
            {kennel.breeds.map((b) => (
              <button
                key={b._id}
                type="button"
                onClick={() => setBreedId(b._id)}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  breedId === b._id ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {b.shortName ?? b.name}
              </button>
            ))}
          </div>
        ) : null}
        {questions.length === 0 ? (
          <PagePlaceholder icon={ListChecks} title={t.emptyTitle} description={t.emptyDescription} />
        ) : (
          <CompatQuiz questions={questions} />
        )}
      </div>
    </div>
  );
}

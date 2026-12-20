import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Dog } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import PageTitle from "@/components/page-title.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { pageHead, resolveHead } from "@/lib/seo-head.ts";

const breedsQuery = (locale: Locale) => convexQuery(api.breeds.listPublic, { locale });

export const Route = createFileRoute("/_public/rase/")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(breedsQuery(context.locale));
    return await resolveHead(context, {
      title: context.locale === "en" ? "Our breeds" : "Rasele noastre",
      description:
        context.locale === "en"
          ? "Breeds we raise responsibly and transparently."
          : "Rasele pe care le creștem cu responsabilitate și transparență.",
    });
  },
  head: ({ loaderData, match }) => pageHead(match.context.locale, loaderData, "/rase", match.context.origin),
  pendingComponent: () => (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-14">
      <Skeleton className="mx-auto h-10 w-64" />
      <div className="grid gap-6 sm:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  ),
  component: BreedsIndexPage,
});

const TEXT = {
  ro: {
    eyebrow: "Rase",
    title: "Rasele noastre",
    emptyTitle: "Informațiile despre rase vin curând",
    emptyBody: "Între timp, ne poți scrie pe pagina de contact.",
    readMore: "Află mai multe",
  },
  en: {
    eyebrow: "Breeds",
    title: "Our breeds",
    emptyTitle: "Breed information is coming soon",
    emptyBody: "In the meantime, feel free to write to us on the contact page.",
    readMore: "Learn more",
  },
} satisfies Record<Locale, Record<string, string>>;

function BreedsIndexPage() {
  const locale = useLocale();
  const t = useT(TEXT);
  const kennel = useKennel();
  const { data: breeds } = useSuspenseQuery(breedsQuery(locale));

  return (
    <div className="px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-5xl space-y-12">
        <PageTitle eyebrow={t.eyebrow} title={t.title} description={kennel.tagline} />
        {breeds.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Dog />
              </EmptyMedia>
              <EmptyTitle>{t.emptyTitle}</EmptyTitle>
              <EmptyDescription>{t.emptyBody}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="divide-y divide-[var(--luxury-gold,#c69b47)]/25 border-t border-b border-[var(--luxury-gold,#c69b47)]/25">
            {breeds.map((breed, index) => (
              <Link
                key={breed._id}
                to="/rase/$slug"
                params={{ slug: breed.slug }}
                className="group grid items-center gap-8 py-12 lg:grid-cols-12 lg:gap-14 lg:py-16"
              >
                {breed.coverImageUrl ? (
                  <div
                    className={`aspect-[16/11] overflow-hidden rounded-lg bg-muted lg:col-span-6 ${index % 2 === 1 ? "lg:order-2" : ""}`}
                  >
                    <img
                      src={breed.coverImageUrl}
                      alt={breed.name}
                      className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                ) : null}
                <div className={`space-y-4 lg:col-span-6 ${index % 2 === 1 ? "lg:order-1" : ""}`}>
                  <p className="font-serif text-xs tracking-[0.24em] uppercase text-[var(--luxury-gold,#c69b47)]">
                    {String(index + 1).padStart(2, "0")} · {breed.shortName ?? breed.name}
                  </p>
                  <h2 className="text-3xl font-medium tracking-tight transition-colors group-hover:text-primary sm:text-4xl">
                    {breed.name}
                  </h2>
                  {breed.summary ? (
                    <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
                      {breed.summary}
                    </p>
                  ) : null}
                  <span className="inline-flex items-center gap-2 pt-1 text-xs font-medium tracking-[0.18em] uppercase text-[var(--luxury-gold,#c69b47)]">
                    {t.readMore}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

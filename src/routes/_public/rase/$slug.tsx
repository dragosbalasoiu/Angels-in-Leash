import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api.js";
import { mainHeadingId } from "@/convex/shared/seo.ts";
import BreederCard from "@/components/dog/breeder-card.tsx";
import PageBlocks from "@/components/pages/page-blocks.tsx";
import PageTitle from "@/components/page-title.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { liveQueries, prefetchLiveData } from "@/lib/page-queries.ts";
import { pageHead, resolveHead } from "@/lib/seo-head.ts";

const breedQuery = (slug: string, locale: Locale) =>
  convexQuery(api.breeds.bySlug, { slug, locale });

export const Route = createFileRoute("/_public/rase/$slug")({
  loader: async ({ context, params }) => {
    const breed = await context.queryClient.ensureQueryData(
      breedQuery(params.slug, context.locale),
    );
    if (!breed) throw notFound();
    await Promise.all([
      prefetchLiveData(context.queryClient, breed.blocks, context.locale),
      context.queryClient.ensureQueryData(liveQueries.breeders()),
    ]);
    return await resolveHead(context, {
      title: breed.name,
      seoTitle: breed.seoTitle,
      description: breed.summary,
      noindex: breed.noindex,
      image: breed.shareImageUrl ?? breed.coverImageUrl,
    });
  },
  head: ({ loaderData, match, params }) =>
    pageHead(match.context.locale, loaderData, `/rase/${params.slug}`, match.context.origin),
  pendingComponent: () => (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-14">
      <Skeleton className="mx-auto h-12 w-72" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  ),
  component: BreedDetailPage,
});

const TEXT = {
  ro: {
    eyebrow: "Despre rasă",
    contact: "Contactează-ne",
    waitlist: "Aplică pentru un pui",
    dogsEyebrow: "Exemplarele noastre",
    dogsTitle: "Câinii noștri din această rasă",
    ctaTitle: "Îți dorești un companion din această rasă?",
    ctaBody: "Completează chestionarul de aplicare și te vom ajuta să găsim potrivirea ideală pentru familia ta.",
  },
  en: {
    eyebrow: "About the breed",
    contact: "Contact us",
    waitlist: "Apply for a puppy",
    dogsEyebrow: "Our dogs",
    dogsTitle: "Our dogs of this breed",
    ctaTitle: "Looking for a companion of this breed?",
    ctaBody: "Fill out our puppy application questionnaire and we will help find the ideal match for your family.",
  },
} satisfies Record<Locale, Record<string, string>>;

function BreedDetailPage() {
  const { slug } = Route.useParams();
  const locale = useLocale();
  const t = useT(TEXT);
  const { data: breed } = useSuspenseQuery(breedQuery(slug, locale));
  const { data: allDogs } = useSuspenseQuery(liveQueries.breeders());
  if (!breed) return null;

  const breedDogs = allDogs.filter((d) => d.breed?.slug === breed.slug);

  if (breed.blocks.length > 0) {
    return (
      <>
        <PageBlocks
          title={breed.name}
          blocks={breed.blocks}
          images={breed.images}
          mainId={mainHeadingId(breed.blocks)}
        />
        {breedDogs.length > 0 ? (
          <section className="bg-secondary py-14 md:py-20">
            <div className="mx-auto max-w-6xl space-y-10 px-5 md:px-8">
              <div className="max-w-2xl space-y-3">
                <p className="font-mono text-xs tracking-[0.18em] uppercase text-primary">{t.dogsEyebrow}</p>
                <h2 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">{t.dogsTitle}</h2>
              </div>
              <div className="grid gap-x-12 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
                {breedDogs.map((d) => (
                  <BreederCard key={d._id} dog={d} />
                ))}
              </div>
            </div>
          </section>
        ) : null}
        <section className="py-14 md:py-20">
          <div className="mx-auto max-w-3xl space-y-5 px-5 text-center md:px-8">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">{t.ctaTitle}</h2>
            <p className="text-base text-muted-foreground">{t.ctaBody}</p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button render={<Link to="/rezervari" />} nativeButton={false} size="lg" className="rounded-full px-6">
                {t.waitlist}
              </Button>
              <Button render={<Link to="/contact" />} nativeButton={false} variant="secondary" size="lg" className="rounded-full px-6">
                {t.contact}
              </Button>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-3xl space-y-8">
        <PageTitle eyebrow={t.eyebrow} title={breed.name} description={breed.summary ?? undefined} />
        {breed.coverImageUrl ? (
          <img
            src={breed.coverImageUrl}
            alt={breed.name}
            className="h-auto w-full rounded-2xl object-cover"
          />
        ) : null}
        <div className="flex justify-center gap-3">
          <Button render={<Link to="/contact" />} nativeButton={false}>
            {t.contact}
          </Button>
        </div>
      </div>
    </div>
  );
}

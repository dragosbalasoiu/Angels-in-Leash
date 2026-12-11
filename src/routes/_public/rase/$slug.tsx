import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api.js";
import { mainHeadingId } from "@/convex/shared/seo.ts";
import PageBlocks from "@/components/pages/page-blocks.tsx";
import PageTitle from "@/components/page-title.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { prefetchLiveData } from "@/lib/page-queries.ts";
import { pageHead, resolveHead } from "@/lib/seo-head.ts";

const breedQuery = (slug: string, locale: Locale) =>
  convexQuery(api.breeds.bySlug, { slug, locale });

export const Route = createFileRoute("/_public/rase/$slug")({
  loader: async ({ context, params }) => {
    const breed = await context.queryClient.ensureQueryData(
      breedQuery(params.slug, context.locale),
    );
    if (!breed) throw notFound();
    await prefetchLiveData(context.queryClient, breed.blocks, context.locale);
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
    waitlist: "Lista de așteptare",
  },
  en: {
    eyebrow: "About the breed",
    contact: "Contact us",
    waitlist: "Waiting list",
  },
} satisfies Record<Locale, Record<string, string>>;

function BreedDetailPage() {
  const { slug } = Route.useParams();
  const locale = useLocale();
  const t = useT(TEXT);
  const { data: breed } = useSuspenseQuery(breedQuery(slug, locale));
  if (!breed) return null;

  if (breed.blocks.length > 0) {
    return (
      <PageBlocks
        title={breed.name}
        blocks={breed.blocks}
        images={breed.images}
        mainId={mainHeadingId(breed.blocks)}
      />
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

import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api.js";
import { mainHeadingId } from "@/convex/shared/seo.ts";
import PageBlocks from "@/components/pages/page-blocks.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useLocale } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { pageHead, resolveHead } from "@/lib/seo-head.ts";

const pageQuery = (slug: string, locale: Locale) => convexQuery(api.pages.bySlug, { slug, locale });

export const Route = createFileRoute("/_public/p/$slug")({
  loader: async ({ context, params }) => {
    const page = await context.queryClient.ensureQueryData(pageQuery(params.slug, context.locale));
    if (!page) throw notFound();
    const hero = page.blocks.find((b) => b.type === "hero");
    const heroImage = hero?.type === "hero" && hero.image ? page.images[hero.image] : undefined;
    return await resolveHead(context, {
      title: page.title,
      seoTitle: page.seoTitle,
      description: page.description,
      noindex: page.noindex,
      image: page.shareImageUrl ?? heroImage ?? null,
    });
  },
  head: ({ loaderData, match, params }) => pageHead(match.context.locale, loaderData, `/p/${params.slug}`, match.context.origin),
  pendingComponent: Pending,
  component: CustomPage,
});

function Pending() {
  return (
    <div className="space-y-8 pb-16">
      <Skeleton className="h-[420px] w-full rounded-none" />
      <div className="mx-auto max-w-3xl space-y-4 px-5">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}

function CustomPage() {
  const { slug } = Route.useParams();
  const { data: page } = useSuspenseQuery(pageQuery(slug, useLocale()));
  // A live update can unpublish it after the loader ran.
  if (!page) throw notFound();
  return <PageBlocks title={page.title} blocks={page.blocks} images={page.images} mainId={mainHeadingId(page.blocks)} />;
}

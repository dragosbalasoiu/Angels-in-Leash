import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { usePaginatedQuery } from "convex/react";
import { BookOpen } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import PostCard, { type PostSummary } from "@/components/blog/post-card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { loadFixedHead, pageHead } from "@/lib/seo-head.ts";

const FIRST_PAGE = 13;

const firstPageQuery = (locale: Locale) =>
  convexQuery(api.blog.list, { locale, paginationOpts: { numItems: FIRST_PAGE, cursor: null } });

export const Route = createFileRoute("/_public/ghiduri/")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(firstPageQuery(context.locale));
    return await loadFixedHead(context, "blog");
  },
  head: ({ loaderData, match }) => pageHead(match.context.locale, loaderData, "/ghiduri", match.context.origin),
  pendingComponent: Pending,
  component: GuidesPage,
});

const TEXT = {
  ro: {
    eyebrow: "Resurse pentru viitori proprietari",
    title: "Ghiduri despre rasă",
    intro: "Caracter, standard FCI, îngrijire, preț și răspunsuri la cele mai frecvente întrebări.",
    emptyTitle: "Primele ghiduri vin în curând",
    emptyBody: "Până atunci, află mai multe despre canisa noastră sau scrie-ne.",
    emptyCta: "Contactează-ne",
    disabledTitle: "Ghidurile nu sunt active",
    disabledBody: "Această secțiune nu este activă pe site-ul curent.",
    more: "Mai multe ghiduri",
  },
  en: {
    eyebrow: "Resources for future owners",
    title: "Breed guides",
    intro: "Temperament, FCI standard, care, pricing and answers to common questions.",
    emptyTitle: "The first guides are coming soon",
    emptyBody: "In the meantime, learn more about our kennel or write to us.",
    emptyCta: "Contact us",
    disabledTitle: "Guides are not enabled",
    disabledBody: "This section is not active on the current site.",
    more: "More guides",
  },
} satisfies Record<Locale, Record<string, string>>;

function Pending() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-14 sm:px-6 sm:py-20">
      <Skeleton className="h-24 w-2/3" />
      <Skeleton className="h-80 w-full rounded-3xl" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-80 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

function GuidesPage() {
  const locale = useLocale();
  const t = useT(TEXT);
  const kennel = useKennel();
  const { data: first } = useSuspenseQuery(firstPageQuery(locale));
  if (!kennel.features.blog) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpen />
            </EmptyMedia>
            <EmptyTitle>{t.disabledTitle}</EmptyTitle>
            <EmptyDescription>{t.disabledBody}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button render={<Link to="/contact" />} nativeButton={false}>
              {t.emptyCta}
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    );
  }
  return <GuidesList first={first} locale={locale} t={t} />;
}

function GuidesList({
  first,
  locale,
  t,
}: {
  first: { page: PostSummary[] };
  locale: Locale;
  t: Record<string, string>;
}) {
  const paginated = usePaginatedQuery(api.blog.list, { locale }, { initialNumItems: FIRST_PAGE });
  const items = paginated.results.length > 0 ? paginated.results : first.page;
  const [featured, ...rest] = items;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-14 sm:px-6 sm:py-20">
      <header className="max-w-2xl space-y-3">
        <p className="font-mono text-xs tracking-[0.18em] text-primary uppercase">{t.eyebrow}</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t.title}</h1>
        <p className="text-lg text-pretty text-muted-foreground">{t.intro}</p>
      </header>

      {!featured ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpen />
            </EmptyMedia>
            <EmptyTitle>{t.emptyTitle}</EmptyTitle>
            <EmptyDescription>{t.emptyBody}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button render={<Link to="/contact" />} nativeButton={false}>
              {t.emptyCta}
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="space-y-8">
          <PostCard post={featured} locale={locale} featured />
          {rest.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((post) => (
                <PostCard key={post._id} post={post} locale={locale} />
              ))}
            </div>
          ) : null}
          {paginated.status === "CanLoadMore" ? (
            <div className="flex justify-center pt-2">
              <Button variant="outline" onClick={() => paginated.loadMore(12)}>
                {t.more}
              </Button>
            </div>
          ) : paginated.status === "LoadingMore" ? (
            <div className="flex justify-center pt-2">
              <Spinner />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

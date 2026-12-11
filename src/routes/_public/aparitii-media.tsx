import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Newspaper } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { MediaGrid } from "@/components/media/media-card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { pageHead, resolveHead } from "@/lib/seo-head.ts";

const mediaQuery = (locale: Locale) => convexQuery(api.publicSite.media, { locale });

const TEXT = {
  ro: {
    eyebrow: "Presă & Media",
    title: "Apariții media",
    intro: "Interviuri, reportaje și articole în care am vorbit despre rasă și munca din canisă.",
    emptyTitle: "Nicio apariție media publică încă",
    emptyBody: "Până atunci, poți explora ghidurile despre rasă sau ne poți scrie.",
    emptyCta: "Contactează-ne",
  },
  en: {
    eyebrow: "Press & Media",
    title: "Media appearances",
    intro: "Interviews, features and articles about the breed and our kennel.",
    emptyTitle: "No public media appearances yet",
    emptyBody: "In the meantime, explore our breed guides or get in touch.",
    emptyCta: "Contact us",
  },
} satisfies Record<Locale, Record<string, string>>;

export const Route = createFileRoute("/_public/aparitii-media")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(mediaQuery(context.locale));
    const t = TEXT[context.locale];
    return await resolveHead(context, { title: t.title, description: t.intro });
  },
  head: ({ loaderData, match }) => pageHead(match.context.locale, loaderData, "/aparitii-media", match.context.origin),
  pendingComponent: Pending,
  component: MediaPage,
});

function Pending() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
      <Skeleton className="mx-auto h-10 w-64" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-80 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

function MediaPage() {
  const locale = useLocale();
  const t = useT(TEXT);
  const { features } = useKennel();
  const { data: items } = useSuspenseQuery(mediaQuery(locale));
  const visibleItems = features.mediaAppearances ? items : [];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
      <header className="mx-auto max-w-2xl space-y-3 text-center">
        <p className="font-mono text-xs tracking-[0.18em] uppercase text-primary">{t.eyebrow}</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t.title}</h1>
        <p className="text-muted-foreground text-pretty">{t.intro}</p>
      </header>
      {visibleItems.length === 0 ? (
        <Empty className="mx-auto max-w-lg border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Newspaper />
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
        <MediaGrid items={visibleItems} locale={locale} />
      )}
    </div>
  );
}

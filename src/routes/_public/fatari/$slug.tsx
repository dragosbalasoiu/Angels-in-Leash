import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import CollarDot from "@/components/dog/collar-dot.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import { ageLabel, formatDate } from "@/lib/format.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { pageHead, resolveHead } from "@/lib/seo-head.ts";
import { breadcrumbLd } from "@/lib/structured-data.ts";

const litterQuery = (slug: string, locale: Locale) =>
  convexQuery(api.publicSite.litterBySlug, { slug, locale });

export const Route = createFileRoute("/_public/fatari/$slug")({
  loader: async ({ context, params }) => {
    const litter = await context.queryClient.ensureQueryData(
      litterQuery(params.slug, context.locale),
    );
    if (!litter) throw notFound();
    const parents = [litter.sire?.name, litter.dam?.name].filter(Boolean).join(" × ");
    return {
      head: await resolveHead(context, {
        title: litter.name,
        description:
          litter.description?.slice(0, 155) ||
          [litter.breed?.name, parents].filter(Boolean).join(" · ") ||
          undefined,
        image: litter.photoUrls[0] ?? null,
      }),
      name: litter.name,
      slug: litter.slug,
    };
  },
  head: ({ loaderData, match, params }) => {
    const path = `/fatari/${loaderData?.slug ?? params.slug}`;
    return pageHead(match.context.locale, loaderData?.head, path, match.context.origin, {
      ld: loaderData
        ? [
            breadcrumbLd(match.context.origin, match.context.locale, [
              { name: loaderData.name, path },
            ]),
          ]
        : undefined,
    });
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-14">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  ),
  component: LitterPublicPage,
});

type Text = {
  back: string;
  parents: string;
  sire: string;
  dam: string;
  born: string;
  expected: string;
  reserve: string;
  waitlistCta: string;
  finishedBanner: string;
  fullBanner: string;
  puppies: string;
  sexSymbol: { mascul: string; femela: string };
  sexLabel: { mascul: string; femela: string };
  photoAlt: (name: string, i: number) => string;
};

const TEXT: Record<Locale, Text> = {
  ro: {
    back: "Înapoi la canisă",
    parents: "Părinți",
    sire: "Tată",
    dam: "Mamă",
    born: "Născuți pe ",
    expected: "Estimat: ",
    reserve: "Cere o rezervare",
    waitlistCta: "Vezi lista de așteptare",
    finishedBanner: "Toți puii din acest cuib și-au găsit familii. Poți vedea cuiburile planificate pe lista de așteptare.",
    fullBanner: "Cuib rezervat integral.",
    puppies: "Puii din cuib",
    sexSymbol: { mascul: "♂", femela: "♀" },
    sexLabel: { mascul: "Mascul", femela: "Femelă" },
    photoAlt: (name, i) => `${name}, poza ${i}`,
  },
  en: {
    back: "Back to kennel",
    parents: "Parents",
    sire: "Sire",
    dam: "Dam",
    born: "Born on ",
    expected: "Expected: ",
    reserve: "Request a reservation",
    waitlistCta: "View waiting list",
    finishedBanner: "All puppies from this litter have found their homes. You can see upcoming litters on our waiting list.",
    fullBanner: "Litter fully reserved.",
    puppies: "Puppies in this litter",
    sexSymbol: { mascul: "♂", femela: "♀" },
    sexLabel: { mascul: "Male", femela: "Female" },
    photoAlt: (name, i) => `${name}, photo ${i}`,
  },
};

function LitterPublicPage() {
  const { slug } = Route.useParams();
  const locale = useLocale();
  const kennel = useKennel();
  const t = useT(TEXT);
  const { data: litter } = useSuspenseQuery(litterQuery(slug, locale));
  if (!litter) return null;

  const date = litter.birthDate ?? litter.expectedDate;
  const born = litter.status === "nascuta" && litter.birthDate;
  const isFinished = litter.status === "finalizata";

  return (
    <div className="px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-4xl space-y-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {t.back}
        </Link>

        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            {litter.breed ? (
              <Link
                to="/rase/$slug"
                params={{ slug: litter.breed.slug }}
                className="inline-block rounded-full bg-accent px-3 py-0.5 text-xs font-medium text-accent-foreground hover:opacity-85"
              >
                {litter.breed.name}
              </Link>
            ) : null}
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{litter.name}</h1>
            {date ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarDays className="size-4 text-primary" aria-hidden />
                {born ? t.born : t.expected}
                {formatDate(date, locale)}
                {born && litter.birthDate ? ` · ${ageLabel(litter.birthDate, new Date(), locale)}` : ""}
              </p>
            ) : null}
          </div>

          {!isFinished && !litter.fullyReserved && litter.acceptingReservations ? (
            <Button
              size="lg"
              render={
                kennel.features.waitlist ? (
                  <Link to="/lista-asteptare" search={{ cuib: litter._id }} />
                ) : (
                  <Link to="/contact" />
                )
              }
              nativeButton={false}
            >
              {t.reserve}
            </Button>
          ) : null}
        </header>

        {isFinished ? (
          <div className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">{t.finishedBanner}</p>
            {kennel.features.waitlist ? (
              <Button variant="outline" size="sm" render={<Link to="/lista-asteptare" />} nativeButton={false}>
                {t.waitlistCta}
              </Button>
            ) : null}
          </div>
        ) : litter.fullyReserved ? (
          <div className="rounded-2xl border bg-muted/40 p-4 text-sm text-muted-foreground">
            {t.fullBanner}
          </div>
        ) : null}

        {litter.description ? (
          <p className="max-w-3xl text-base leading-relaxed whitespace-pre-line text-muted-foreground">
            {litter.description}
          </p>
        ) : null}

        {litter.sire || litter.dam ? (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t.parents}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { label: t.sire, parent: litter.sire },
                { label: t.dam, parent: litter.dam },
              ]
                .filter((x) => x.parent)
                .map(({ label, parent }) => (
                  <div key={label} className="flex items-center gap-4 rounded-2xl border bg-card p-4">
                    {parent!.photoUrl ? (
                      <img src={parent!.photoUrl} alt={parent!.name} className="size-16 shrink-0 rounded-xl object-cover" />
                    ) : null}
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      {parent!.slug ? (
                        <Link
                          to="/caini/$slug"
                          params={{ slug: parent!.slug }}
                          className="truncate font-semibold text-primary hover:underline"
                        >
                          {parent!.name}
                        </Link>
                      ) : (
                        <p className="truncate font-semibold">{parent!.name}</p>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </section>
        ) : null}

        {litter.puppies.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t.puppies}</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {litter.puppies.map((p, i) => (
                <div key={p._id} className="flex items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    {p.collar ? <CollarDot hex={p.collar.hex} label={p.collar.label} /> : null}
                    <span className="font-medium">{p.collar?.label ?? `#${i + 1}`}</span>
                  </div>
                  <span
                    title={t.sexLabel[p.sex]}
                    aria-label={t.sexLabel[p.sex]}
                    className="text-base leading-none text-muted-foreground"
                  >
                    {t.sexSymbol[p.sex]}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {litter.photoUrls.length > 0 ? (
          <section className="grid gap-4 sm:grid-cols-2">
            {litter.photoUrls.map((url, i) => (
              <img
                key={url}
                src={url}
                alt={t.photoAlt(litter.name, i + 1)}
                loading="lazy"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
            ))}
          </section>
        ) : null}
      </div>
    </div>
  );
}

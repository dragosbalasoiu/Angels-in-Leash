import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Award, CalendarDays, Dog, ShieldCheck } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import GalleryGrid from "@/components/gallery/gallery-grid.tsx";
import PedigreeBracket, { type BracketCell } from "@/components/pedigree/pedigree-bracket.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import { ageLabel, formatDate } from "@/lib/format.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { pageHead, resolveHead } from "@/lib/seo-head.ts";
import { breadcrumbLd } from "@/lib/structured-data.ts";

const dogQuery = (slug: string, locale: Locale) =>
  convexQuery(api.publicSite.dogBySlug, { slug, locale });

export const Route = createFileRoute("/_public/caini/$slug")({
  loader: async ({ context, params }) => {
    const dog = await context.queryClient.ensureQueryData(
      dogQuery(params.slug, context.locale),
    );
    if (!dog) throw notFound();
    const displayName = dog.callName ? `${dog.callName} (${dog.name})` : dog.name;
    const summary =
      dog.bio?.slice(0, 155) ||
      [dog.breed?.name, dog.titles].filter(Boolean).join(" · ") ||
      undefined;
    return {
      head: await resolveHead(context, {
        title: displayName,
        description: summary,
        image: dog.photoUrl,
      }),
      name: dog.callName ?? dog.name,
      slug: dog.slug,
      photoUrl: dog.photoUrl,
    };
  },
  head: ({ loaderData, match, params }) => {
    const path = `/caini/${loaderData?.slug ?? params.slug}`;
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
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  ),
  component: DogPublicPage,
});

type Text = {
  back: string;
  sex: { mascul: string; femela: string };
  born: string;
  color: string;
  reg: string;
  parents: string;
  sire: string;
  dam: string;
  titles: string;
  healthTests: string;
  gallery: string;
  litters: string;
  pedigree: string;
};

const TEXT: Record<Locale, Text> = {
  ro: {
    back: "Înapoi la canisă",
    sex: { mascul: "Mascul", femela: "Femelă" },
    born: "Născut(ă) la",
    color: "Culoare",
    reg: "Pedigree",
    parents: "Părinți",
    sire: "Tată",
    dam: "Mamă",
    titles: "Titluri și rezultate",
    healthTests: "Teste de sănătate",
    gallery: "Galerie foto",
    litters: "Cuiburi",
    pedigree: "Arbore genealogic",
  },
  en: {
    back: "Back to kennel",
    sex: { mascul: "Male", femela: "Female" },
    born: "Born",
    color: "Color",
    reg: "Pedigree",
    parents: "Parents",
    sire: "Sire",
    dam: "Dam",
    titles: "Titles & achievements",
    healthTests: "Health tests",
    gallery: "Photo gallery",
    litters: "Litters",
    pedigree: "Pedigree",
  },
};

function DogPublicPage() {
  const { slug } = Route.useParams();
  const locale = useLocale();
  const t = useT(TEXT);
  const { data: dog } = useSuspenseQuery(dogQuery(slug, locale));
  if (!dog) return null;

  const title = dog.callName ?? dog.name;
  const age = dog.birthDate ? ageLabel(dog.birthDate, new Date(), locale) : null;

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

        <div className="grid gap-8 md:grid-cols-[minmax(0,320px)_1fr] md:items-start">
          <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-muted">
            {dog.photoUrl ? (
              <img src={dog.photoUrl} alt={title} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground">
                <Dog className="size-12" aria-hidden />
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="space-y-1.5">
              {dog.breed ? (
                <Link
                  to="/rase/$slug"
                  params={{ slug: dog.breed.slug }}
                  className="inline-block rounded-full bg-accent px-3 py-0.5 text-xs font-medium text-accent-foreground hover:opacity-85"
                >
                  {dog.breed.name}
                </Link>
              ) : null}
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
              {dog.callName && dog.callName !== dog.name ? (
                <p className="text-sm text-muted-foreground">{dog.name}</p>
              ) : null}
            </div>

            <dl className="grid gap-3 rounded-2xl border bg-card p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Sex</dt>
                <dd className="font-medium">{t.sex[dog.sex]}</dd>
              </div>
              {dog.birthDate ? (
                <div>
                  <dt className="text-xs text-muted-foreground">{t.born}</dt>
                  <dd className="font-medium">
                    {formatDate(dog.birthDate, locale)}
                    {age ? ` (${age})` : ""}
                  </dd>
                </div>
              ) : null}
              {dog.color ? (
                <div>
                  <dt className="text-xs text-muted-foreground">{t.color}</dt>
                  <dd className="font-medium">{dog.color}</dd>
                </div>
              ) : null}
              {dog.registrationNo ? (
                <div>
                  <dt className="text-xs text-muted-foreground">{t.reg}</dt>
                  <dd className="font-mono text-xs font-medium">{dog.registrationNo}</dd>
                </div>
              ) : null}
            </dl>

            {dog.titles ? (
              <div className="space-y-1.5">
                <h2 className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                  <Award className="size-4 text-primary" />
                  {t.titles}
                </h2>
                <p className="text-sm whitespace-pre-line">{dog.titles}</p>
              </div>
            ) : null}

            {dog.healthTests ? (
              <div className="space-y-1.5">
                <h2 className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                  <ShieldCheck className="size-4 text-primary" />
                  {t.healthTests}
                </h2>
                <p className="text-sm whitespace-pre-line">{dog.healthTests}</p>
              </div>
            ) : null}

            {dog.bio ? (
              <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                {dog.bio}
              </p>
            ) : null}

            {dog.sire || dog.dam ? (
              <div className="space-y-2 border-t pt-4">
                <h2 className="text-sm font-medium">{t.parents}</h2>
                <div className="flex flex-wrap gap-4 text-sm">
                  {dog.sire ? (
                    <div>
                      <span className="text-muted-foreground">{t.sire}: </span>
                      {dog.sire.slug ? (
                        <Link to="/caini/$slug" params={{ slug: dog.sire.slug }} className="font-medium text-primary hover:underline">
                          {dog.sire.name}
                        </Link>
                      ) : (
                        <span className="font-medium">{dog.sire.name}</span>
                      )}
                    </div>
                  ) : null}
                  {dog.dam ? (
                    <div>
                      <span className="text-muted-foreground">{t.dam}: </span>
                      {dog.dam.slug ? (
                        <Link to="/caini/$slug" params={{ slug: dog.dam.slug }} className="font-medium text-primary hover:underline">
                          {dog.dam.name}
                        </Link>
                      ) : (
                        <span className="font-medium">{dog.dam.name}</span>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {dog.galleryUrls.length > 0 ? (
          <section className="space-y-4 border-t pt-8">
            <h2 className="text-xl font-medium">{t.gallery}</h2>
            <GalleryGrid
              photos={dog.galleryUrls.map((url, idx) => ({
                _id: `${dog._id}-${idx}`,
                url,
              }))}
            />
          </section>
        ) : null}

        {dog.pedigree.length > 0 || dog.sire || dog.dam ? (
          <section className="space-y-4 border-t pt-8">
            <h2 className="text-xl font-medium">{t.pedigree}</h2>
            <PedigreeBracket
              linkDogs={false}
              cells={(() => {
                const cells: BracketCell[] = dog.pedigree.map((p) => ({
                  pos: p.pos,
                  name: p.name,
                  source: "manual",
                  dogId: null,
                }));
                if (dog.sire && !cells.some((c) => c.pos === "S")) {
                  cells.push({ pos: "S", name: dog.sire.name, source: "db", dogId: null });
                }
                if (dog.dam && !cells.some((c) => c.pos === "D")) {
                  cells.push({ pos: "D", name: dog.dam.name, source: "db", dogId: null });
                }
                return cells;
              })()}
            />
          </section>
        ) : null}

        {dog.litters.length > 0 ? (
          <section className="space-y-4 border-t pt-8">
            <h2 className="text-xl font-semibold">{t.litters}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {dog.litters.map((l) => (
                <Link
                  key={l._id}
                  to="/fatari/$slug"
                  params={{ slug: l.slug }}
                  className="flex items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/50"
                >
                  {l.photoUrl ? (
                    <img src={l.photoUrl} alt={l.name} className="size-16 shrink-0 rounded-xl object-cover" />
                  ) : null}
                  <div className="min-w-0 space-y-1">
                    <p className="truncate font-semibold">{l.name}</p>
                    {l.birthDate ?? l.expectedDate ? (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays className="size-3.5" />
                        {formatDate((l.birthDate ?? l.expectedDate)!, locale)}
                      </p>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

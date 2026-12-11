import { Link } from "@tanstack/react-router";
import type { FunctionReturnType } from "convex/server";
import { CalendarDays } from "lucide-react";
import type { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale, useT } from "@/hooks/use-locale.ts";
import { ageLabel, formatDate } from "@/lib/format.ts";
import type { Locale } from "@/lib/i18n/locale.ts";

export type PublicLitter = FunctionReturnType<
  typeof api.publicSite.currentLitters
>[number];

type Text = {
  parents: string;
  born: string;
  expected: string;
  male: [string, string];
  female: [string, string];
  full: string;
  reserve: string;
  photoAlt: (name: string, i: number) => string;
};

const TEXT = {
  ro: {
    parents: "Părinți",
    born: "Născuți pe ",
    expected: "Estimat: ",
    male: ["mascul", "masculi"],
    female: ["femelă", "femele"],
    full: "Cuib rezervat integral",
    reserve: "Cere o rezervare",
    photoAlt: (name, i) => `Puii din ${name}, poza ${i}`,
  },
  en: {
    parents: "Parents",
    born: "Born on ",
    expected: "Expected: ",
    male: ["male", "males"],
    female: ["female", "females"],
    full: "Litter fully reserved",
    reserve: "Request a reservation",
    photoAlt: (name, i) => `Puppies from ${name}, photo ${i}`,
  },
} satisfies Record<Locale, Text>;

function countLabel(n: number, [one, many]: [string, string]) {
  return `${n} ${n === 1 ? one : many}`;
}

/** One litter row: details, then a single scrollable row of photos. No card chrome. */
export default function LitterCard({ litter }: { litter: PublicLitter }) {
  const locale = useLocale();
  const kennel = useKennel();
  const t = useT(TEXT);
  const date = litter.birthDate ?? litter.expectedDate;
  const parents = [litter.sireName, litter.damName].filter(Boolean).join(" × ");
  const born = litter.status === "nascuta" && litter.birthDate;
  return (
    <article className="space-y-5 py-10 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl font-semibold tracking-tight">
              <Link to="/fatari/$slug" params={{ slug: litter.slug }} className="hover:text-primary hover:underline">
                {litter.name}
              </Link>
            </h3>
            {litter.breed && kennel.breeds.length > 1 ? (
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                {litter.breed.shortName ?? litter.breed.name}
              </span>
            ) : null}
          </div>
          {parents ? (
            <p className="text-sm text-muted-foreground">
              {t.parents}: <span className="text-foreground">{parents}</span>
            </p>
          ) : null}
          {date ? (
            <p className="flex items-center gap-2 text-sm">
              <CalendarDays className="size-4 text-primary" aria-hidden />
              {born ? t.born : t.expected}
              {formatDate(date, locale)}
              {born && litter.birthDate ? (
                <span className="text-muted-foreground">
                  · {ageLabel(litter.birthDate, new Date(), locale)}
                </span>
              ) : null}
            </p>
          ) : null}
          {litter.puppyCount > 0 ? (
            <p className="text-sm text-muted-foreground">
              {countLabel(litter.sexCounts.mascul, t.male)} ·{" "}
              {countLabel(litter.sexCounts.femela, t.female)}
            </p>
          ) : null}
          {litter.description ? (
            <p className="max-w-2xl text-sm text-pretty text-muted-foreground">
              {litter.description}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <Link
            to="/fatari/$slug"
            params={{ slug: litter.slug }}
            className="text-sm font-medium text-primary hover:underline"
          >
            {locale === "en" ? "Details" : "Detalii"}
          </Link>
          {litter.fullyReserved ? (
            <p className="shrink-0 text-sm font-medium text-muted-foreground">
              {t.full}
            </p>
          ) : litter.acceptingReservations ? (
            <Button
              className="shrink-0 cursor-pointer"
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
        </div>
      </div>
      {litter.photoUrls.length > 0 ? (
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          {litter.photoUrls.map((url, i) => (
            <img
              key={url}
              src={url}
              alt={t.photoAlt(litter.name, i + 1)}
              loading="lazy"
              className="h-48 w-auto shrink-0 snap-start rounded-[0.8rem] object-cover sm:h-56"
            />
          ))}
        </div>
      ) : null}
    </article>
  );
}

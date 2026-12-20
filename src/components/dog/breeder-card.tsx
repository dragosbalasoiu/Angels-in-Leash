import { Link } from "@tanstack/react-router";
import type { FunctionReturnType } from "convex/server";
import { Dog } from "lucide-react";
import type { api } from "@/convex/_generated/api.js";
import { ageLabel } from "@/lib/format.ts";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useLocale } from "@/hooks/use-locale.ts";

export type PublicBreeder = FunctionReturnType<
  typeof api.publicSite.breeders
>[number];

/**
 * Borderless editorial portrait for a breeding dog: clean 4:5 photo directly on
 * the page canvas with metadata underneath and generous breathing room.
 */
export default function BreederCard({ dog }: { dog: PublicBreeder }) {
  const locale = useLocale();
  const kennel = useKennel();
  const title = dog.callName ?? dog.name;
  const age = dog.birthDate ? ageLabel(dog.birthDate, new Date(), locale) : null;
  return (
    <Link
      to="/caini/$slug"
      params={{ slug: dog.slug }}
      className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <article className="flex flex-col">
        <div className="aspect-[4/5] overflow-hidden rounded-lg bg-muted">
          {dog.photoUrl ? (
            <img
              src={dog.photoUrl}
              alt={title}
              loading="lazy"
              className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <Dog className="size-12" aria-hidden />
            </div>
          )}
        </div>
        <div className="space-y-1 pt-4">
          {dog.breed && kennel.breeds.length > 1 ? (
            <p className="text-[10px] font-medium tracking-[0.22em] uppercase text-[var(--luxury-gold,#c69b47)]">
              {dog.breed.shortName ?? dog.breed.name}
            </p>
          ) : null}
          <h3 className="truncate text-xl font-medium tracking-tight text-foreground sm:text-2xl">{title}</h3>
          {dog.callName && dog.callName !== dog.name ? (
            <p className="truncate text-xs text-muted-foreground">{dog.name}</p>
          ) : null}
          {dog.titles ? (
            <p className="line-clamp-2 pt-1 text-xs font-medium text-[var(--luxury-gold,#c69b47)]">
              {dog.titles}
            </p>
          ) : null}
          {dog.healthTests ? (
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {dog.healthTests}
            </p>
          ) : null}
          {age ? <p className="text-xs text-muted-foreground">{age}</p> : null}
        </div>
      </article>
    </Link>
  );
}

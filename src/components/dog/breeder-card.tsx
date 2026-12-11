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
 * Portrait card for a breeding dog: full-bleed photo, call name and age over a misty
 * black fade. Colours are fixed (black/white) so the card looks the same in both themes.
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
      className="group relative block aspect-[4/5] overflow-hidden rounded-[0.8rem] bg-black shadow-[0_20px_50px_-24px_rgb(0_0_0/0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <article className="size-full">
      {dog.photoUrl ? (
        <img
          src={dog.photoUrl}
          alt={title}
          loading="lazy"
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="flex size-full items-center justify-center text-white/50">
          <Dog className="size-12" aria-hidden />
        </div>
      )}
      {/* Soft blur plus a fade into black, so the text sits on the photo itself. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 backdrop-blur-md mask-t-from-40%"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-black via-black/70 to-transparent"
        aria-hidden
      />
      <div className="absolute inset-x-0 bottom-0 space-y-1 p-6">
        {dog.breed && kennel.breeds.length > 1 ? (
          <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
            {dog.breed.shortName ?? dog.breed.name}
          </span>
        ) : null}
        <h3 className="truncate text-3xl font-semibold tracking-tight text-white">{title}</h3>
        {dog.callName && dog.callName !== dog.name ? (
          <p className="truncate text-sm text-white/80">{dog.name}</p>
        ) : null}
        {age ? <p className="text-base text-white/70">{age}</p> : null}
      </div>
      </article>
    </Link>
  );
}

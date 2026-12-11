import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { api } from "@/convex/_generated/api.js";
import { resolveKennelConfig } from "@/convex/shared/features.ts";
import { resolveTheme } from "@/convex/shared/theme.ts";
import { useLocale } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import { site } from "@/lib/site.ts";

export const kennelQuery = (locale: Locale) => convexQuery(api.kennel.get, { locale });

/** Kennel identity, plan/features, theme and breeds, prefetched by the root loader. */
export function useKennel() {
  const { data } = useSuspenseQuery(kennelQuery(useLocale()));
  const config = resolveKennelConfig(data);
  return {
    name: data?.name ?? site.name,
    tagline: data?.tagline ?? site.tagline,
    breed: data?.breed ?? null,
    about: data?.about ?? null,
    city: data?.city ?? null,
    email: data?.email ?? null,
    phone: data?.phone ?? null,
    socials: data?.socials ?? {},
    gaId: data?.gaId ?? null,
    logoUrl: data?.logoUrl ?? null,
    coverUrl: data?.coverUrl ?? null,
    plan: data?.plan ?? config.plan,
    maxBreeds: data?.maxBreeds ?? config.maxBreeds,
    features: data?.features ?? config.features,
    theme: resolveTheme(data?.theme),
    breeds: data?.breeds ?? [],
  };
}

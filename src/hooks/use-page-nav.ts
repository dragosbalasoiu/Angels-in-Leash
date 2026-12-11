import { convexQuery } from "@convex-dev/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { api } from "@/convex/_generated/api.js";
import { useLocale } from "@/hooks/use-locale.ts";
import type { Locale } from "@/lib/i18n/locale.ts";

export const pageNavQuery = (locale: Locale) => convexQuery(api.pages.navLinks, { locale });

/** Published editor pages the breeder put in the public menu; prefetched by the public layout. */
export function usePageNav() {
  return useSuspenseQuery(pageNavQuery(useLocale())).data;
}

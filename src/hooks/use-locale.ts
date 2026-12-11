import { useRouteContext, useRouter } from "@tanstack/react-router";
import { isTranslatablePublicPath, toLocalePath } from "@/convex/shared/i18nPaths.ts";
import { saveLocale, type Locale } from "@/lib/i18n/locale.ts";

/** The visitor's language, resolved once per navigation in the root route. */
export function useLocale(): Locale {
  return useRouteContext({ from: "__root__", select: (c) => c.locale });
}

/** Pick the dictionary for the current language: `const t = useT(TEXT)`. */
export function useT<T>(dict: Record<Locale, T>): T {
  return dict[useLocale()];
}

/** Switches language, remembers it, and moves between matching RO/EN URLs on public pages. */
export function useSetLocale() {
  const router = useRouter();
  return (locale: Locale) => {
    saveLocale(locale);
    document.documentElement.lang = locale;
    if (typeof window !== "undefined" && isTranslatablePublicPath(window.location.pathname)) {
      const target = toLocalePath(window.location.pathname, locale);
      if (target !== window.location.pathname) {
        window.location.assign(`${target}${window.location.search}${window.location.hash}`);
        return;
      }
    }
    void router.invalidate();
  };
}

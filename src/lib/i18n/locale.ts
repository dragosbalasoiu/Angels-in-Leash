import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie, getRequestHeader, getRequestUrl, setCookie } from "@tanstack/react-start/server";
import { isEnglishPath, isTranslatablePublicPath } from "@/convex/shared/i18nPaths.ts";

export const LOCALES = ["ro", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_COOKIE = "lang";
const ONE_YEAR_S = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return value === "ro" || value === "en";
}

/** Romania (or an unknown country, e.g. the dev preview) gets Romanian; everyone else English. */
export function localeForCountry(country: string | undefined): Locale {
  if (!country || country === "XX" || country === "T1") return "ro";
  return country.toUpperCase() === "RO" ? "ro" : "en";
}

function readClientCookie(): string | undefined {
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`));
  return match?.[1];
}

/**
 * The visitor's language: their saved choice, else the country Cloudflare reports.
 * On the server the detected value is saved as a cookie so the browser agrees after hydration.
 */
export const resolveLocale = createIsomorphicFn()
  .server((): Locale => {
    const pathname = getRequestUrl().pathname;
    if (isEnglishPath(pathname)) return "en";
    if (isTranslatablePublicPath(pathname)) return "ro";
    const saved = getCookie(LOCALE_COOKIE);
    if (isLocale(saved)) return saved;
    const detected = localeForCountry(getRequestHeader("cf-ipcountry"));
    setCookie(LOCALE_COOKIE, detected, { path: "/", maxAge: ONE_YEAR_S, sameSite: "lax" });
    return detected;
  })
  .client((): Locale => {
    const pathname = window.location.pathname;
    if (isEnglishPath(pathname)) return "en";
    if (isTranslatablePublicPath(pathname)) return "ro";
    const saved = readClientCookie();
    return isLocale(saved) ? saved : "ro";
  });

export function saveLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR_S}; samesite=lax`;
}

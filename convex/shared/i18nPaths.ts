/** Bidirectional RO <-> EN public route mapping shared by the router, hreflang tags, and sitemap. */

const STATIC_PAIRS: ReadonlyArray<readonly [ro: string, en: string]> = [
  ["/", "/en"],
  ["/rase", "/en/breeds"],
  ["/ghiduri", "/en/guides"],
  ["/aparitii-media", "/en/media"],
  ["/lista-asteptare", "/en/waitlist"],
  ["/chestionar-compatibilitate", "/en/compatibility-test"],
  ["/contact", "/en/contact"],
  ["/politica-confidentialitate", "/en/privacy-policy"],
  ["/politica-cookie", "/en/cookie-policy"],
];

const PREFIX_PAIRS: ReadonlyArray<readonly [ro: string, en: string]> = [
  ["/rase/", "/en/breeds/"],
  ["/caini/", "/en/dogs/"],
  ["/fatari/", "/en/litters/"],
  ["/ghiduri/", "/en/guides/"],
  ["/p/", "/en/p/"],
];

function stripTrailingSlash(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

export function isEnglishPath(pathname: string): boolean {
  const clean = stripTrailingSlash(pathname);
  return clean === "/en" || clean.startsWith("/en/");
}

export function toEnglishPath(pathname: string): string {
  const clean = stripTrailingSlash(pathname);
  if (isEnglishPath(clean)) return clean;
  for (const [ro, en] of STATIC_PAIRS) {
    if (clean === ro) return en;
  }
  for (const [roPrefix, enPrefix] of PREFIX_PAIRS) {
    if (clean.startsWith(roPrefix)) {
      return `${enPrefix}${clean.slice(roPrefix.length)}`;
    }
  }
  return clean;
}

export function toRomanianPath(pathname: string): string {
  const clean = stripTrailingSlash(pathname);
  if (!isEnglishPath(clean)) return clean;
  for (const [ro, en] of STATIC_PAIRS) {
    if (clean === en) return ro;
  }
  for (const [roPrefix, enPrefix] of PREFIX_PAIRS) {
    if (clean.startsWith(enPrefix)) {
      return `${roPrefix}${clean.slice(enPrefix.length)}`;
    }
  }
  return clean.slice(3) || "/";
}

export function isTranslatablePublicPath(pathname: string): boolean {
  const clean = stripTrailingSlash(pathname);
  if (isEnglishPath(clean)) return true;
  if (STATIC_PAIRS.some(([ro]) => ro === clean)) return true;
  return PREFIX_PAIRS.some(([roPrefix]) => clean.startsWith(roPrefix));
}

export function toLocalePath(pathname: string, locale: "ro" | "en"): string {
  return locale === "en" ? toEnglishPath(pathname) : toRomanianPath(pathname);
}

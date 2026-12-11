import { v, type Infer } from "convex/values";
import type { PageBlock } from "./pageBlocks";
import type { Locale } from "./validators";

/** Search settings shared by the editor (preview, checklist) and the server (titles, validation). */

export const pageSeoV = v.object({
  // Exact Google title; empty means "page title + site pattern".
  title: v.optional(v.string()),
  // Blog posts only: pages keep their description on the page itself.
  description: v.optional(v.string()),
  image: v.optional(v.id("_storage")),
  noindex: v.optional(v.boolean()),
  keyword: v.optional(v.string()),
});
export type PageSeo = Infer<typeof pageSeoV>;

export const SEO_LIMITS = {
  titleMax: 120,
  descriptionMax: 300,
  keywordMax: 80,
  titleIdealMin: 30,
  titleIdealMax: 60,
  descriptionIdealMin: 70,
  descriptionIdealMax: 160,
} as const;

export const DAY_CODES = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
export const dayV = v.union(
  v.literal("Mo"),
  v.literal("Tu"),
  v.literal("We"),
  v.literal("Th"),
  v.literal("Fr"),
  v.literal("Sa"),
  v.literal("Su"),
);
export type DayCode = Infer<typeof dayV>;

export const fixedMetaV = v.object({ title: v.optional(v.string()), description: v.optional(v.string()) });

export const fixedSeoKeyV = v.union(v.literal("blog"), v.literal("waitlist"), v.literal("compat"));
export type FixedSeoKey = Infer<typeof fixedSeoKeyV>;
export const FIXED_SEO_KEYS = ["blog", "waitlist", "compat"] as const satisfies readonly FixedSeoKey[];

type L = Record<Locale, string>;

/** Pages not built in the page editor; their Google texts are set in Setări → SEO. */
export const FIXED_SEO_PAGES: Record<FixedSeoKey, { label: string; path: string; title: L; description: L }> = {
  blog: {
    label: "Ghiduri (lista de ghiduri)",
    path: "/ghiduri",
    title: { ro: "Ghiduri despre rasă", en: "Breed guides" },
    description: {
      ro: "Ghiduri complete despre rasă, caracter, standard FCI, îngrijire, preț și pregătirea pentru un pui.",
      en: "Complete guides on the breed, temperament, FCI standard, care, pricing and preparing for a puppy.",
    },
  },
  waitlist: {
    label: "Rezervări",
    path: "/lista-asteptare",
    title: { ro: "Rezervă un pui", en: "Reserve a puppy" },
    description: {
      ro: "Cere o rezervare pentru un pui crescut responsabil, în familie.",
      en: "Request a reservation for a responsibly raised family puppy.",
    },
  },
  compat: {
    label: "Test de compatibilitate",
    path: "/chestionar-compatibilitate",
    title: { ro: "Test de compatibilitate", en: "Compatibility test" },
    description: {
      ro: "Un chestionar scurt cu răspunsuri A, B sau C care îți arată dacă rasa se potrivește stilului tău de viață.",
      en: "A short A, B or C quiz that shows whether the breed suits your lifestyle.",
    },
  },
};

/** Title of the home page when the breeder has not set one. */
export const HOME_TITLE: L = {
  ro: "Canisă etică | Câini crescuți în familie",
  en: "Ethical Kennel | Family-raised dogs",
};

export const DEFAULT_TITLE_TEMPLATE = "{titlu} | {canisa}";

/** "{titlu} | {canisa}" → "Contact | Corbii din Deal". A pattern without {titlu} is appended to the title. */
export function applyTitleTemplate(template: string | undefined | null, title: string, kennelName: string): string {
  const pattern = template?.trim() || DEFAULT_TITLE_TEMPLATE;
  const withTitle = pattern.includes("{titlu}") ? pattern.replaceAll("{titlu}", title) : `${title} ${pattern}`;
  return withTitle.replaceAll("{canisa}", kennelName).replace(/\s+/g, " ").trim();
}

/** Lowercase without diacritics, so "Ciobanesc" matches "Ciobănesc". */
export function foldText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function containsKeyword(text: string, keyword: string): boolean {
  const k = foldText(keyword);
  return k.length > 0 && foldText(text).includes(k);
}

/** Accepts the bare code or the whole `<meta name="google-site-verification" …>` tag from Search Console. */
export function parseVerification(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const fromTag = /content\s*=\s*["']([^"']+)["']/i.exec(trimmed)?.[1] ?? trimmed;
  return /^[A-Za-z0-9_-]{10,100}$/.test(fromTag) ? fromTag : null;
}

/** The page's main heading: its page-title heading, else the first big title. */
export function pageH1(blocks: PageBlock[]): string {
  for (const b of blocks) if (b.type === "heading" && b.level === "page") return b.text;
  for (const b of blocks) if (b.type === "hero") return b.title;
  return "";
}

/** Block that renders the page's only H1 (same choice as `pageH1`); the other big titles become H2. */
export function mainHeadingId(blocks: PageBlock[]): string | null {
  for (const b of blocks) if (b.type === "heading" && b.level === "page") return b.id;
  for (const b of blocks) if (b.type === "hero") return b.id;
  return null;
}

/** Uploaded pictures without a description (Google reads it to understand the image). */
export function blocksImagesWithoutText(blocks: PageBlock[]): number {
  return blocks.filter((b) => b.type === "image" && b.image && !b.caption.trim()).length;
}

export function markdownImagesWithoutText(markdown: string): number {
  return [...markdown.matchAll(/!\[([^\]]*)\]\(/g)].filter((m) => !m[1].trim()).length;
}

export type SeoCheck = { id: string; tone: "ok" | "warn" | "bad"; label: string };

export type SeoCheckInput = {
  title: string;
  description: string;
  keyword: string;
  h1: string;
  slug: string;
  imagesWithoutText: number;
  noindex: boolean;
};

/** Plain-language checklist shown under the Google preview. */
export function seoChecks(input: SeoCheckInput): SeoCheck[] {
  const L = SEO_LIMITS;
  const checks: SeoCheck[] = [];
  if (input.noindex) checks.push({ id: "noindex", tone: "bad", label: "Pagina este ascunsă din Google." });

  const t = input.title.trim().length;
  checks.push(
    t < L.titleIdealMin
      ? { id: "title", tone: "warn", label: `Titlul e scurt (${t} caractere). Ideal: ${L.titleIdealMin}–${L.titleIdealMax}.` }
      : t > L.titleIdealMax
        ? { id: "title", tone: "warn", label: `Titlul e lung (${t} caractere). Google îl poate tăia după ~${L.titleIdealMax}.` }
        : { id: "title", tone: "ok", label: `Lungimea titlului e bună (${t} caractere).` },
  );

  const d = input.description.trim().length;
  checks.push(
    d === 0
      ? { id: "description", tone: "bad", label: "Lipsește descrierea. Google va alege singur un fragment din pagină." }
      : d < L.descriptionIdealMin
        ? { id: "description", tone: "warn", label: `Descrierea e scurtă (${d} caractere). Ideal: ${L.descriptionIdealMin}–${L.descriptionIdealMax}.` }
        : d > L.descriptionIdealMax
          ? { id: "description", tone: "warn", label: `Descrierea e lungă (${d} caractere). Google o taie după ~${L.descriptionIdealMax}.` }
          : { id: "description", tone: "ok", label: `Lungimea descrierii e bună (${d} caractere).` },
  );

  const k = input.keyword.trim();
  if (!k) {
    checks.push({ id: "keyword", tone: "warn", label: "Alege un cuvânt cheie principal ca să vezi dacă pagina e bine țintită." });
  } else {
    const has = (id: string, where: string, text: string) =>
      checks.push(
        containsKeyword(text, k)
          ? { id, tone: "ok", label: `Cuvântul cheie apare în ${where}.` }
          : { id, tone: "warn", label: `Cuvântul cheie nu apare în ${where}.` },
      );
    has("kw-title", "titlu", input.title);
    has("kw-description", "descriere", input.description);
    has("kw-h1", "titlul mare al paginii", input.h1);
    has("kw-slug", "adresă", input.slug.replace(/[-/]/g, " "));
  }

  if (input.imagesWithoutText > 0) {
    const n = input.imagesWithoutText;
    checks.push({
      id: "images",
      tone: "warn",
      label: n === 1 ? "O imagine nu are descriere (legendă)." : `${n} imagini nu au descriere (legendă).`,
    });
  }
  return checks;
}

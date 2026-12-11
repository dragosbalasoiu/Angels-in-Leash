import { v, type Infer } from "convex/values";
import type { Id } from "../_generated/dataModel";

/** Building blocks of pages made in the visual editor. Shared by the editor, the server and the public renderer. */

export const blockBgV = v.union(
  v.literal("none"),
  v.literal("paper"),
  v.literal("moss-light"),
  v.literal("moss"),
  v.literal("ink"),
);
export const blockAlignV = v.union(v.literal("left"), v.literal("center"));

const imageV = v.optional(v.id("_storage"));
const base = { id: v.string(), bg: blockBgV, align: blockAlignV };

export const columnV = v.object({ title: v.string(), body: v.string(), image: imageV });
export const faqItemV = v.object({ q: v.string(), a: v.string() });

export const pageBlockV = v.union(
  v.object({
    ...base,
    type: v.literal("hero"),
    title: v.string(),
    subtitle: v.string(),
    image: imageV,
    buttonLabel: v.string(),
    buttonHref: v.string(),
    eyebrow: v.optional(v.string()),
    button2Label: v.optional(v.string()),
    button2Href: v.optional(v.string()),
  }),
  v.object({
    ...base,
    type: v.literal("heading"),
    text: v.string(),
    eyebrow: v.string(),
    subtitle: v.optional(v.string()),
    // "page" is the page's main title (one per page).
    level: v.optional(v.union(v.literal("page"), v.literal("section"))),
    // Narrow lines the heading up with text blocks.
    narrow: v.optional(v.boolean()),
  }),
  v.object({ ...base, type: v.literal("text"), body: v.string() }),
  v.object({
    ...base,
    type: v.literal("image"),
    image: imageV,
    caption: v.string(),
    size: v.union(v.literal("normal"), v.literal("wide")),
  }),
  v.object({ ...base, type: v.literal("gallery"), images: v.array(v.id("_storage")) }),
  v.object({
    ...base,
    type: v.literal("button"),
    label: v.string(),
    href: v.string(),
    style: v.union(v.literal("primary"), v.literal("secondary")),
  }),
  v.object({ ...base, type: v.literal("columns"), columns: v.array(columnV) }),
  v.object({
    ...base,
    type: v.literal("faq"),
    eyebrow: v.optional(v.string()),
    title: v.string(),
    items: v.array(faqItemV),
  }),
  v.object({ ...base, type: v.literal("quote"), text: v.string(), author: v.string() }),
  v.object({ ...base, type: v.literal("divider"), size: v.union(v.literal("small"), v.literal("large")) }),
  // Live blocks: their content comes from the rest of the admin (litters, dogs, gallery…).
  v.object({ ...base, type: v.literal("litters"), eyebrow: v.string(), title: v.string() }),
  v.object({
    ...base,
    type: v.literal("breeders"),
    eyebrow: v.string(),
    title: v.string(),
    buttonLabel: v.string(),
    buttonHref: v.string(),
  }),
  v.object({ ...base, type: v.literal("photos"), eyebrow: v.string(), title: v.string() }),
  v.object({ ...base, type: v.literal("reviews"), eyebrow: v.string(), title: v.string() }),
  v.object({ ...base, type: v.literal("media"), eyebrow: v.string(), title: v.string() }),
  v.object({ ...base, type: v.literal("contactForm") }),
  v.object({ ...base, type: v.literal("socials"), text: v.string() }),
  v.object({ ...base, type: v.literal("coverPhoto") }),
  v.object({ ...base, type: v.literal("cookieChoice") }),
);

export type PageBlock = Infer<typeof pageBlockV>;
export type BlockType = PageBlock["type"];
export type BlockBg = Infer<typeof blockBgV>;
export type BlockAlign = Infer<typeof blockAlignV>;
export type BlockColumn = Infer<typeof columnV>;

export const BLOCK_TYPES = [
  "hero",
  "heading",
  "text",
  "image",
  "gallery",
  "columns",
  "faq",
  "button",
  "quote",
  "divider",
] as const satisfies readonly BlockType[];

/** Blocks filled automatically from the site's data. */
export const LIVE_BLOCK_TYPES = [
  "coverPhoto",
  "socials",
  "litters",
  "breeders",
  "photos",
  "reviews",
  "media",
  "contactForm",
  "cookieChoice",
] as const satisfies readonly BlockType[];

export const ALL_BLOCK_TYPES = [...BLOCK_TYPES, ...LIVE_BLOCK_TYPES] as const;

export type LiveBlockType = (typeof LIVE_BLOCK_TYPES)[number];
export type LiveBlock = Extract<PageBlock, { type: LiveBlockType }>;

export function isLiveBlock(block: PageBlock): block is LiveBlock {
  return (LIVE_BLOCK_TYPES as readonly string[]).includes(block.type);
}

export const PAGE_LIMITS = {
  blocks: 80,
  gallery: 24,
  columnsMin: 2,
  columnsMax: 4,
  short: 300,
  long: 20_000,
} as const;

/** Addresses the site already uses; a custom page cannot take them. */
const RESERVED_SLUGS = new Set([
  "admin",
  "portal",
  "auth",
  "blog",
  "ghiduri",
  "caini",
  "fatari",
  "contact",
  "contract",
  "rase",
  "chestionar-compatibilitate",
  "lista-asteptare",
  "acasa",
  "politica-confidentialitate",
  "politica-cookie",
  "icon",
  "offline",
  "sitemap",
  "robots",
]);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug);
}

/** A fresh block with friendly starter content, so it looks right the moment it is dropped. */
export function newBlock(type: BlockType, id: string): PageBlock {
  switch (type) {
    case "hero":
      return {
        id,
        type,
        bg: "paper",
        align: "center",
        title: "Un titlu mare și clar",
        subtitle: "Câteva cuvinte despre ce găsește vizitatorul pe această pagină.",
        buttonLabel: "",
        buttonHref: "",
      };
    case "heading":
      return { id, type, bg: "none", align: "left", text: "Titlul secțiunii", eyebrow: "" };
    case "text":
      return {
        id,
        type,
        bg: "none",
        align: "left",
        body: "Scrie aici textul secțiunii. Poți folosi **îngroșat**, liste și linkuri.",
      };
    case "image":
      return { id, type, bg: "none", align: "center", caption: "", size: "normal" };
    case "gallery":
      return { id, type, bg: "none", align: "left", images: [] };
    case "button":
      return { id, type, bg: "none", align: "center", label: "Rezervă un pui", href: "/lista-asteptare", style: "primary" };
    case "columns":
      return {
        id,
        type,
        bg: "none",
        align: "left",
        columns: [
          { title: "Primul punct", body: "Un text scurt." },
          { title: "Al doilea punct", body: "Un text scurt." },
          { title: "Al treilea punct", body: "Un text scurt." },
        ],
      };
    case "faq":
      return {
        id,
        type,
        bg: "paper",
        align: "left",
        eyebrow: "Întrebări frecvente",
        title: "Întrebări și răspunsuri",
        items: [
          { q: "Cum se face rezervarea unui pui?", a: "Completezi formularul de rezervare și te contactăm personal." },
        ],
      };
    case "quote":
      return { id, type, bg: "moss-light", align: "center", text: "Un gând frumos de la o familie fericită.", author: "" };
    case "divider":
      return { id, type, bg: "none", align: "center", size: "small" };
    case "litters":
      return { id, type, bg: "paper", align: "left", eyebrow: "Pui", title: "Fătări în curs" };
    case "breeders":
      return {
        id,
        type,
        bg: "none",
        align: "left",
        eyebrow: "Haita",
        title: "Câinii noștri",
        buttonLabel: "Despre rasele noastre",
        buttonHref: "/rase",
      };
    case "photos":
      return { id, type, bg: "paper", align: "left", eyebrow: "Galerie", title: "Din curte și de la familiile lor" };
    case "reviews":
      return { id, type, bg: "none", align: "left", eyebrow: "Recenzii", title: "Ce spun familiile" };
    case "media":
      return { id, type, bg: "paper", align: "left", eyebrow: "Presă & Media", title: "Apariții media" };
    case "contactForm":
      return { id, type, bg: "none", align: "left" };
    case "socials":
      return { id, type, bg: "none", align: "left", text: "" };
    case "coverPhoto":
      return { id, type, bg: "none", align: "center" };
    case "cookieChoice":
      return { id, type, bg: "none", align: "left" };
  }
}

/** Every uploaded image a block points to. */
export function blockImageIds(block: PageBlock): Id<"_storage">[] {
  switch (block.type) {
    case "hero":
    case "image":
      return block.image ? [block.image] : [];
    case "gallery":
      return block.images;
    case "columns":
      return block.columns.flatMap((c) => (c.image ? [c.image] : []));
    default:
      return [];
  }
}

/** Visitor-facing texts of one block, keyed relative to the block. */
function blockTexts(block: PageBlock): Array<[string, string]> {
  switch (block.type) {
    case "hero":
      return [
        ["title", block.title],
        ["subtitle", block.subtitle],
        ["buttonLabel", block.buttonLabel],
        ["button2Label", block.button2Label ?? ""],
        ["eyebrow", block.eyebrow ?? ""],
      ];
    case "litters":
    case "photos":
    case "reviews":
    case "media":
      return [["eyebrow", block.eyebrow], ["title", block.title]];
    case "breeders":
      return [["eyebrow", block.eyebrow], ["title", block.title], ["buttonLabel", block.buttonLabel]];
    case "socials":
      return [["text", block.text]];
    case "heading":
      return [["text", block.text], ["eyebrow", block.eyebrow], ["subtitle", block.subtitle ?? ""]];
    case "text":
      return [["body", block.body]];
    case "image":
      return [["caption", block.caption]];
    case "button":
      return [["label", block.label]];
    case "quote":
      return [["text", block.text]];
    case "columns":
      return block.columns.flatMap((c, i): Array<[string, string]> => [
        [`columns.${i}.title`, c.title],
        [`columns.${i}.body`, c.body],
      ]);
    case "faq":
      return [
        ["eyebrow", block.eyebrow ?? ""],
        ["title", block.title],
        ...block.items.flatMap((item, i): Array<[string, string]> => [
          [`items.${i}.q`, item.q],
          [`items.${i}.a`, item.a],
        ]),
      ];
    case "gallery":
    case "divider":
    case "contactForm":
    case "coverPhoto":
    case "cookieChoice":
      return [];
  }
}

/** Texts of a whole page that get an English translation, keyed by field path. */
export function pageTextFields(page: {
  title: string;
  description?: string;
  blocks: PageBlock[];
}): Array<[string, string | undefined]> {
  return [
    ["title", page.title],
    ["description", page.description],
    ...page.blocks.flatMap((b) => blockTexts(b).map(([k, t]): [string, string] => [`blocks.${b.id}.${k}`, t])),
  ];
}

/** The same block with each text passed through `tr(fieldPath, romanian)`. */
export function translateBlock(block: PageBlock, tr: (field: string, ro: string) => string): PageBlock {
  const t = (key: string, ro: string) => tr(`blocks.${block.id}.${key}`, ro);
  switch (block.type) {
    case "hero":
      return {
        ...block,
        title: t("title", block.title),
        subtitle: t("subtitle", block.subtitle),
        buttonLabel: t("buttonLabel", block.buttonLabel),
        button2Label: block.button2Label ? t("button2Label", block.button2Label) : block.button2Label,
        eyebrow: block.eyebrow ? t("eyebrow", block.eyebrow) : block.eyebrow,
      };
    case "litters":
    case "photos":
    case "reviews":
    case "media":
      return { ...block, eyebrow: t("eyebrow", block.eyebrow), title: t("title", block.title) };
    case "breeders":
      return { ...block, eyebrow: t("eyebrow", block.eyebrow), title: t("title", block.title), buttonLabel: t("buttonLabel", block.buttonLabel) };
    case "socials":
      return { ...block, text: t("text", block.text) };
    case "heading":
      return {
        ...block,
        text: t("text", block.text),
        eyebrow: t("eyebrow", block.eyebrow),
        subtitle: block.subtitle ? t("subtitle", block.subtitle) : block.subtitle,
      };
    case "text":
      return { ...block, body: t("body", block.body) };
    case "image":
      return { ...block, caption: t("caption", block.caption) };
    case "button":
      return { ...block, label: t("label", block.label) };
    case "quote":
      return { ...block, text: t("text", block.text) };
    case "columns":
      return {
        ...block,
        columns: block.columns.map((c, i) => ({
          ...c,
          title: t(`columns.${i}.title`, c.title),
          body: t(`columns.${i}.body`, c.body),
        })),
      };
    case "faq":
      return {
        ...block,
        eyebrow: block.eyebrow ? t("eyebrow", block.eyebrow) : block.eyebrow,
        title: t("title", block.title),
        items: block.items.map((item, i) => ({
          q: t(`items.${i}.q`, item.q),
          a: t(`items.${i}.a`, item.a),
        })),
      };
    case "gallery":
    case "divider":
    case "contactForm":
    case "coverPhoto":
    case "cookieChoice":
      return block;
  }
}

/** Links may only go to other pages of the site, the web, e-mail or phone (never scripts). */
export function isSafeHref(href: string): boolean {
  const h = href.trim();
  return /^(https?:\/\/[^\s]+|mailto:[^\s]+|tel:[+\d\s()-]+|\/(?!\/)[^\s]*|#[\w-]*)$/i.test(h);
}

const ID_RE = /^[a-z0-9-]{1,40}$/i;

function tooLong(text: string, max: number): boolean {
  return text.length > max;
}

/** First problem with a page's blocks, in Romanian, or null when everything is fine. */
export function validateBlocks(blocks: PageBlock[]): string | null {
  if (blocks.length > PAGE_LIMITS.blocks) return `O pagină poate avea cel mult ${PAGE_LIMITS.blocks} blocuri.`;
  const ids = new Set<string>();
  for (const [index, b] of blocks.entries()) {
    const where = `Blocul ${index + 1}`;
    if (!ID_RE.test(b.id) || ids.has(b.id)) return `${where} are un identificator invalid.`;
    ids.add(b.id);
    for (const [key, text] of blockTexts(b)) {
      const max = key === "body" || key === "subtitle" || key.endsWith(".body") ? PAGE_LIMITS.long : PAGE_LIMITS.short;
      if (tooLong(text, max)) return `${where}: textul este prea lung.`;
    }
    switch (b.type) {
      case "hero":
        if (b.buttonLabel.trim() && !isSafeHref(b.buttonHref)) return `${where}: linkul butonului nu este valid.`;
        if (b.button2Label?.trim() && !isSafeHref(b.button2Href ?? "")) return `${where}: linkul celui de-al doilea buton nu este valid.`;
        break;
      case "breeders":
        if (b.buttonLabel.trim() && !isSafeHref(b.buttonHref)) return `${where}: linkul butonului nu este valid.`;
        break;
      case "button":
        if (!b.label.trim()) return `${where}: scrie textul butonului.`;
        if (!isSafeHref(b.href)) return `${where}: linkul butonului nu este valid.`;
        break;
      case "gallery":
        if (b.images.length > PAGE_LIMITS.gallery) return `${where}: o galerie poate avea cel mult ${PAGE_LIMITS.gallery} fotografii.`;
        break;
      case "columns":
        if (b.columns.length < PAGE_LIMITS.columnsMin || b.columns.length > PAGE_LIMITS.columnsMax) {
          return `${where}: alege între ${PAGE_LIMITS.columnsMin} și ${PAGE_LIMITS.columnsMax} coloane.`;
        }
        break;
      case "quote":
        if (tooLong(b.author, PAGE_LIMITS.short)) return `${where}: numele autorului este prea lung.`;
        break;
      default:
        break;
    }
  }
  return null;
}

import type { TranslatedTable } from "@/convex/shared/validators.ts";

/** Where each translated text comes from, as the breeder knows it. */
export const TABLE_LABEL: Record<TranslatedTable, string> = {
  kennel: "Setări canisă",
  breeds: "Rase",
  litters: "Fătări",
  galleryPhotos: "Galerie",
  reviews: "Recenzii",
  mediaAppearances: "Apariții media",
  compatQuestions: "Test de compatibilitate",
  compatVerdicts: "Rezultatele testului",
  waitlistQuestions: "Formular de rezervare",
  buyerQuestions: "Întrebări din rezervare",
  blogPosts: "Blog",
  pages: "Pagini",
  seoSettings: "SEO",
  dogs: "Caracter pui",
  temperamentTests: "Teste temperament",
};

const FIELD_LABEL: Record<string, string> = {
  tagline: "Motto",
  breed: "Rasa",
  about: "Despre",
  description: "Descriere",
  caption: "Legendă",
  body: "Text",
  section: "Secțiune",
  label: "Întrebare",
  help: "Ajutor",
  options: "Opțiuni (una pe rând)",
  title: "Titlu",
  subtitle: "Subtitlu",
  excerpt: "Rezumat",
  eyebrow: "Supratitlu",
  text: "Text",
  buttonLabel: "Text buton",
  "seo.title": "Titlu în Google",
  "seo.description": "Descriere în Google",
  defaultDescription: "Descriere implicită",
  areaServed: "Zonă deservită",
};

const FIXED_PAGE_LABEL: Record<string, string> = { blog: "Blog", waitlist: "Rezervări", compat: "Test de compatibilitate" };

/** "options.A.meaning" → "Varianta A · explicație"; "blocks.x.columns.1.title" → "Bloc · coloana 2 · Titlu". */
export function fieldLabel(field: string): string {
  const option = /^options\.([ABC])\.(text|meaning)$/.exec(field);
  if (option) return `Varianta ${option[1]}${option[2] === "meaning" ? " · explicație" : ""}`;
  const column = /^blocks\.[^.]+\.columns\.(\d+)\.(\w+)$/.exec(field);
  if (column) return `Bloc · coloana ${Number(column[1]) + 1} · ${FIELD_LABEL[column[2]] ?? column[2]}`;
  const block = /^blocks\.[^.]+\.(\w+)$/.exec(field);
  if (block) return `Bloc · ${FIELD_LABEL[block[1]] ?? block[1]}`;
  const fixed = /^fixedPages\.(\w+)\.(title|description)$/.exec(field);
  if (fixed) return `${FIXED_PAGE_LABEL[fixed[1]] ?? fixed[1]} · ${fixed[2] === "title" ? "Titlu în Google" : "Descriere în Google"}`;
  return FIELD_LABEL[field] ?? field;
}

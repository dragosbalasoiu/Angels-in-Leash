import { v, type Infer } from "convex/values";

// Select values are stored as diacritic-free codes; UI labels live in src/lib/labels.ts.

export const roleV = v.union(v.literal("breeder"), v.literal("owner"));
export const sexV = v.union(v.literal("mascul"), v.literal("femela"));
export const dogKindV = v.union(v.literal("reproducator"), v.literal("pui"), v.literal("extern"));
export const dogStatusV = v.union(
  v.literal("activ"),
  v.literal("retras"),
  v.literal("disponibil"),
  v.literal("rezervat"),
  v.literal("vandut"),
);
export const litterStatusV = v.union(
  v.literal("planificata"),
  v.literal("confirmata"),
  v.literal("nascuta"),
  v.literal("finalizata"),
);
export const healthTypeV = v.union(
  v.literal("vaccin"),
  v.literal("deparazitare"),
  v.literal("control"),
  v.literal("test"),
  v.literal("tratament"),
);
export const documentKindV = v.union(
  v.literal("contract"),
  v.literal("pedigree"),
  v.literal("carnet"),
  v.literal("certificat"),
  v.literal("altele"),
);
export const sexPrefV = v.union(
  v.literal("mascul"),
  v.literal("femela"),
  v.literal("oricare"),
);
export const waitlistStatusV = v.union(
  v.literal("in_asteptare"),
  v.literal("confirmat"),
  v.literal("alocat"),
  v.literal("arhivat"),
  v.literal("anulat"),
);
export const questionKindV = v.union(
  v.literal("text"),
  v.literal("textarea"),
  v.literal("select"),
  v.literal("yesno"),
);
export const letterV = v.union(v.literal("A"), v.literal("B"), v.literal("C"));
export const contractStatusV = v.union(
  v.literal("trimis"),
  v.literal("semnat"),
  v.literal("anulat"),
);
export const financeTypeV = v.union(
  v.literal("incasare"),
  v.literal("cheltuiala"),
);
export const financeCategoryV = v.union(
  v.literal("avans"),
  v.literal("vanzare_pui"),
  v.literal("taxa_monta"),
  v.literal("alte_incasari"),
  v.literal("hrana"),
  v.literal("veterinar"),
  v.literal("monta"),
  v.literal("inscrieri"),
  v.literal("echipamente"),
  v.literal("transport"),
  v.literal("publicitate"),
  v.literal("utilitati"),
  v.literal("alte_cheltuieli"),
);
export const galleryCategoryV = v.union(
  v.literal("canisa"),
  v.literal("proprietari"),
);

export const localeV = v.union(v.literal("ro"), v.literal("en"));
// Tables whose public texts get an English translation.
export const translatedTableV = v.union(
  v.literal("kennel"),
  v.literal("breeds"),
  v.literal("litters"),
  v.literal("galleryPhotos"),
  v.literal("reviews"),
  v.literal("mediaAppearances"),
  v.literal("compatQuestions"),
  v.literal("compatVerdicts"),
  v.literal("waitlistQuestions"),
  v.literal("buyerQuestions"),
  v.literal("blogPosts"),
  v.literal("pages"),
  v.literal("seoSettings"),
  v.literal("dogs"),
  v.literal("temperamentTests"),
);
export const postStatusV = v.union(v.literal("ciorna"), v.literal("publicat"));
export type PostStatus = Infer<typeof postStatusV>;

export type Locale = Infer<typeof localeV>;
export type TranslatedTable = Infer<typeof translatedTableV>;
export type Role = Infer<typeof roleV>;
export type Sex = Infer<typeof sexV>;
export type DogKind = Infer<typeof dogKindV>;
export type DogStatus = Infer<typeof dogStatusV>;
export type LitterStatus = Infer<typeof litterStatusV>;
export type HealthType = Infer<typeof healthTypeV>;
export type DocumentKind = Infer<typeof documentKindV>;
export type SexPref = Infer<typeof sexPrefV>;
export type WaitlistStatus = Infer<typeof waitlistStatusV>;
export type QuestionKind = Infer<typeof questionKindV>;
export type Letter = Infer<typeof letterV>;
export type ContractStatus = Infer<typeof contractStatusV>;
export type FinanceType = Infer<typeof financeTypeV>;
export type FinanceCategory = Infer<typeof financeCategoryV>;
export type GalleryCategory = Infer<typeof galleryCategoryV>;

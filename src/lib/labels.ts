import type {
  ContractStatus,
  DocumentKind,
  DogStatus,
  FinanceCategory,
  FinanceType,
  HealthType,
  LitterStatus,
  QuestionKind,
  Sex,
  SexPref,
  WaitlistStatus,
} from "@/convex/shared/validators.ts";
import type { PriceSource } from "@/convex/shared/finance.ts";

export const SEX_PREF_LABEL: Record<SexPref, string> = {
  mascul: "Mascul",
  femela: "Femelă",
  oricare: "Oricare",
};

export const WAITLIST_STATUS_LABEL: Record<WaitlistStatus, string> = {
  in_asteptare: "În așteptare",
  confirmat: "Confirmat",
  alocat: "Pui alocat",
  arhivat: "Arhivat",
  anulat: "Anulat",
};

export const WAITLIST_STATUSES: WaitlistStatus[] = ["in_asteptare", "confirmat", "alocat", "arhivat", "anulat"];

export const QUESTION_KIND_LABEL: Record<QuestionKind, string> = {
  text: "Text scurt",
  textarea: "Text lung",
  select: "Listă de opțiuni",
  yesno: "Da / Nu",
};

export const QUESTION_KINDS: QuestionKind[] = ["text", "textarea", "select", "yesno"];

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
  trimis: "trimis",
  semnat: "semnat",
  anulat: "anulat",
};

export const CONTRACT_STATUS_TONE: Record<ContractStatus, Tone> = {
  trimis: "wait",
  semnat: "ok",
  anulat: "neutral",
};

export const CONTRACT_STATUSES: ContractStatus[] = ["trimis", "semnat", "anulat"];

/** Temperament level = majority score of the puppy test. */
export const LEVEL_LABEL: Record<number, string> = {
  1: "1 · Fugar",
  2: "2 · Timid",
  3: "3 · Echilibrat",
  4: "4 · Impulsiv",
  5: "5 · Reactiv",
};

export const SEX_LABEL: Record<Sex, string> = {
  mascul: "Mascul",
  femela: "Femelă",
};

export const DOG_STATUS_LABEL: Record<DogStatus, string> = {
  activ: "Activ",
  retras: "Retras",
  disponibil: "Disponibil",
  rezervat: "Rezervat",
  vandut: "La proprietar",
};

export const LITTER_STATUS_LABEL: Record<LitterStatus, string> = {
  planificata: "Planificată",
  confirmata: "Confirmată",
  nascuta: "Născută",
  finalizata: "Finalizată",
};

export type Tone = "ok" | "wait" | "alert" | "info" | "neutral";

export const LITTER_STATUS_TONE: Record<LitterStatus, Tone> = {
  planificata: "info",
  confirmata: "wait",
  nascuta: "ok",
  finalizata: "neutral",
};

export const DOG_STATUS_TONE: Record<DogStatus, Tone> = {
  activ: "ok",
  retras: "neutral",
  disponibil: "ok",
  rezervat: "wait",
  vandut: "info",
};

export const HEALTH_TYPE_LABEL: Record<HealthType, string> = {
  vaccin: "Vaccin",
  deparazitare: "Deparazitare",
  control: "Control",
  test: "Test",
  tratament: "Tratament",
};

export const DOCUMENT_KIND_LABEL: Record<DocumentKind, string> = {
  contract: "Contract",
  pedigree: "Pedigree",
  carnet: "Carnet de sănătate",
  certificat: "Certificat",
  altele: "Altele",
};

export const WAITLIST_STATUS_TONE: Record<WaitlistStatus, Tone> = {
  in_asteptare: "wait",
  confirmat: "ok",
  alocat: "info",
  arhivat: "neutral",
  anulat: "alert",
};

export const FINANCE_TYPE_LABEL: Record<FinanceType, string> = {
  incasare: "Încasare",
  cheltuiala: "Cheltuială",
};

export const FINANCE_CATEGORY_LABEL: Record<FinanceCategory, string> = {
  avans: "Avans",
  vanzare_pui: "Vânzare pui",
  taxa_monta: "Taxă montă",
  alte_incasari: "Alte încasări",
  hrana: "Hrană",
  veterinar: "Veterinar",
  monta: "Montă",
  inscrieri: "Înscrieri",
  echipamente: "Echipamente",
  transport: "Transport",
  publicitate: "Publicitate",
  utilitati: "Utilități",
  alte_cheltuieli: "Alte cheltuieli",
};

export const PRICE_SOURCE_LABEL: Record<PriceSource, string> = {
  convenit: "preț convenit",
  contract: "din contract",
  pui: "prețul puiului",
  fatare: "prețul fătării",
};

/** Statuses that make sense for each kind of dog. */
export const BREEDER_STATUSES: DogStatus[] = ["activ", "retras"];
export const PUPPY_STATUSES: DogStatus[] = ["disponibil", "rezervat", "vandut", "retras"];
export const LITTER_STATUSES: LitterStatus[] = ["planificata", "confirmata", "nascuta", "finalizata"];
export const HEALTH_TYPES: HealthType[] = ["vaccin", "deparazitare", "control", "test", "tratament"];
export const DOCUMENT_KINDS: DocumentKind[] = ["contract", "pedigree", "carnet", "certificat", "altele"];

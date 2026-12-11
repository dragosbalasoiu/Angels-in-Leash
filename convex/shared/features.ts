import { v, type Infer } from "convex/values";

export const PLAN_KEYS = ["starter", "pro", "bespoke"] as const;
export const planV = v.union(
  v.literal("starter"),
  v.literal("pro"),
  v.literal("bespoke"),
);
export type PlanKey = Infer<typeof planV>;

export const FEATURE_KEYS = [
  "waitlist",
  "compatQuiz",
  "temperament",
  "heatAndMating",
  "puppyTracking",
  "contracts",
  "ownerPortal",
  "finance",
  "notifications",
  "blog",
  "translations",
  "mediaAppearances",
  "externalPets",
  "gallery",
  "reviews",
  "customPages",
] as const;
export type FeatureKey = (typeof FEATURE_KEYS)[number];
export type KennelFeatures = Record<FeatureKey, boolean>;

export const FEATURE_META: Record<
  FeatureKey,
  { label: string; description: string }
> = {
  waitlist: {
    label: "Listă de așteptare",
    description: "Formular detaliat de rezervare, statusuri și alocare pui.",
  },
  compatQuiz: {
    label: "Chestionare compatibilitate",
    description: "Test public de compatibilitate și întrebări de selecție cumpărători.",
  },
  temperament: {
    label: "Testare temperament",
    description: "Evaluare temperament pui și scoruri per cuib.",
  },
  heatAndMating: {
    label: "Călduri și monte",
    description: "Monitorizare călduri, progesteron, planificare monte și COI.",
  },
  puppyTracking: {
    label: "Fișe detaliate pui",
    description: "Grafice greutate, comparație între cuiburi și jurnal pui.",
  },
  contracts: {
    label: "Contracte online",
    description: "Șabloane contracte, semnare electronică și verificare hash.",
  },
  ownerPortal: {
    label: "Portal proprietari",
    description: "Acces proprietari la câinele lor, documente și sănătate.",
  },
  finance: {
    label: "Finanțe",
    description: "Registru încasări/cheltuieli, avansuri și profit pe cuib.",
  },
  notifications: {
    label: "Notificări automate",
    description: "Reguli de email pentru vaccinuri, deparazitări, călduri și plăți.",
  },
  blog: {
    label: "Blog",
    description: "Articole și jurnal public de canisă.",
  },
  translations: {
    label: "Traduceri RO → EN",
    description: "Traducere automată și editare manuală pentru versiunea în engleză.",
  },
  mediaAppearances: {
    label: "Apariții media",
    description: "Secțiune publică și administrare interviuri, articole și apariții în presă.",
  },
  externalPets: {
    label: "Animale proprii în portal",
    description: "Permite proprietarilor să adauge și alte animale personale în portalul lor.",
  },
  gallery: {
    label: "Galerie foto",
    description: "Galerie foto publică (canisă și proprietari) și administrare imagini.",
  },
  reviews: {
    label: "Recenzii",
    description: "Recenzii și testimoniale ale familiilor pe site-ul public.",
  },
  customPages: {
    label: "Pagini personalizate",
    description: "Editor de pagini personalizate (/p/...) și linkuri custom în meniu.",
  },
};

const ALL_PRO_FEATURES: KennelFeatures = {
  waitlist: true,
  compatQuiz: true,
  temperament: true,
  heatAndMating: true,
  puppyTracking: true,
  contracts: true,
  ownerPortal: true,
  finance: true,
  notifications: true,
  blog: true,
  translations: true,
  mediaAppearances: true,
  externalPets: true,
  gallery: true,
  reviews: true,
  customPages: true,
};

const STARTER_FEATURES: KennelFeatures = {
  waitlist: false,
  compatQuiz: false,
  temperament: false,
  heatAndMating: false,
  puppyTracking: false,
  contracts: false,
  ownerPortal: false,
  finance: false,
  notifications: false,
  blog: false,
  translations: true,
  mediaAppearances: true,
  externalPets: false,
  gallery: true,
  reviews: true,
  customPages: false,
};

export const PLAN_CONFIG: Record<
  PlanKey,
  { label: string; maxBreeds: number; features: KennelFeatures }
> = {
  starter: {
    label: "Pachet de bază (Starter)",
    maxBreeds: 1,
    features: STARTER_FEATURES,
  },
  pro: {
    label: "Pachet Pro + Platformă Canisă",
    maxBreeds: 3,
    features: ALL_PRO_FEATURES,
  },
  bespoke: {
    label: "Pachet Personalizat (Bespoke)",
    maxBreeds: 3,
    features: ALL_PRO_FEATURES,
  },
};

export type ResolvedKennelConfig = {
  plan: PlanKey;
  maxBreeds: number;
  features: KennelFeatures;
};

export function isFeatureKey(key: string): key is FeatureKey {
  return (FEATURE_KEYS as readonly string[]).includes(key);
}

/** Resolves effective plan, breed limit and feature flags from a kennel record. */
export function resolveKennelConfig(
  kennel: {
    plan?: PlanKey;
    maxBreeds?: number;
    features?: Record<string, boolean>;
  } | null | undefined,
): ResolvedKennelConfig {
  const plan: PlanKey = kennel?.plan ?? "pro";
  const base = PLAN_CONFIG[plan];
  const features: KennelFeatures = { ...base.features };
  if (kennel?.features) {
    for (const [k, v] of Object.entries(kennel.features)) {
      if (isFeatureKey(k) && typeof v === "boolean") {
        features[k] = v;
      }
    }
  }
  const maxBreeds =
    typeof kennel?.maxBreeds === "number" && kennel.maxBreeds >= 1
      ? Math.min(10, Math.floor(kennel.maxBreeds))
      : base.maxBreeds;
  return { plan, maxBreeds, features };
}

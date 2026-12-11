import type { FeatureKey, KennelFeatures } from "@/convex/shared/features.ts";
import type { Locale } from "@/lib/i18n/locale.ts";
import type { FileRouteTypes } from "@/routeTree.gen.ts";

export type NavItem = {
  label: string;
  to: FileRouteTypes["to"];
  params?: Record<string, string>;
  feature?: FeatureKey;
  superadminOnly?: boolean;
};

type Site = {
  name: string;
  tagline: string;
  portalNav: NavItem[];
  adminNav: NavItem[];
};

/** Fallback identity; the live name, logo and tagline come from the kennel record. */
export const site: Site = {
  name: "Canisă",
  tagline: "Câini crescuți responsabil în familie",
  portalNav: [
    { label: "Câinii mei", to: "/portal", feature: "ownerPortal" },
    { label: "Rezervări", to: "/portal/rezervari", feature: "ownerPortal" },
    { label: "Contracte", to: "/portal/contracte", feature: "contracts" },
    { label: "Cont", to: "/portal/cont" },
  ],
  adminNav: [
    { label: "Dashboard", to: "/admin" },
    { label: "Rase", to: "/admin/rase" },
    { label: "Reproducători", to: "/admin/caini" },
    { label: "Fătări", to: "/admin/fatari" },
    { label: "Monte", to: "/admin/monte", feature: "heatAndMating" },
    { label: "Temperament", to: "/admin/temperament", feature: "temperament" },
    { label: "Rezervări", to: "/admin/lista-asteptare", feature: "waitlist" },
    { label: "Chestionare", to: "/admin/compatibilitate", feature: "compatQuiz" },
    { label: "Contracte", to: "/admin/contracte", feature: "contracts" },
    { label: "Finanțe", to: "/admin/finante", feature: "finance" },
    { label: "Proprietari", to: "/admin/proprietari", feature: "ownerPortal" },
    { label: "Galerie", to: "/admin/galerie", feature: "gallery" },
    { label: "Apariții media", to: "/admin/aparitii-media", feature: "mediaAppearances" },
    { label: "Ghiduri", to: "/admin/ghiduri", feature: "blog" },
    { label: "Pagini", to: "/admin/pagini", feature: "customPages" },
    { label: "Recenzii", to: "/admin/recenzii", feature: "reviews" },
    { label: "Mesaje", to: "/admin/mesaje" },
    { label: "Notificări", to: "/admin/notificari", feature: "notifications" },
    { label: "Traduceri", to: "/admin/traduceri", feature: "translations" },
    { label: "Setări", to: "/admin/setari" },
    { label: "Cont", to: "/admin/cont" },
    { label: "Superadmin", to: "/admin/superadmin", superadminOnly: true },
  ],
};

export function filterNavByFeatures(items: NavItem[], features: KennelFeatures, isSuperadmin = false): NavItem[] {
  const allowSuperadmin = isSuperadmin && import.meta.env.VITE_DEMO_MODE !== "true";
  return items.filter((item) => (!item.feature || features[item.feature]) && (!item.superadminOnly || allowSuperadmin));
}

export function buildPublicNav(
  locale: Locale,
  breeds: Array<{ slug: string; name: string; shortName: string | null }>,
  features: KennelFeatures,
): NavItem[] {
  const ro = locale === "ro";
  const breedItem: NavItem[] =
    breeds.length === 1
      ? [
          {
            label: breeds[0].shortName ?? breeds[0].name,
            to: "/rase/$slug",
            params: { slug: breeds[0].slug },
          },
        ]
      : breeds.length > 1
        ? [{ label: ro ? "Rase" : "Breeds", to: "/rase" }]
        : [];

  const items: NavItem[] = [
    { label: ro ? "Acasă" : "Home", to: "/" },
    ...breedItem,
    {
      label: ro ? "Test de compatibilitate" : "Compatibility test",
      to: "/chestionar-compatibilitate",
      feature: "compatQuiz",
    },
    {
      label: ro ? "Rezervări" : "Reservations",
      to: "/lista-asteptare",
      feature: "waitlist",
    },
    { label: ro ? "Ghiduri" : "Guides", to: "/ghiduri", feature: "blog" },
    { label: ro ? "Apariții media" : "Media", to: "/aparitii-media", feature: "mediaAppearances" },
    { label: "Contact", to: "/contact" },
  ];
  return filterNavByFeatures(items, features);
}

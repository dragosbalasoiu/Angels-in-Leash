import { v, type Infer } from "convex/values";

export const THEME_PRESETS = [
  "royal-velvet",
  "velvet-alabaster",
  "velvet-gold",
  "moss-paper",
  "airy-forest",
  "slate-editorial",
  "warm-terracotta",
  "custom",
] as const;
export const themePresetV = v.union(
  v.literal("royal-velvet"),
  v.literal("velvet-alabaster"),
  v.literal("velvet-gold"),
  v.literal("moss-paper"),
  v.literal("airy-forest"),
  v.literal("slate-editorial"),
  v.literal("warm-terracotta"),
  v.literal("custom"),
);
export type ThemePreset = Infer<typeof themePresetV>;

export const HEADING_FONTS = [
  "dm-sans",
  "fraunces",
  "newsreader",
  "playfair",
  "inter",
] as const;
export const headingFontV = v.union(
  v.literal("dm-sans"),
  v.literal("fraunces"),
  v.literal("newsreader"),
  v.literal("playfair"),
  v.literal("inter"),
);
export type HeadingFont = Infer<typeof headingFontV>;

export const BODY_FONTS = ["dm-sans", "inter", "plus-jakarta"] as const;
export const bodyFontV = v.union(
  v.literal("dm-sans"),
  v.literal("inter"),
  v.literal("plus-jakarta"),
);
export type BodyFont = Infer<typeof bodyFontV>;

export const THEME_RADII = ["sharp", "soft", "rounded"] as const;
export const themeRadiusV = v.union(
  v.literal("sharp"),
  v.literal("soft"),
  v.literal("rounded"),
);
export type ThemeRadius = Infer<typeof themeRadiusV>;

export const HEADER_STYLES = ["sticky", "centered", "minimal"] as const;
export const headerStyleV = v.union(
  v.literal("sticky"),
  v.literal("centered"),
  v.literal("minimal"),
);
export type HeaderStyle = Infer<typeof headerStyleV>;

export const FOOTER_STYLES = ["columns", "compact"] as const;
export const footerStyleV = v.union(v.literal("columns"), v.literal("compact"));
export type FooterStyle = Infer<typeof footerStyleV>;

export const kennelThemeV = v.object({
  preset: v.optional(themePresetV),
  primary: v.optional(v.string()),
  accent: v.optional(v.string()),
  background: v.optional(v.string()),
  foreground: v.optional(v.string()),
  fontHeading: v.optional(headingFontV),
  fontBody: v.optional(bodyFontV),
  radius: v.optional(themeRadiusV),
  headerStyle: v.optional(headerStyleV),
  footerStyle: v.optional(footerStyleV),
});
export type KennelThemeInput = Infer<typeof kennelThemeV>;

export type ResolvedTheme = {
  preset: ThemePreset;
  primary: string;
  accent: string;
  background: string;
  foreground: string;
  fontHeading: HeadingFont;
  fontBody: BodyFont;
  radius: ThemeRadius;
  headerStyle: HeaderStyle;
  footerStyle: FooterStyle;
};

export const THEME_PRESET_META: Record<
  Exclude<ThemePreset, "custom">,
  { label: string; description: string; theme: Omit<ResolvedTheme, "preset"> }
> = {
  "moss-paper": {
    label: "Moss & Paper",
    description: "Hârtie caldă, cerneală închisă și accent verde mușchi.",
    theme: {
      primary: "#2f5d4a",
      accent: "#eaf3ee",
      background: "#faf8f3",
      foreground: "#1f2933",
      fontHeading: "dm-sans",
      fontBody: "dm-sans",
      radius: "soft",
      headerStyle: "sticky",
      footerStyle: "columns",
    },
  },
  "airy-forest": {
    label: "Airy Forest",
    description: "Canvas alb pur, linii curate și accent verde pădure.",
    theme: {
      primary: "#25523b",
      accent: "#eaf3ee",
      background: "#ffffff",
      foreground: "#121714",
      fontHeading: "newsreader",
      fontBody: "dm-sans",
      radius: "sharp",
      headerStyle: "sticky",
      footerStyle: "columns",
    },
  },
  "slate-editorial": {
    label: "Slate Editorial",
    description: "Tonuri neutre reci cu tipografie editorială clasică.",
    theme: {
      primary: "#273b4f",
      accent: "#e9eff5",
      background: "#fbfcfd",
      foreground: "#17212b",
      fontHeading: "playfair",
      fontBody: "inter",
      radius: "soft",
      headerStyle: "centered",
      footerStyle: "columns",
    },
  },
  "warm-terracotta": {
    label: "Warm Terracotta",
    description: "Tonuri pământii calde pentru canise de familie.",
    theme: {
      primary: "#8c4a32",
      accent: "#f7ebe6",
      background: "#fcf9f5",
      foreground: "#2b211c",
      fontHeading: "fraunces",
      fontBody: "plus-jakarta",
      radius: "rounded",
      headerStyle: "sticky",
      footerStyle: "columns",
    },
  },
  "velvet-gold": {
    label: "Velvet Plum & Gold",
    description: "Prună catifelată, auriu champagne și ivoriu cald pentru un aspect rafinat de lux.",
    theme: {
      primary: "#4d0a2e",
      accent: "#f5ecde",
      background: "#fbf9f5",
      foreground: "#1f141b",
      fontHeading: "playfair",
      fontBody: "plus-jakarta",
      radius: "soft",
      headerStyle: "sticky",
      footerStyle: "columns",
    },
  },
  "royal-velvet": {
    label: "Royal Velvet (Dark Luxury)",
    description: "Fundal închis Midnight Plum, accente Metallic Gold și atmosferă de galerie privată.",
    theme: {
      primary: "#d4af67",
      accent: "#2a081b",
      background: "#190510",
      foreground: "#f5efe6",
      fontHeading: "playfair",
      fontBody: "plus-jakarta",
      radius: "soft",
      headerStyle: "sticky",
      footerStyle: "columns",
    },
  },
  "velvet-alabaster": {
    label: "Velvet & Alabaster (Luminos)",
    description: "Fundal luminos Warm Alabaster, linii aurii fine și Velvet Plum folosit selectiv.",
    theme: {
      primary: "#4d0a2e",
      accent: "#f3ece1",
      background: "#fbf8f3",
      foreground: "#1f141b",
      fontHeading: "playfair",
      fontBody: "plus-jakarta",
      radius: "sharp",
      headerStyle: "sticky",
      footerStyle: "columns",
    },
  },
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidHex(value: string | undefined): value is string {
  return typeof value === "string" && HEX_RE.test(value.trim());
}

function cleanHex(value: string | undefined, fallback: string): string {
  return isValidHex(value) ? value.trim().toLowerCase() : fallback;
}

export function resolveTheme(raw: KennelThemeInput | null | undefined): ResolvedTheme {
  const preset: ThemePreset = raw?.preset ?? "moss-paper";
  const basePreset = preset === "custom" ? "moss-paper" : preset;
  const base = THEME_PRESET_META[basePreset].theme;
  return {
    preset,
    primary: cleanHex(raw?.primary, base.primary),
    accent: cleanHex(raw?.accent, base.accent),
    background: cleanHex(raw?.background, base.background),
    foreground: cleanHex(raw?.foreground, base.foreground),
    fontHeading: raw?.fontHeading ?? base.fontHeading,
    fontBody: raw?.fontBody ?? base.fontBody,
    radius: raw?.radius ?? base.radius,
    headerStyle: raw?.headerStyle ?? base.headerStyle,
    footerStyle: raw?.footerStyle ?? base.footerStyle,
  };
}

const FONT_STACK: Record<HeadingFont | BodyFont, string> = {
  "dm-sans": '"DM Sans", ui-sans-serif, system-ui, sans-serif',
  inter: '"Inter", ui-sans-serif, system-ui, sans-serif',
  "plus-jakarta": '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  fraunces: '"Fraunces", ui-serif, Georgia, serif',
  newsreader: '"Newsreader", ui-serif, Georgia, serif',
  playfair: '"Playfair Display", ui-serif, Georgia, serif',
};

const GOOGLE_FONT_QUERY: Record<HeadingFont | BodyFont, string> = {
  "dm-sans": "family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000",
  inter: "family=Inter:wght@400;500;600;700",
  "plus-jakarta": "family=Plus+Jakarta+Sans:wght@400;500;600;700",
  fraunces: "family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700",
  newsreader: "family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400",
  playfair: "family=Playfair+Display:wght@500;600;700",
};

const RADIUS_VALUE: Record<ThemeRadius, string> = {
  sharp: "0.35rem",
  soft: "0.625rem",
  rounded: "0.95rem",
};

/** Relative luminance of a 6-digit hex color (0..1) for accessible contrast picks. */
function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrastText(hex: string): string {
  return luminance(hex) > 0.42 ? "#141816" : "#fcfcfb";
}

export function googleFontsHref(theme: ResolvedTheme): string {
  const families = new Set<string>([
    GOOGLE_FONT_QUERY[theme.fontBody],
    GOOGLE_FONT_QUERY[theme.fontHeading],
    "family=Geist+Mono:wght@400;500",
  ]);
  return `https://fonts.googleapis.com/css2?${[...families].join("&")}&display=swap`;
}

export function themeCssVars(theme: ResolvedTheme): Record<string, string> {
  const primaryFg = contrastText(theme.primary);
  const accentFg = contrastText(theme.accent);
  const headingFont = FONT_STACK[theme.fontHeading];
  const bodyFont = FONT_STACK[theme.fontBody];
  const darkBg = luminance(theme.background) < 0.2;
  return {
    "--radius": RADIUS_VALUE[theme.radius],
    "--primary": theme.primary,
    "--primary-foreground": primaryFg,
    "--ring": theme.primary,
    "--accent": theme.accent,
    "--accent-foreground": accentFg,
    "--background": theme.background,
    "--foreground": theme.foreground,
    "--card": darkBg ? "#240717" : "#ffffff",
    "--card-foreground": theme.foreground,
    "--popover": darkBg ? "#240717" : "#ffffff",
    "--popover-foreground": theme.foreground,
    "--secondary": darkBg ? "#2a081b" : "#f3ece1",
    "--secondary-foreground": theme.foreground,
    "--muted": darkBg ? "#2a081b" : "#f3ece1",
    "--muted-foreground": darkBg ? "#cfc4ba" : "#5e4b56",
    "--border": darkBg ? "rgba(212, 175, 103, 0.24)" : "rgba(198, 155, 71, 0.30)",
    "--input": darkBg ? "rgba(212, 175, 103, 0.30)" : "rgba(198, 155, 71, 0.35)",
    "--luxury-gold": darkBg ? "#d4af67" : "#c69b47",
    "--sidebar": darkBg ? "#14030c" : "#f7f3eb",
    "--sidebar-foreground": theme.foreground,
    "--sidebar-primary": theme.primary,
    "--sidebar-primary-foreground": primaryFg,
    "--sidebar-accent": theme.accent,
    "--sidebar-accent-foreground": accentFg,
    "--sidebar-border": darkBg ? "rgba(212, 175, 103, 0.22)" : "rgba(198, 155, 71, 0.28)",
    "--sidebar-ring": theme.primary,
    "--chart-1": theme.primary,
    "--font-sans": bodyFont,
    "--font-display": headingFont,
    "--font-serif": headingFont,
  };
}

export function themeStyleText(theme: ResolvedTheme): string {
  const vars = themeCssVars(theme);
  const entries = Object.entries(vars)
    .map(([k, val]) => `${k}:${val};`)
    .join("");
  return `:root{${entries}}`;
}

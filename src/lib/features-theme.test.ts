import { describe, expect, it } from "vitest";
import {
  FEATURE_KEYS,
  PLAN_CONFIG,
  resolveKennelConfig,
} from "@/convex/shared/features.ts";
import {
  googleFontsHref,
  isValidHex,
  resolveTheme,
  themeCssVars,
  themeStyleText,
} from "@/convex/shared/theme.ts";

describe("resolveKennelConfig", () => {
  it("defaults to pro when kennel or plan is missing", () => {
    const cfg = resolveKennelConfig(null);
    expect(cfg.plan).toBe("pro");
    expect(cfg.maxBreeds).toBe(3);
    for (const k of FEATURE_KEYS) {
      expect(cfg.features[k]).toBe(true);
    }
  });

  it("gives starter 1 breed and disables pro-only modules except translations", () => {
    const cfg = resolveKennelConfig({ plan: "starter" });
    expect(cfg.maxBreeds).toBe(1);
    expect(cfg.features.translations).toBe(true);
    expect(cfg.features.waitlist).toBe(false);
    expect(cfg.features.compatQuiz).toBe(false);
    expect(cfg.features.contracts).toBe(false);
    expect(cfg.features.ownerPortal).toBe(false);
    expect(cfg.features.finance).toBe(false);
  });

  it("keeps pro and bespoke feature sets identical", () => {
    expect(PLAN_CONFIG.bespoke.features).toEqual(PLAN_CONFIG.pro.features);
    expect(PLAN_CONFIG.bespoke.maxBreeds).toBe(PLAN_CONFIG.pro.maxBreeds);
  });

  it("applies per-kennel feature and maxBreeds overrides", () => {
    const cfg = resolveKennelConfig({
      plan: "starter",
      maxBreeds: 2,
      features: { blog: true, waitlist: true, unknownKey: true },
    });
    expect(cfg.maxBreeds).toBe(2);
    expect(cfg.features.blog).toBe(true);
    expect(cfg.features.waitlist).toBe(true);
    expect(cfg.features.finance).toBe(false);
  });
});

describe("theme helpers", () => {
  it("resolves airy-forest preset and generates css vars", () => {
    const theme = resolveTheme({ preset: "airy-forest" });
    expect(theme.primary).toBe("#25523b");
    expect(theme.background).toBe("#ffffff");
    expect(theme.fontHeading).toBe("newsreader");
    const vars = themeCssVars(theme);
    expect(vars["--primary"]).toBe("#25523b");
    expect(vars["--primary-foreground"]).toBe("#fcfcfb");
    expect(themeStyleText(theme)).toContain(":root{");
    expect(googleFontsHref(theme)).toContain("Newsreader");
  });

  it("falls back to preset colors for invalid hex inputs", () => {
    expect(isValidHex("#25523B")).toBe(true);
    expect(isValidHex("not-a-hex")).toBe(false);
    const theme = resolveTheme({ preset: "moss-paper", primary: "invalid" });
    expect(theme.primary).toBe("#2f5d4a");
  });

  it("resolves velvet-gold luxury preset with playfair and plus-jakarta", () => {
    const theme = resolveTheme({ preset: "velvet-gold" });
    expect(theme.primary).toBe("#4d0a2e");
    expect(theme.accent).toBe("#f5ecde");
    expect(theme.background).toBe("#fbf9f5");
    expect(theme.fontHeading).toBe("playfair");
    expect(theme.fontBody).toBe("plus-jakarta");
    expect(googleFontsHref(theme)).toContain("Playfair+Display");
  });
});

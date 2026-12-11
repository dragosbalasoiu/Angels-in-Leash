import { useState } from "react";
import { useMutation } from "convex/react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import {
  BODY_FONTS,
  FOOTER_STYLES,
  HEADER_STYLES,
  HEADING_FONTS,
  THEME_PRESETS,
  THEME_PRESET_META,
  THEME_RADII,
  resolveTheme,
  type BodyFont,
  type FooterStyle,
  type HeaderStyle,
  type HeadingFont,
  type ResolvedTheme,
  type ThemePreset,
  type ThemeRadius,
} from "@/convex/shared/theme.ts";
import SettingsCard from "@/components/account/settings-card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

const FONT_LABELS: Record<HeadingFont | BodyFont, string> = {
  "dm-sans": "DM Sans",
  inter: "Inter",
  "plus-jakarta": "Plus Jakarta Sans",
  fraunces: "Fraunces (Serif)",
  newsreader: "Newsreader (Editorial)",
  playfair: "Playfair Display (Serif)",
};

const RADIUS_LABELS: Record<ThemeRadius, string> = {
  sharp: "Drept / Arhitectural",
  soft: "Moderat (implicit)",
  rounded: "Rotunjit / Cald",
};

const HEADER_LABELS: Record<HeaderStyle, string> = {
  sticky: "Fix sus (Sticky)",
  centered: "Logo stânga, meniu centrat",
  minimal: "Simplu (fără sticky)",
};

const FOOTER_LABELS: Record<FooterStyle, string> = {
  columns: "3 coloane (complet)",
  compact: "Compact (1 linie)",
};

export default function ThemeSettings({
  initial,
  disabled,
}: {
  initial: ResolvedTheme;
  disabled: boolean;
}) {
  const saveTheme = useMutation(api.admin.settings.saveTheme);
  const [theme, setTheme] = useState<ResolvedTheme>(initial);
  const [saving, setSaving] = useState(false);

  const selectPreset = (preset: Exclude<ThemePreset, "custom">) => {
    setTheme({ preset, ...THEME_PRESET_META[preset].theme });
  };

  const updateField = <K extends keyof ResolvedTheme>(key: K, value: ResolvedTheme[K]) => {
    setTheme((prev) => ({
      ...prev,
      preset: key === "preset" ? (value as ThemePreset) : "custom",
      [key]: value,
    }));
  };

  const onSave = async () => {
    setSaving(true);
    try {
      await saveTheme({ theme });
      toast.success("Tema vizuală a fost salvată.");
    } catch (error) {
      toast.error(errorMessage(error, "Tema nu a putut fi salvată."));
    } finally {
      setSaving(false);
    }
  };

  const preview = resolveTheme(theme);

  return (
    <div className="space-y-4">
      <SettingsCard
        title="Preseturi rapide"
        description="Alege o direcție vizuală de bază și personalizează culorile sau tipografia mai jos."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {THEME_PRESETS.filter((p): p is Exclude<ThemePreset, "custom"> => p !== "custom").map((key) => {
            const meta = THEME_PRESET_META[key];
            const active = theme.preset === key;
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => selectPreset(key)}
                className={cn(
                  "flex cursor-pointer flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors hover:border-primary/50",
                  active && "border-primary bg-accent/50",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{meta.label}</span>
                  <div className="flex items-center gap-1">
                    <span className="size-4 rounded-full border" style={{ backgroundColor: meta.theme.background }} />
                    <span className="size-4 rounded-full border" style={{ backgroundColor: meta.theme.primary }} />
                    <span className="size-4 rounded-full border" style={{ backgroundColor: meta.theme.accent }} />
                    {active ? <Check className="ml-1 size-4 text-primary" aria-hidden /> : null}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{meta.description}</p>
              </button>
            );
          })}
        </div>
      </SettingsCard>

      <SettingsCard title="Culori" description="Coduri hex (#RRGGBB) pentru brandul canisei.">
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["primary", "Culoare principală (accent)"],
              ["accent", "Fundal evidențiat"],
              ["background", "Fundal pagină"],
              ["foreground", "Text principal"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`color-${key}`}>{label}</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={label}
                  value={preview[key]}
                  disabled={disabled}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded-md border bg-transparent p-0.5"
                />
                <Input
                  id={`color-${key}`}
                  value={theme[key]}
                  disabled={disabled}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="font-mono"
                  maxLength={7}
                />
              </div>
            </div>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard title="Tipografie și structură">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="font-heading">Font titluri</Label>
            <NativeSelect
              id="font-heading"
              value={theme.fontHeading}
              disabled={disabled}
              onChange={(e) => updateField("fontHeading", e.target.value as HeadingFont)}
            >
              {HEADING_FONTS.map((f) => (
                <NativeSelectOption key={f} value={f}>
                  {FONT_LABELS[f]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="font-body">Font text</Label>
            <NativeSelect
              id="font-body"
              value={theme.fontBody}
              disabled={disabled}
              onChange={(e) => updateField("fontBody", e.target.value as BodyFont)}
            >
              {BODY_FONTS.map((f) => (
                <NativeSelectOption key={f} value={f}>
                  {FONT_LABELS[f]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="theme-radius">Colțuri (butoane și carduri)</Label>
            <NativeSelect
              id="theme-radius"
              value={theme.radius}
              disabled={disabled}
              onChange={(e) => updateField("radius", e.target.value as ThemeRadius)}
            >
              {THEME_RADII.map((r) => (
                <NativeSelectOption key={r} value={r}>
                  {RADIUS_LABELS[r]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="header-style">Stil antet (Header)</Label>
            <NativeSelect
              id="header-style"
              value={theme.headerStyle}
              disabled={disabled}
              onChange={(e) => updateField("headerStyle", e.target.value as HeaderStyle)}
            >
              {HEADER_STYLES.map((h) => (
                <NativeSelectOption key={h} value={h}>
                  {HEADER_LABELS[h]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="footer-style">Stil subsol (Footer)</Label>
            <NativeSelect
              id="footer-style"
              value={theme.footerStyle}
              disabled={disabled}
              onChange={(e) => updateField("footerStyle", e.target.value as FooterStyle)}
            >
              {FOOTER_STYLES.map((f) => (
                <NativeSelectOption key={f} value={f}>
                  {FOOTER_LABELS[f]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard title="Previzualizare">
        <div
          className="space-y-3 rounded-xl border p-5"
          style={{
            backgroundColor: preview.background,
            color: preview.foreground,
          }}
        >
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{ backgroundColor: preview.accent, color: preview.foreground }}
          >
            {THEME_PRESET_META[theme.preset === "custom" ? "moss-paper" : theme.preset].label}
          </span>
          <h3 className="text-xl font-semibold">Exemplu titlu pe site-ul canisei</h3>
          <p className="text-sm opacity-80">
            Așa vor arăta textele, suprafețele și butoanele principale pentru vizitatori.
          </p>
          <button
            type="button"
            className="px-4 py-2 text-sm font-medium text-white"
            style={{
              backgroundColor: preview.primary,
              borderRadius: preview.radius === "sharp" ? "0.35rem" : preview.radius === "rounded" ? "0.95rem" : "0.625rem",
            }}
          >
            Vezi cuiburile disponibile
          </button>
        </div>
      </SettingsCard>

      <div className="sticky bottom-4 z-10 flex justify-center">
        <Button type="button" size="lg" className="shadow-lg" disabled={disabled || saving} onClick={() => void onSave()}>
          {saving ? <Spinner /> : null}
          Salvează tema
        </Button>
      </div>
    </div>
  );
}

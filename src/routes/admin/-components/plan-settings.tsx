import { useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import {
  FEATURE_KEYS,
  FEATURE_META,
  PLAN_CONFIG,
  PLAN_KEYS,
  type FeatureKey,
  type KennelFeatures,
  type PlanKey,
} from "@/convex/shared/features.ts";
import SettingsCard from "@/components/account/settings-card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { errorMessage } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

export default function PlanSettings({
  initialPlan,
  initialMaxBreeds,
  initialFeatures,
  disabled,
}: {
  initialPlan: PlanKey;
  initialMaxBreeds: number;
  initialFeatures: KennelFeatures;
  disabled: boolean;
}) {
  const savePlanConfig = useMutation(api.admin.settings.savePlanConfig);
  const [plan, setPlan] = useState<PlanKey>(initialPlan);
  const [maxBreeds, setMaxBreeds] = useState<number>(initialMaxBreeds);
  const [features, setFeatures] = useState<KennelFeatures>(initialFeatures);
  const [saving, setSaving] = useState(false);

  const selectPlan = (next: PlanKey) => {
    setPlan(next);
    setMaxBreeds(PLAN_CONFIG[next].maxBreeds);
    setFeatures({ ...PLAN_CONFIG[next].features });
  };

  const toggleFeature = (key: FeatureKey, checked: boolean) => {
    setFeatures((prev) => ({ ...prev, [key]: checked }));
  };

  const onSave = async () => {
    setSaving(true);
    try {
      await savePlanConfig({ plan, maxBreeds, features });
      toast.success("Pachetul și modulele au fost salvate.");
    } catch (error) {
      toast.error(errorMessage(error, "Configurația nu a putut fi salvată."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <SettingsCard
        title="Pachet activ"
        description="Control temporar pentru testarea pachetelor Starter vs Pro vs Bespoke (va fi mutat la Superadmin în Faza C)."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {PLAN_KEYS.map((key) => {
            const cfg = PLAN_CONFIG[key];
            const active = plan === key;
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => selectPlan(key)}
                className={cn(
                  "flex cursor-pointer flex-col gap-1 rounded-xl border p-3.5 text-left transition-colors hover:border-primary/50",
                  active && "border-primary bg-accent/50",
                )}
              >
                <span className="font-medium">{cfg.label}</span>
                <span className="text-xs text-muted-foreground">
                  Până la {cfg.maxBreeds} {cfg.maxBreeds === 1 ? "rasă" : "rase"}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 max-w-xs space-y-1.5">
          <Label htmlFor="max-breeds">Limită rase (1–10)</Label>
          <Input
            id="max-breeds"
            type="number"
            min={1}
            max={10}
            value={maxBreeds}
            disabled={disabled}
            onChange={(e) => setMaxBreeds(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
            className="font-mono"
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Feature Flags (Module active)"
        description="Poți activa sau dezactiva individual modulele pentru această canisă."
      >
        <div className="divide-y">
          {FEATURE_KEYS.map((key) => {
            const meta = FEATURE_META[key];
            return (
              <div key={key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="space-y-0.5">
                  <Label htmlFor={`flag-${key}`} className="cursor-pointer text-sm font-medium">
                    {meta.label}
                  </Label>
                  <p className="text-xs text-muted-foreground">{meta.description}</p>
                </div>
                <Switch
                  id={`flag-${key}`}
                  checked={features[key]}
                  disabled={disabled}
                  onCheckedChange={(checked) => toggleFeature(key, checked)}
                />
              </div>
            );
          })}
        </div>
      </SettingsCard>

      <div className="sticky bottom-4 z-10 flex justify-center">
        <Button type="button" size="lg" className="shadow-lg" disabled={disabled || saving} onClick={() => void onSave()}>
          {saving ? <Spinner /> : null}
          Salvează pachetul
        </Button>
      </div>
    </div>
  );
}

import { internalQuery } from "./_generated/server";
import { resolveKennelConfig } from "./shared/features";
import { resolveTheme } from "./shared/theme";

const PLATFORM_VERSION = "1.0.0";

/**
 * Read-only telemetry snapshot for the Ethical Breeders ERP Admin Panel.
 * Exposes only non-PII configuration metadata (plan, active modules, theme, breed count).
 */
export const getSnapshot = internalQuery({
  args: {},
  handler: async (ctx) => {
    const [kennel, breeds] = await Promise.all([
      ctx.db.query("kennel").first(),
      ctx.db.query("breeds").withIndex("by_position").take(20),
    ]);

    const config = resolveKennelConfig(kennel);
    const theme = resolveTheme(kennel?.theme);

    return {
      ok: true,
      kennelName: kennel?.name ?? "Neinițializată",
      plan: config.plan,
      maxBreeds: config.maxBreeds,
      breedsCount: breeds.length,
      themePreset: theme.preset,
      features: config.features,
      platformVersion: PLATFORM_VERSION,
      reportedAt: Date.now(),
    };
  },
});

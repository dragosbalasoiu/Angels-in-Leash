import { ConvexError } from "convex/values";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import {
  FEATURE_META,
  resolveKennelConfig,
  type FeatureKey,
  type ResolvedKennelConfig,
} from "../shared/features";

type Ctx = QueryCtx | MutationCtx;

/** Single active kennel record (will resolve by tenant/host in Phase C). */
export async function getActiveKennel(ctx: Ctx) {
  return await ctx.db.query("kennel").first();
}

export async function getKennelConfig(ctx: Ctx): Promise<ResolvedKennelConfig> {
  const kennel = await getActiveKennel(ctx);
  return resolveKennelConfig(kennel);
}

export async function hasFeature(ctx: Ctx, feature: FeatureKey): Promise<boolean> {
  const { features } = await getKennelConfig(ctx);
  return features[feature];
}

export async function requireFeature(ctx: Ctx, feature: FeatureKey): Promise<void> {
  if (!(await hasFeature(ctx, feature))) {
    const label = FEATURE_META[feature].label;
    throw new ConvexError({
      code: "FORBIDDEN",
      message: `Modulul „${label}” nu este activ pe pachetul curent.`,
    });
  }
}

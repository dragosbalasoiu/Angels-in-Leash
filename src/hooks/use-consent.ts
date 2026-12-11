import { useSyncExternalStore } from "react";
import { readConsent, subscribeConsent, type Consent } from "@/lib/consent.ts";

/**
 * Current cookie consent. `undefined` during SSR and hydration so the
 * server render and first client render match.
 */
export function useConsent(): Consent | null | undefined {
  return useSyncExternalStore(subscribeConsent, readConsent, () => undefined);
}

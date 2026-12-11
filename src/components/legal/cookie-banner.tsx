import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Cookie } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { useConsent } from "@/hooks/use-consent.ts";
import { useKennel } from "@/hooks/use-kennel.ts";
import { useT } from "@/hooks/use-locale.ts";
import { loadAnalytics, writeConsent } from "@/lib/consent.ts";
import type { Locale } from "@/lib/i18n/locale.ts";

const TEXT = {
  ro: {
    region: "Consimțământ cookie",
    body: "Folosim cookie-uri strict necesare pentru funcționarea site-ului și, doar cu acordul tău, cookie-uri de analiză (Google Analytics).",
    details: "Detalii",
    accept: "Accept",
    necessary: "Doar necesare",
  },
  en: {
    region: "Cookie consent",
    body: "We use cookies that are strictly necessary for the site to work and, only with your consent, analytics cookies (Google Analytics).",
    details: "Details",
    accept: "Accept",
    necessary: "Necessary only",
  },
} satisfies Record<Locale, Record<string, string>>;

/** Cookie banner; GA4 loads only after the visitor accepts. */
export default function CookieBanner() {
  const consent = useConsent();
  const { gaId } = useKennel();
  const t = useT(TEXT);

  useEffect(() => {
    if (consent === "accepted" && gaId) loadAnalytics(gaId);
  }, [consent, gaId]);

  if (consent !== null) return null;

  return (
    <div
      role="region"
      aria-label={t.region}
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl animate-in fade-in slide-in-from-bottom-2 rounded-2xl border bg-card p-4 shadow-lg sm:p-5"
    >
      <div className="flex gap-3">
        <Cookie className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div className="space-y-3">
          <p className="text-sm text-card-foreground">
            {t.body}{" "}
            <Link
              to="/politica-cookie"
              className="cursor-pointer font-medium text-primary underline underline-offset-2"
            >
              {t.details}
            </Link>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => writeConsent("accepted")}>
              {t.accept}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => writeConsent("rejected")}
            >
              {t.necessary}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

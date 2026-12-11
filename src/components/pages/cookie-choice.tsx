import { Button } from "@/components/ui/button.tsx";
import { useConsent } from "@/hooks/use-consent.ts";
import { useT } from "@/hooks/use-locale.ts";
import { writeConsent } from "@/lib/consent.ts";
import type { Locale } from "@/lib/i18n/locale.ts";

const TEXT = {
  ro: {
    accepted: "Ai acceptat cookie-urile de analiză.",
    rejected: "Ai ales doar cookie-urile necesare.",
    undecided: "Nu ai ales încă.",
    change: "Schimbă alegerea",
  },
  en: {
    accepted: "You have accepted analytics cookies.",
    rejected: "You have chosen necessary cookies only.",
    undecided: "You haven't made a choice yet.",
    change: "Change my choice",
  },
} satisfies Record<Locale, { accepted: string; rejected: string; undecided: string; change: string }>;

/** The visitor's current cookie choice, with a button to show the banner again. */
export default function CookieChoice() {
  const consent = useConsent();
  const t = useT(TEXT);
  const label = consent === "accepted" ? t.accepted : consent === "rejected" ? t.rejected : t.undecided;
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5 text-card-foreground">
      <p>{label}</p>
      <Button size="sm" variant="secondary" onClick={() => writeConsent(null)}>
        {t.change}
      </Button>
    </div>
  );
}

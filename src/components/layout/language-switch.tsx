import { useLocale, useSetLocale } from "@/hooks/use-locale.ts";
import { LOCALES } from "@/lib/i18n/locale.ts";
import { cn } from "@/lib/utils.ts";

/** RO / EN switch for the public site. */
export default function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const setLocale = useSetLocale();
  return (
    <div
      role="group"
      aria-label={locale === "en" ? "Language" : "Limbă"}
      className={cn("flex items-center rounded-full border p-0.5 text-xs font-medium", className)}
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          className={cn(
            "cursor-pointer rounded-full px-2.5 py-1 uppercase transition-colors",
            locale === l
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

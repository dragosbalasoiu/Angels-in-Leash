import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import { useRouteContext } from "@tanstack/react-router";
import { SEO_LIMITS, seoChecks, type SeoCheckInput } from "@/convex/shared/seo.ts";
import { cn } from "@/lib/utils.ts";

function cut(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** How the page may look as a Google result. */
export function GooglePreview({ title, description, path }: { title: string; description: string; path: string }) {
  const origin = useRouteContext({ from: "__root__", select: (c) => c.origin });
  const host = origin.replace(/^https?:\/\//, "");
  const crumbs = path.split("/").filter(Boolean);
  return (
    <div className="space-y-1 rounded-xl border bg-background p-3 font-[Arial,sans-serif]">
      <p className="truncate text-xs text-muted-foreground">
        {host}
        {crumbs.map((c) => ` › ${c}`).join("")}
      </p>
      <p className="text-lg leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">
        {cut(title || "Titlul paginii", SEO_LIMITS.titleIdealMax + 5)}
      </p>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {description ? cut(description, SEO_LIMITS.descriptionIdealMax) : "Fără descriere: Google va alege singur un fragment din pagină."}
      </p>
    </div>
  );
}

const ICON = { ok: CircleCheck, warn: CircleAlert, bad: CircleX } as const;
const TONE = { ok: "text-primary", warn: "text-chart-2", bad: "text-destructive" } as const;

export function SeoChecklist(props: SeoCheckInput) {
  const checks = seoChecks(props);
  return (
    <ul className="space-y-1.5">
      {checks.map((c) => {
        const Icon = ICON[c.tone];
        return (
          <li key={c.id} className="flex items-start gap-2 text-sm">
            <Icon className={cn("mt-0.5 size-4 shrink-0", TONE[c.tone])} aria-hidden />
            <span>{c.label}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** "42 / 60" under a field, highlighted when outside the ideal range. */
export function LengthHint({ length, min, max }: { length: number; min: number; max: number }) {
  const ok = length >= min && length <= max;
  return (
    <span className={cn("font-mono text-xs", ok ? "text-muted-foreground" : "text-chart-2")}>
      {length} / {max}
    </span>
  );
}

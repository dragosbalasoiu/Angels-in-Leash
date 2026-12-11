import type { Letter } from "@/convex/shared/match.ts";
import { cn } from "@/lib/utils.ts";

type Option = { key: Letter; text: string };

/** One A/B/C question rendered as large tappable cards. */
export default function LetterQuestion({
  id,
  index,
  label,
  options,
  value,
  onChange,
  invalid,
}: {
  id: string;
  index: number;
  label: string;
  options: Option[];
  value: Letter | undefined;
  onChange: (letter: Letter) => void;
  invalid?: boolean;
}) {
  return (
    <fieldset className="space-y-3" aria-invalid={invalid}>
      <legend className="flex gap-3 pb-3 text-base font-medium text-pretty">
        <span className="font-mono text-sm text-primary tabular-nums">{String(index).padStart(2, "0")}</span>
        <span>{label}</span>
      </legend>
      <div className="grid gap-2">
        {options.map((o) => {
          const checked = value === o.key;
          return (
            <label
              key={o.key}
              htmlFor={`${id}-${o.key}`}
              className={cn(
                "flex cursor-pointer gap-3 rounded-xl border bg-card p-3.5 text-sm transition-colors hover:border-primary/50",
                checked && "border-primary bg-accent/60",
                invalid && !value && "border-destructive/60",
              )}
            >
              <input
                type="radio"
                id={`${id}-${o.key}`}
                name={id}
                value={o.key}
                checked={checked}
                onChange={() => onChange(o.key)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs",
                  checked ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {o.key}
              </span>
              <span className="text-pretty">{o.text}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

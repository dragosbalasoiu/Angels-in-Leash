import { cn } from "@/lib/utils.ts";

/** Collar colour swatch; always paired with the colour name for accessibility. */
export default function CollarDot({
  hex,
  label,
  showLabel = false,
  className,
}: {
  hex: string;
  label: string;
  showLabel?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span
        className="inline-block size-3 shrink-0 rounded-full ring-1 ring-foreground/20"
        style={{ backgroundColor: hex }}
        aria-hidden
      />
      {showLabel ? <span className="text-xs text-muted-foreground">{label}</span> : <span className="sr-only">Zgardă {label}</span>}
    </span>
  );
}

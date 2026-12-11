import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import type { Tone } from "@/lib/labels.ts";

const TONE_CLASS: Record<Tone, string> = {
  ok: "bg-[oklch(0.95_0.03_160)] text-[oklch(0.36_0.06_160)] dark:bg-[oklch(0.3_0.05_160)] dark:text-[oklch(0.88_0.06_160)]",
  wait: "bg-[oklch(0.95_0.04_80)] text-[oklch(0.45_0.11_65)] dark:bg-[oklch(0.32_0.06_70)] dark:text-[oklch(0.88_0.09_80)]",
  alert:
    "bg-[oklch(0.95_0.03_25)] text-[oklch(0.48_0.16_25)] dark:bg-[oklch(0.32_0.07_25)] dark:text-[oklch(0.88_0.07_25)]",
  info: "bg-[oklch(0.95_0.025_245)] text-[oklch(0.45_0.1_245)] dark:bg-[oklch(0.3_0.05_245)] dark:text-[oklch(0.88_0.06_245)]",
  neutral: "bg-muted text-muted-foreground",
};

/** Status pill. Always carries text so meaning never relies on colour alone. */
export default function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

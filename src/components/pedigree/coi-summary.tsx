import { coiLevel, type CommonAncestor } from "@/convex/shared/pedigree.ts";
import StatusBadge from "@/components/status-badge.tsx";
import { formatCoi } from "@/lib/format.ts";

const LEVEL = {
  low: { tone: "ok", label: "Scăzut" },
  moderate: { tone: "wait", label: "Moderat" },
  high: { tone: "alert", label: "Ridicat" },
} as const;

/** COI value, level and the ancestors that contribute to it. */
export default function CoiSummary({
  coi,
  ancestors,
  caption = "Coeficient de consangvinizare (4 generații)",
}: {
  coi: number;
  ancestors: CommonAncestor[];
  caption?: string;
}) {
  const level = LEVEL[coiLevel(coi)];
  return (
    <div className="rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">{caption}</p>
          <p className="font-mono text-3xl font-medium">{formatCoi(coi)}</p>
        </div>
        <StatusBadge tone={level.tone}>{level.label}</StatusBadge>
      </div>
      {ancestors.length > 0 ? (
        <ul className="mt-3 space-y-1 border-t pt-3 text-sm">
          <li className="text-xs text-muted-foreground">Strămoși comuni pe ambele linii</li>
          {ancestors.map((a) => (
            <li key={a.name} className="flex justify-between gap-3">
              <span className="truncate">{a.name}</span>
              <span className="shrink-0 font-mono text-muted-foreground">
                {formatCoi(a.contribution)} · {a.paths} {a.paths === 1 ? "drum" : "drumuri"}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Niciun strămoș comun între linia tatălui și a mamei.</p>
      )}
    </div>
  );
}

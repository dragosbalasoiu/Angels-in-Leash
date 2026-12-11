import { Link } from "@tanstack/react-router";
import { MAX_GENERATIONS, normalizeName, positionLabel, positionsForGeneration } from "@/convex/shared/pedigree.ts";
import { cn } from "@/lib/utils.ts";

export type BracketCell = {
  pos: string;
  name: string;
  source: "manual" | "db";
  dogId: string | null;
};

const ROWS = 2 ** MAX_GENERATIONS;
const GENERATION_LABEL = ["Părinți", "Bunici", "Străbunici", "Stră-străbunici"];

/**
 * Four-generation bracket. Each column halves its row span, so every ancestor
 * sits beside its two parents. Names shared by both sides are highlighted.
 */
export default function PedigreeBracket({
  cells,
  shared,
  onEdit,
  linkDogs = true,
}: {
  cells: BracketCell[];
  shared?: Set<string>;
  onEdit?: (pos: string, current: BracketCell | undefined) => void;
  linkDogs?: boolean;
}) {
  const byPos = new Map(cells.map((c) => [c.pos, c]));
  const generations = Array.from({ length: MAX_GENERATIONS }, (_, i) => positionsForGeneration(i + 1));

  return (
    <div className="overflow-x-auto pb-2">
      <div className="grid min-w-[760px] grid-cols-4 gap-x-3">
        {GENERATION_LABEL.map((label) => (
          <p key={label} className="pb-2 text-center text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            {label}
          </p>
        ))}
        {generations.map((positions, g) => (
          <div key={g} className="grid gap-y-1.5" style={{ gridTemplateRows: `repeat(${ROWS}, minmax(2.25rem, auto))` }}>
            {positions.map((pos) => {
              const cell = byPos.get(pos);
              const isShared = cell ? shared?.has(normalizeName(cell.name)) : false;
              return (
                <div key={pos} className="flex" style={{ gridRow: `span ${ROWS / positions.length}` }}>
                  <Cell pos={pos} cell={cell} shared={isShared ?? false} onEdit={onEdit} linkDogs={linkDogs} />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function Cell({
  pos,
  cell,
  shared,
  onEdit,
  linkDogs,
}: {
  pos: string;
  cell: BracketCell | undefined;
  shared: boolean;
  onEdit?: (pos: string, current: BracketCell | undefined) => void;
  linkDogs: boolean;
}) {
  const sire = pos.endsWith("S");
  const base = cn(
    "flex w-full min-w-0 flex-col justify-center rounded-lg border px-2.5 py-1.5 text-left text-sm",
    sire ? "border-l-[3px] border-l-primary/60" : "border-l-[3px] border-l-[oklch(0.62_0.12_25)]",
    cell ? "bg-card" : "border-dashed bg-transparent",
    shared && "bg-[oklch(0.95_0.05_85)] ring-1 ring-[oklch(0.75_0.12_80)] dark:bg-[oklch(0.32_0.06_80)]",
  );
  const content = (
    <>
      <span className="text-[10px] leading-tight text-muted-foreground">{positionLabel(pos)}</span>
      <span className={cn("truncate leading-snug", cell ? "font-medium" : "text-muted-foreground")}>
        {cell?.name ?? (onEdit ? "Adaugă" : "—")}
      </span>
      {cell && onEdit ? (
        <span className="text-[10px] leading-tight text-muted-foreground">
          {cell.source === "manual" ? "manual" : "din fișa părintelui"}
        </span>
      ) : null}
    </>
  );

  if (onEdit) {
    return (
      <button
        type="button"
        className={cn(base, "cursor-pointer transition-colors hover:border-primary/50 hover:bg-accent/50")}
        onClick={() => onEdit(pos, cell)}
        title={cell?.name}
      >
        {content}
      </button>
    );
  }
  if (cell?.dogId && linkDogs) {
    return (
      <Link
        to="/admin/caini/$dogId"
        params={{ dogId: cell.dogId }}
        search={{ tab: "pedigree" }}
        className={cn(base, "cursor-pointer hover:border-primary/50")}
        title={cell.name}
      >
        {content}
      </Link>
    );
  }
  return (
    <div className={base} title={cell?.name}>
      {content}
    </div>
  );
}

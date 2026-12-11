import { useDraggable } from "@dnd-kit/core";
import { BLOCK_TYPES, LIVE_BLOCK_TYPES, type BlockType } from "@/convex/shared/pageBlocks.ts";
import { cn } from "@/lib/utils.ts";
import { BLOCK_META, PALETTE_PREFIX } from "../-lib/blocks.ts";

function PaletteItem({ type, onAdd }: { type: BlockType; onAdd: (type: BlockType) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `${PALETTE_PREFIX}${type}` });
  const meta = BLOCK_META[type];
  const Icon = meta.icon;
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      onClick={() => onAdd(type)}
      className={cn(
        "flex w-full cursor-grab touch-none items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-accent/50 active:cursor-grabbing",
        isDragging && "opacity-40",
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium">{meta.label}</span>
        <span className="block truncate text-xs text-muted-foreground">{meta.hint}</span>
      </span>
    </button>
  );
}

/** Ghost that follows the pointer while a new block is dragged in. */
export function PaletteGhost({ type }: { type: BlockType }) {
  const meta = BLOCK_META[type];
  const Icon = meta.icon;
  return (
    <div className="flex w-56 items-center gap-3 rounded-xl border border-primary bg-card p-2.5 shadow-xl">
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="text-sm font-medium">{meta.label}</span>
    </div>
  );
}

/** Ready-made blocks. Drag one onto the page, or click to add it below the selected block. */
function Group({ title, hint, types, onAdd }: { title: string; hint?: string; types: readonly BlockType[]; onAdd: (type: BlockType) => void }) {
  return (
    <div className="space-y-2">
      <p className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">{title}</p>
      {hint ? <p className="text-xs text-pretty text-muted-foreground">{hint}</p> : null}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-1">
        {types.map((t) => (
          <PaletteItem key={t} type={t} onAdd={onAdd} />
        ))}
      </div>
    </div>
  );
}

export default function BlockPalette({ onAdd }: { onAdd: (type: BlockType) => void }) {
  return (
    <div className="space-y-5">
      <Group title="Blocuri" types={BLOCK_TYPES} onAdd={onAdd} />
      <Group
        title="Din site"
        hint="Se completează singure cu datele din admin."
        types={LIVE_BLOCK_TYPES}
        onAdd={onAdd}
      />
      <p className="hidden text-xs text-pretty text-muted-foreground xl:block">
        Trage un bloc pe pagină sau apasă pe el ca să-l adaugi sub cel selectat.
      </p>
    </div>
  );
}

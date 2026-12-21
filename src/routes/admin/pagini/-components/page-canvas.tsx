import { Suspense } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import type { PageBlock } from "@/convex/shared/pageBlocks.ts";
import { mainHeadingId } from "@/convex/shared/seo.ts";
import { themeCssVars } from "@/convex/shared/theme.ts";
import BlockView, { SplitCoverHero } from "@/components/pages/block-view.tsx";
import PageBlocks from "@/components/pages/page-blocks.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { cn } from "@/lib/utils.ts";
import { BLOCK_META, CANVAS_DROP_ID } from "../-lib/blocks.ts";

type Images = Record<string, string>;

export type CanvasActions = {
  onSelect: (id: string) => void;
  onMove: (id: string, delta: -1 | 1) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
};

function ToolButton({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex size-7 cursor-pointer items-center justify-center rounded-md hover:bg-background/20",
        danger && "hover:bg-destructive",
      )}
    >
      {children}
    </button>
  );
}

function SortableBlock({
  block,
  images,
  selected,
  first,
  last,
  preview,
  mainId,
  mergedIntoHero,
  renderAsSplitHero,
  showSocialsInHero,
  heroNoteMarkdown,
  actions,
}: {
  block: PageBlock;
  images: Images;
  selected: boolean;
  first: boolean;
  last: boolean;
  preview: boolean;
  mainId: string | null;
  mergedIntoHero?: boolean;
  renderAsSplitHero?: boolean;
  showSocialsInHero?: boolean;
  heroNoteMarkdown?: string;
  actions: CanvasActions;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver, active } = useSortable({
    id: block.id,
    disabled: preview,
  });
  const fromPalette = active !== null && typeof active.id === "string" && active.id.startsWith("palette:");
  const style = { transform: CSS.Translate.toString(transform), transition };

  if (preview) return <BlockView block={block} images={images} mainId={mainId} />;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      role="button"
      aria-label={`${BLOCK_META[block.type].label} — apasă pentru setări, trage pentru a muta`}
      onClick={() => actions.onSelect(block.id)}
      className={cn(
        "group/block relative cursor-grab touch-none outline-2 -outline-offset-2 outline-transparent transition-[outline-color] hover:outline-primary/40 focus-visible:outline-primary active:cursor-grabbing",
        selected && "outline-primary hover:outline-primary",
        isDragging && "z-10 opacity-60",
      )}
    >
      {fromPalette && isOver ? <div className="absolute inset-x-0 -top-0.5 z-20 h-1 rounded-full bg-primary" /> : null}
      {/* Links inside blocks must not navigate away while editing. */}
      <div className="pointer-events-none select-none">
        {mergedIntoHero ? (
          <div className="border-b border-border/40 bg-secondary/40 px-5 py-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{BLOCK_META[block.type].label}</span> · integrat în Hero-ul paginii
          </div>
        ) : renderAsSplitHero && block.type === "hero" ? (
          <SplitCoverHero
            block={block}
            main={mainId === undefined || mainId === block.id}
            showSocials={showSocialsInHero}
            noteMarkdown={heroNoteMarkdown}
          />
        ) : (
          <BlockView block={block} images={images} editing mainId={mainId} />
        )}
      </div>
      <div
        className={cn(
          "absolute top-2 right-2 z-20 flex items-center gap-0.5 rounded-lg bg-foreground px-1 py-0.5 text-background shadow-lg transition-opacity",
          selected ? "opacity-100" : "opacity-0 group-hover/block:opacity-100 group-focus-visible/block:opacity-100",
        )}
      >
        <span className="flex items-center gap-1 px-1.5 text-xs font-medium">
          <GripVertical className="size-3.5" aria-hidden />
          {BLOCK_META[block.type].label}
        </span>
        {!first ? (
          <ToolButton label="Mută mai sus" onClick={() => actions.onMove(block.id, -1)}>
            <ArrowUp className="size-3.5" />
          </ToolButton>
        ) : null}
        {!last ? (
          <ToolButton label="Mută mai jos" onClick={() => actions.onMove(block.id, 1)}>
            <ArrowDown className="size-3.5" />
          </ToolButton>
        ) : null}
        <ToolButton label="Duplică" onClick={() => actions.onDuplicate(block.id)}>
          <Copy className="size-3.5" />
        </ToolButton>
        <ToolButton label="Șterge" danger onClick={() => actions.onRemove(block.id)}>
          <Trash2 className="size-3.5" />
        </ToolButton>
      </div>
    </div>
  );
}

function EndDropZone({ empty }: { empty: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_DROP_ID });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "m-4 flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-sm text-muted-foreground transition-colors",
        empty ? "min-h-[360px] flex-col" : "h-20",
        isOver && "border-primary bg-accent text-accent-foreground",
      )}
    >
      <Plus className={empty ? "size-6" : "size-4"} aria-hidden />
      {empty ? (
        <>
          <span className="font-medium text-foreground">Pagina e goală</span>
          <span>Trage aici primul bloc din stânga sau apasă pe unul.</span>
        </>
      ) : (
        "Trage aici pentru a adăuga la final"
      )}
    </div>
  );
}

/** The page as visitors will see it, with editing chrome on each block. */
export default function PageCanvas({
  title = "",
  blocks,
  images,
  selectedId,
  device,
  preview,
  actions,
}: {
  title?: string;
  blocks: PageBlock[];
  images: Images;
  selectedId: string | null;
  device: "desktop" | "mobile";
  preview: boolean;
  actions: CanvasActions;
}) {
  const kennel = useKennel();
  const publicThemeVars = themeCssVars(kennel.theme) as React.CSSProperties;
  const mainId = mainHeadingId(blocks);
  const splitIdx = blocks.findIndex(
    (b, i) => b.type === "coverPhoto" && blocks[i + 1]?.type === "hero",
  );
  const hasSplitHero = splitIdx !== -1;
  const noteBlock = hasSplitHero && splitIdx > 0 && blocks[splitIdx - 1]?.type === "text" ? blocks[splitIdx - 1] : null;
  const hasInlineSocials = hasSplitHero && blocks[splitIdx + 2]?.type === "socials";

  return (
    <div className={cn("flex justify-center rounded-2xl bg-muted/60 p-3 sm:p-5", device === "mobile" && "py-6")}>
      <div
        style={publicThemeVars}
        className={cn(
          "@container w-full overflow-hidden bg-background font-sans text-foreground shadow-sm ring-1 ring-border transition-[max-width] duration-300",
          device === "mobile" ? "max-w-[390px] rounded-[2rem] ring-4 ring-foreground/80" : "max-w-none rounded-xl",
        )}
      >
        <Suspense fallback={<div className="p-16 text-center text-sm text-muted-foreground">Se încarcă previzualizarea…</div>}>
          {preview ? (
            blocks.length === 0 ? (
              <div className="p-16 text-center text-sm text-muted-foreground">Pagina e goală.</div>
            ) : (
              <PageBlocks title={title} blocks={blocks} images={images} mainId={mainId} />
            )
          ) : (
            <>
              <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                {blocks.map((b, i) => (
                  <SortableBlock
                    key={b.id}
                    block={b}
                    images={images}
                    selected={b.id === selectedId}
                    first={i === 0}
                    last={i === blocks.length - 1}
                    preview={preview}
                    mainId={mainId}
                    mergedIntoHero={
                      (hasSplitHero && i === splitIdx) ||
                      (Boolean(noteBlock) && i === splitIdx - 1) ||
                      (hasInlineSocials && i === splitIdx + 2)
                    }
                    renderAsSplitHero={hasSplitHero && i === splitIdx + 1}
                    showSocialsInHero={hasInlineSocials}
                    heroNoteMarkdown={noteBlock?.type === "text" ? noteBlock.body : undefined}
                    actions={actions}
                  />
                ))}
              </SortableContext>
              <EndDropZone empty={blocks.length === 0} />
            </>
          )}
        </Suspense>
      </div>
    </div>
  );
}

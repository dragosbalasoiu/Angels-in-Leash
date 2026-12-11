import type { PageBlock } from "@/convex/shared/pageBlocks.ts";
import BlockView from "@/components/pages/block-view.tsx";
import { cn } from "@/lib/utils.ts";

type Props = {
  title: string;
  blocks: PageBlock[];
  images: Record<string, string>;
  /** Block holding the page's H1; null when the page has no big title. */
  mainId: string | null;
  className?: string;
};

/** A public editor page with exactly one H1: its main title block, or a hidden page title when it has none. */
export default function PageBlocks({ title, blocks, images, mainId, className }: Props) {
  return (
    <div className={cn("@container", className)}>
      {mainId === null ? <h1 className="sr-only">{title}</h1> : null}
      {blocks.map((b) => (
        <BlockView key={b.id} block={b} images={images} mainId={mainId} />
      ))}
    </div>
  );
}

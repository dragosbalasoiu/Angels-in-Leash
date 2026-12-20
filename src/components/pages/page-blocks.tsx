import type { PageBlock } from "@/convex/shared/pageBlocks.ts";
import BlockView, { SplitCoverHero } from "@/components/pages/block-view.tsx";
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
  const hasSplitHero = blocks[0]?.type === "coverPhoto" && blocks[1]?.type === "hero";
  const hasInlineSocials = hasSplitHero && blocks[2]?.type === "socials";
  const rest = hasSplitHero ? blocks.slice(hasInlineSocials ? 3 : 2) : blocks;
  return (
    <div className={cn("@container", className)}>
      {mainId === null ? <h1 className="sr-only">{title}</h1> : null}
      {hasSplitHero && blocks[1]?.type === "hero" ? (
        <SplitCoverHero
          block={blocks[1]}
          main={mainId === undefined || mainId === blocks[1].id}
          showSocials={hasInlineSocials}
        />
      ) : null}
      {rest.map((b) => (
        <BlockView key={b.id} block={b} images={images} mainId={mainId} />
      ))}
    </div>
  );
}

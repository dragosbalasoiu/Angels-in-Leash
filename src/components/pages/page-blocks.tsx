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
  const splitIdx = blocks.findIndex(
    (b, i) => b.type === "coverPhoto" && blocks[i + 1]?.type === "hero",
  );
  const hasSplitHero = splitIdx !== -1;
  const noteBlock = hasSplitHero && splitIdx > 0 && blocks[splitIdx - 1]?.type === "text" ? blocks[splitIdx - 1] : null;
  const hasInlineSocials = hasSplitHero && blocks[splitIdx + 2]?.type === "socials";
  const heroBlock = hasSplitHero ? blocks[splitIdx + 1] : null;
  const beforeHero = hasSplitHero ? blocks.slice(0, noteBlock ? splitIdx - 1 : splitIdx) : [];
  const afterHero = hasSplitHero
    ? blocks.slice(splitIdx + (hasInlineSocials ? 3 : 2))
    : blocks;
  return (
    <div className={cn("@container", className)}>
      {mainId === null ? <h1 className="sr-only">{title}</h1> : null}
      {beforeHero.map((b) => (
        <BlockView key={b.id} block={b} images={images} mainId={mainId} />
      ))}
      {heroBlock?.type === "hero" ? (
        <SplitCoverHero
          block={heroBlock}
          main={mainId === undefined || mainId === heroBlock.id}
          showSocials={hasInlineSocials}
          noteMarkdown={noteBlock?.type === "text" ? noteBlock.body : undefined}
        />
      ) : null}
      {afterHero.map((b) => (
        <BlockView key={b.id} block={b} images={images} mainId={mainId} />
      ))}
    </div>
  );
}

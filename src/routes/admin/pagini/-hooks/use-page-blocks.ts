import { useState } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { newBlock, type BlockType, type PageBlock } from "@/convex/shared/pageBlocks.ts";
import type { Id } from "@/convex/_generated/dataModel";
import { blockId } from "../-lib/blocks.ts";

/** Local, unsaved layout of the page being edited. */
export function usePageBlocks(initial: PageBlock[], initialImages: Record<string, string>) {
  const [blocks, setBlocks] = useState(initial);
  const [images, setImages] = useState(initialImages);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = blocks.find((b) => b.id === selectedId) ?? null;
  const indexOf = (id: string) => blocks.findIndex((b) => b.id === id);

  const insert = (type: BlockType, at: number) => {
    const block = newBlock(type, blockId());
    setBlocks((bs) => [...bs.slice(0, at), block, ...bs.slice(at)]);
    setSelectedId(block.id);
  };

  return {
    blocks,
    images,
    selected,
    selectedId,
    select: setSelectedId,
    /** Adds below the selected block, or at the end. */
    add: (type: BlockType) => {
      const i = selectedId ? indexOf(selectedId) : -1;
      insert(type, i >= 0 ? i + 1 : blocks.length);
    },
    insertAt: insert,
    indexOf,
    reorder: (from: number, to: number) => setBlocks((bs) => arrayMove(bs, from, to)),
    move: (id: string, delta: -1 | 1) => {
      const from = indexOf(id);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= blocks.length) return;
      setBlocks((bs) => arrayMove(bs, from, to));
    },
    update: (block: PageBlock) => setBlocks((bs) => bs.map((b) => (b.id === block.id ? block : b))),
    duplicate: (id: string) => {
      const i = indexOf(id);
      if (i < 0) return;
      // Same images on purpose: they are only deleted once no block uses them.
      const copy = { ...blocks[i], id: blockId() };
      setBlocks((bs) => [...bs.slice(0, i + 1), copy, ...bs.slice(i + 1)]);
      setSelectedId(copy.id);
    },
    remove: (id: string) => {
      setBlocks((bs) => bs.filter((b) => b.id !== id));
      if (selectedId === id) setSelectedId(null);
    },
    addImage: (id: Id<"_storage">, url: string) => setImages((m) => ({ ...m, [id]: url })),
  };
}

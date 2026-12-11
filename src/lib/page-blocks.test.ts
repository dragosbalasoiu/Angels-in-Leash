import { describe, expect, it } from "vitest";
import {
  isReservedSlug,
  isSafeHref,
  newBlock,
  pageTextFields,
  translateBlock,
  validateBlocks,
  type PageBlock,
} from "@/convex/shared/pageBlocks.ts";

describe("isSafeHref", () => {
  it("accepts site paths, web, e-mail and phone links", () => {
    for (const href of ["/lista-asteptare", "https://corbi.ro/x", "mailto:a@b.ro", "tel:+40 712 345 678", "#contact"]) {
      expect(isSafeHref(href)).toBe(true);
    }
  });

  it("rejects scripts, protocol-relative and empty links", () => {
    for (const href of ["javascript:alert(1)", "//evil.com", "", "data:text/html,x", "ftp://x"]) {
      expect(isSafeHref(href)).toBe(false);
    }
  });
});

describe("validateBlocks", () => {
  it("accepts every starter block", () => {
    const blocks = (["hero", "heading", "text", "image", "gallery", "columns", "button", "quote", "divider"] as const).map((t, i) =>
      newBlock(t, `b${i}`),
    );
    expect(validateBlocks(blocks)).toBeNull();
  });

  it("rejects duplicate ids", () => {
    expect(validateBlocks([newBlock("text", "a"), newBlock("heading", "a")])).toMatch(/identificator/);
  });

  it("rejects unsafe button links", () => {
    const button = { ...newBlock("button", "a"), href: "javascript:alert(1)" } as PageBlock;
    expect(validateBlocks([button])).toMatch(/linkul/);
  });

  it("ignores the hero link when it has no button", () => {
    const hero = { ...newBlock("hero", "a"), buttonLabel: "", buttonHref: "javascript:x" } as PageBlock;
    expect(validateBlocks([hero])).toBeNull();
  });

  it("limits column count", () => {
    const base = newBlock("columns", "a");
    if (base.type !== "columns") throw new Error("unexpected");
    expect(validateBlocks([{ ...base, columns: base.columns.slice(0, 1) }])).toMatch(/coloane/);
  });

  it("limits text length", () => {
    const heading = { ...newBlock("heading", "a"), text: "x".repeat(301) } as PageBlock;
    expect(validateBlocks([heading])).toMatch(/prea lung/);
  });
});

describe("translations", () => {
  it("keys block texts by block id and applies them back", () => {
    const block = newBlock("columns", "c1");
    const fields = Object.fromEntries(pageTextFields({ title: "Pagina", blocks: [block] }));
    expect(fields["blocks.c1.columns.1.title"]).toBe("Al doilea punct");
    const en = translateBlock(block, (field, ro) => (field === "blocks.c1.columns.1.title" ? "Second point" : ro));
    expect(en.type === "columns" && en.columns[1].title).toBe("Second point");
  });
});

it("reserves addresses the site already uses", () => {
  expect(isReservedSlug("blog")).toBe(true);
  expect(isReservedSlug("viata-la-canisa")).toBe(false);
});

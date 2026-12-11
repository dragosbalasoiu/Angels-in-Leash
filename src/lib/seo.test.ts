import { describe, expect, it } from "vitest";
import {
  applyTitleTemplate,
  blocksImagesWithoutText,
  containsKeyword,
  markdownImagesWithoutText,
  pageH1,
  parseVerification,
  seoChecks,
  type SeoCheckInput,
} from "@/convex/shared/seo.ts";
import type { PageBlock } from "@/convex/shared/pageBlocks.ts";

describe("applyTitleTemplate", () => {
  it("uses the default pattern when none is set", () => {
    expect(applyTitleTemplate("", "Contact", "Corbii din Deal")).toBe("Contact | Corbii din Deal");
    expect(applyTitleTemplate(null, "Contact", "Corbii din Deal")).toBe("Contact | Corbii din Deal");
  });

  it("fills both placeholders", () => {
    expect(applyTitleTemplate("{titlu} – {canisa} | Corb", "Blog", "Corbii")).toBe("Blog – Corbii | Corb");
  });

  it("appends a pattern that has no {titlu}", () => {
    expect(applyTitleTemplate("| {canisa}", "Blog", "Corbii")).toBe("Blog | Corbii");
  });
});

describe("parseVerification", () => {
  it("accepts the bare code", () => {
    expect(parseVerification("  abcDEF123_-xyz456 ")).toBe("abcDEF123_-xyz456");
  });

  it("extracts the code from the full meta tag", () => {
    expect(parseVerification('<meta name="google-site-verification" content="Zx9_abcdefGHIJ12" />')).toBe("Zx9_abcdefGHIJ12");
  });

  it("rejects blanks and things that are not codes", () => {
    expect(parseVerification("")).toBeNull();
    expect(parseVerification("<script>alert(1)</script>")).toBeNull();
    expect(parseVerification("short")).toBeNull();
  });
});

describe("containsKeyword", () => {
  it("ignores diacritics, case and punctuation", () => {
    expect(containsKeyword("Pui de Ciobănesc Românesc Corb!", "ciobanesc romanesc corb")).toBe(true);
    expect(containsKeyword("ciobanesc-romanesc-corb", "Ciobănesc Românesc")).toBe(true);
  });

  it("is false for missing words or an empty keyword", () => {
    expect(containsKeyword("Contact", "corb")).toBe(false);
    expect(containsKeyword("Corb", "  ")).toBe(false);
  });
});

describe("page helpers", () => {
  const blocks: PageBlock[] = [
    { id: "h", type: "hero", bg: "none", align: "left", title: "Hero title", subtitle: "", buttonLabel: "", buttonHref: "" },
    { id: "t", type: "heading", bg: "none", align: "center", level: "page", eyebrow: "", text: "Page title" },
    // Not uploaded yet, so it does not count as an image without text.
    { id: "i1", type: "image", bg: "none", align: "center", caption: "", size: "normal" },
  ];

  it("prefers the page-title heading as H1", () => {
    expect(pageH1(blocks)).toBe("Page title");
    expect(pageH1(blocks.filter((b) => b.type !== "heading"))).toBe("Hero title");
    expect(pageH1([])).toBe("");
  });

  it("counts only uploaded images without a caption", () => {
    expect(blocksImagesWithoutText(blocks)).toBe(0);
  });

  it("counts markdown images without alt text", () => {
    expect(markdownImagesWithoutText("![](a.jpg) text ![Corb](b.jpg) ![ ](c.jpg)")).toBe(2);
  });
});

describe("seoChecks", () => {
  const good: SeoCheckInput = {
    title: "Pui de Ciobănesc Românesc Corb | Corbii din Deal",
    description: "Pui de Ciobănesc Românesc Corb crescuți în familie, socializați și testați la temperament. Rezervă acum.",
    keyword: "ciobanesc romanesc corb",
    h1: "Pui de Ciobănesc Românesc Corb",
    slug: "/p/pui-ciobanesc-romanesc-corb",
    imagesWithoutText: 0,
    noindex: false,
  };

  it("is all green for a well-targeted page", () => {
    expect(seoChecks(good).every((c) => c.tone === "ok")).toBe(true);
  });

  it("flags a hidden page and a missing description", () => {
    const checks = seoChecks({ ...good, noindex: true, description: "" });
    expect(checks.find((c) => c.id === "noindex")?.tone).toBe("bad");
    expect(checks.find((c) => c.id === "description")?.tone).toBe("bad");
  });

  it("warns about length and keyword placement", () => {
    const checks = seoChecks({ ...good, title: "Contact", h1: "Scrie-ne", imagesWithoutText: 2 });
    expect(checks.find((c) => c.id === "title")?.tone).toBe("warn");
    expect(checks.find((c) => c.id === "kw-title")?.tone).toBe("warn");
    expect(checks.find((c) => c.id === "kw-h1")?.tone).toBe("warn");
    expect(checks.find((c) => c.id === "images")?.label).toContain("2 imagini");
  });

  it("asks for a keyword when none is chosen", () => {
    const checks = seoChecks({ ...good, keyword: "" });
    expect(checks.find((c) => c.id === "keyword")?.tone).toBe("warn");
    expect(checks.some((c) => c.id.startsWith("kw-"))).toBe(false);
  });
});

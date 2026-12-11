import { describe, expect, it } from "vitest";
import {
  contractHashPayload,
  fillTemplate,
  formatDayRo,
  isValidCnp,
  leiAmount,
  remainingVars,
  sha256Hex,
} from "@/convex/shared/contract.ts";

describe("fillTemplate", () => {
  it("replaces known variables and keeps missing ones as blanks", () => {
    const out = fillTemplate("Preț {{pret}} lei, avans {{ avans }}, nume {{nume}}", { pret: "3.000", avans: "1.000" });
    expect(out).toBe("Preț 3.000 lei, avans 1.000, nume {{nume}}");
    expect(remainingVars(out)).toEqual(["nume"]);
  });

  it("treats empty values as missing", () => {
    expect(fillTemplate("{{tata}}", { tata: "" })).toBe("{{tata}}");
  });
});

describe("isValidCnp", () => {
  it("accepts a code with a correct control digit", () => {
    expect(isValidCnp("1900422090030")).toBe(true);
  });
  it("rejects wrong length, letters and bad control digits", () => {
    expect(isValidCnp("190042209003")).toBe(false);
    expect(isValidCnp("19004220900a0")).toBe(false);
    expect(isValidCnp("1900422090031")).toBe(false);
  });
});

describe("formatting", () => {
  it("formats calendar days in Romanian without timezone shifts", () => {
    expect(formatDayRo("2026-10-29")).toBe("29 octombrie 2026");
  });
  it("formats bani as lei with thousands dots", () => {
    expect(leiAmount(300000)).toBe("3.000");
    expect(leiAmount(123456789)).toBe("1.234.568");
  });
});

describe("contract hash", () => {
  const fields = {
    token: "abc",
    signedBody: "text",
    buyerName: "Ion Popescu",
    buyerAddress: "Constanța",
    buyerCnp: "1900422090030",
    puppySex: "mascul",
    buyerSignature: "data:image/png;base64,AAA",
    breederSignature: "data:image/png;base64,BBB",
    signedAt: "2026-11-17T10:00:00.000Z",
  };

  it("is stable for the same content", async () => {
    const a = await sha256Hex(contractHashPayload(fields));
    const b = await sha256Hex(contractHashPayload({ ...fields }));
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(a).toBe(b);
  });

  it("changes when any signed field changes", async () => {
    const base = await sha256Hex(contractHashPayload(fields));
    const edited = await sha256Hex(contractHashPayload({ ...fields, signedBody: "text modificat" }));
    const otherSig = await sha256Hex(contractHashPayload({ ...fields, buyerSignature: "data:image/png;base64,CCC" }));
    expect(edited).not.toBe(base);
    expect(otherSig).not.toBe(base);
  });

  it("does not let fields bleed into each other", () => {
    const a = contractHashPayload({ ...fields, buyerName: "Ion", buyerAddress: "Pop Constanța" });
    const b = contractHashPayload({ ...fields, buyerName: "Ion Pop", buyerAddress: "Constanța" });
    expect(a).not.toBe(b);
  });
});

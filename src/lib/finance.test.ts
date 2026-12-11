import { describe, expect, it } from "vitest";
import {
  balanceOf,
  categoryMatchesType,
  costPerPuppyOf,
  leiToBani,
  reservationPrice,
  totalsByLitter,
  totalsOf,
} from "@/convex/shared/finance.ts";

describe("reservationPrice", () => {
  it("prefers the agreed price, then contract, puppy, litter", () => {
    expect(reservationPrice({ agreed: 300000, contract: 250000, litter: 200000 })).toEqual({ price: 300000, source: "convenit" });
    expect(reservationPrice({ contract: 250000, puppy: 1, litter: 200000 })).toEqual({ price: 250000, source: "contract" });
    expect(reservationPrice({ agreed: 0, puppy: 220000, litter: 200000 })).toEqual({ price: 220000, source: "pui" });
    expect(reservationPrice({ litter: 200000 })).toEqual({ price: 200000, source: "fatare" });
  });

  it("returns null when no price is known", () => {
    expect(reservationPrice({ agreed: null, contract: undefined })).toBeNull();
  });
});

describe("balanceOf", () => {
  it("sums only income and computes the remaining balance", () => {
    const b = balanceOf(300000, [
      { type: "incasare", amount: 100000 },
      { type: "cheltuiala", amount: 50000 },
      { type: "incasare", amount: 50000 },
    ]);
    expect(b).toEqual({ total: 300000, paid: 150000, balance: 150000, settled: false });
  });

  it("treats overpayment as settled with zero balance", () => {
    expect(balanceOf(100000, [{ type: "incasare", amount: 120000 }])).toEqual({ total: 100000, paid: 120000, balance: 0, settled: true });
  });

  it("has no balance without a total", () => {
    expect(balanceOf(null, [{ type: "incasare", amount: 1000 }])).toEqual({ total: null, paid: 1000, balance: null, settled: false });
  });
});

describe("totals", () => {
  const entries = [
    { type: "incasare" as const, amount: 100000, litter: "a" },
    { type: "cheltuiala" as const, amount: 370000, litter: "a" },
    { type: "cheltuiala" as const, amount: 15000, litter: null },
  ];

  it("computes income, expenses and profit (which can be negative)", () => {
    expect(totalsOf(entries)).toEqual({ income: 100000, expenses: 385000, profit: -285000 });
  });

  it("groups by litter with unassigned entries under null", () => {
    const map = totalsByLitter(entries);
    expect(map.get("a")).toEqual({ income: 100000, expenses: 370000, profit: -270000 });
    expect(map.get(null)).toEqual({ income: 0, expenses: 15000, profit: -15000 });
  });
});

describe("categoryMatchesType", () => {
  it("rejects an expense category on income", () => {
    expect(categoryMatchesType("incasare", "avans")).toBe(true);
    expect(categoryMatchesType("incasare", "hrana")).toBe(false);
    expect(categoryMatchesType("cheltuiala", "veterinar")).toBe(true);
  });
});

describe("leiToBani", () => {
  it("parses plain, decimal and thousands-separated amounts", () => {
    expect(leiToBani("1500")).toBe(150000);
    expect(leiToBani("1500,5")).toBe(150050);
    expect(leiToBani("1500.25")).toBe(150025);
    expect(leiToBani("1.500")).toBe(150000);
    expect(leiToBani("12.345,67")).toBe(1234567);
  });

  it("rejects invalid input", () => {
    expect(leiToBani("")).toBeNull();
    expect(leiToBani("abc")).toBeNull();
    expect(leiToBani("-5")).toBeNull();
    expect(leiToBani("1,2,3")).toBeNull();
  });
});

describe("costPerPuppyOf", () => {
  it("divides litter expenses by puppy count and returns null when 0", () => {
    expect(costPerPuppyOf(699000, 9)).toBe(77667);
    expect(costPerPuppyOf(0, 9)).toBe(0);
    expect(costPerPuppyOf(699000, 0)).toBeNull();
  });
});

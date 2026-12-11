import { describe, expect, it } from "vitest";
import { parseDay, parseGrams, parseWeightCsv, weightsToCsv } from "@/lib/weight-import.ts";
import { dayOfLife, isEarlyWeight } from "@/convex/shared/weights.ts";

describe("parseDay", () => {
  it("accepts Romanian and ISO dates", () => {
    expect(parseDay("29.10.2026")).toBe("2026-10-29");
    expect(parseDay("3/1/2026")).toBe("2026-01-03");
    expect(parseDay("2026-10-29")).toBe("2026-10-29");
  });
  it("rejects impossible dates", () => {
    expect(parseDay("31.02.2026")).toBeNull();
    expect(parseDay("ieri")).toBeNull();
  });
});

describe("parseGrams", () => {
  it("reads grams and kilograms", () => {
    expect(parseGrams("1540")).toBe(1540);
    expect(parseGrams("1.540")).toBe(1540);
    expect(parseGrams("1540 g")).toBe(1540);
    expect(parseGrams("1,54 kg")).toBe(1540);
  });
  it("rejects empty or zero values", () => {
    expect(parseGrams("")).toBeNull();
    expect(parseGrams("0")).toBeNull();
    expect(parseGrams("abc")).toBeNull();
  });
});

describe("parseWeightCsv", () => {
  it("parses the wide layout with BOM and semicolons", () => {
    const csv = "\uFEFFdata;Rosu;Verde\r\n29.10.2026;520;\r\n30.10.2026;560;610\r\n";
    const { rows, issues, error } = parseWeightCsv(csv);
    expect(error).toBeUndefined();
    expect(issues).toEqual([]);
    expect(rows).toEqual([
      { puppy: "Rosu", date: "2026-10-29", weightG: 520 },
      { puppy: "Rosu", date: "2026-10-30", weightG: 560 },
      { puppy: "Verde", date: "2026-10-30", weightG: 610 },
    ]);
  });

  it("parses the long layout and reports bad records", () => {
    const csv = "pui;data;greutate\nRosu;29.10.2026;520\nVerde;bad;600\n";
    const { rows, issues } = parseWeightCsv(csv);
    expect(rows).toEqual([{ puppy: "Rosu", date: "2026-10-29", weightG: 520 }]);
    expect(issues).toEqual([{ record: 2, reason: "Dată invalidă." }]);
  });

  it("requires a date column", () => {
    expect(parseWeightCsv("pui;greutate\nRosu;500").error).toBe("Lipsește coloana „data”.");
  });

  it("round-trips with weightsToCsv", () => {
    const csv = weightsToCsv(["Rosu"], [{ date: "2026-10-29", weights: [520] }]);
    expect(parseWeightCsv(csv).rows).toEqual([{ puppy: "Rosu", date: "2026-10-29", weightG: 520 }]);
  });
});

describe("weight age rules", () => {
  it("counts the birth day as day 0", () => {
    expect(dayOfLife("2026-10-29", "2026-10-29")).toBe(0);
    expect(dayOfLife("2026-10-29", "2026-12-31")).toBe(63);
  });
  it("marks weighings before 63 days as breeder-only", () => {
    expect(isEarlyWeight("2026-10-29", "2026-12-30")).toBe(true);
    expect(isEarlyWeight("2026-10-29", "2026-12-31")).toBe(false);
    expect(isEarlyWeight(null, "2026-10-30")).toBe(false);
  });
});

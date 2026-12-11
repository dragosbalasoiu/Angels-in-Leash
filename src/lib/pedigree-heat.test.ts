import { describe, expect, it } from "vitest";
import {
  computeCoi,
  isValidPosition,
  mergeTrees,
  positionLabel,
  positionsForGeneration,
  underParent,
} from "@/convex/shared/pedigree.ts";
import { averageInterval, estimatedWhelping, summarizeHeats } from "@/convex/shared/heat.ts";

describe("pedigree positions", () => {
  it("accepts only S/D paths up to 4 letters", () => {
    expect(isValidPosition("SDSD")).toBe(true);
    expect(isValidPosition("SDSDS")).toBe(false);
    expect(isValidPosition("")).toBe(false);
    expect(isValidPosition("SX")).toBe(false);
  });
  it("lists a generation sire side first", () => {
    expect(positionsForGeneration(2)).toEqual(["SS", "SD", "DS", "DD"]);
    expect(positionsForGeneration(4)).toHaveLength(16);
  });
  it("names relations in Romanian", () => {
    expect(positionLabel("S")).toBe("Tatăl");
    expect(positionLabel("SD")).toBe("Mama tatălui");
    expect(positionLabel("DDS")).toBe("Tatăl mamei mamei");
  });
  it("drops positions beyond 4 generations when nesting a parent's tree", () => {
    expect(underParent("S", [{ pos: "D" }, { pos: "DDDD" }])).toEqual([{ pos: "SD" }]);
  });
});

describe("computeCoi", () => {
  it("is zero without common ancestors", () => {
    expect(computeCoi([{ pos: "S", name: "A" }, { pos: "D", name: "B" }]).coi).toBe(0);
  });
  it("gives 12.5% for half-siblings (shared grandsire)", () => {
    const r = computeCoi([
      { pos: "S", name: "Tata" },
      { pos: "D", name: "Mama" },
      { pos: "SS", name: "Bunicul" },
      { pos: "DS", name: "bunicul " },
    ]);
    expect(r.coi).toBeCloseTo(0.125);
    expect(r.ancestors[0]).toMatchObject({ name: "Bunicul", paths: 1 });
  });
  it("gives 25% for a father × daughter mating", () => {
    expect(computeCoi([{ pos: "S", name: "X" }, { pos: "D", name: "Fiica" }, { pos: "DS", name: "X" }]).coi).toBeCloseTo(0.25);
  });
  it("gives 25% for full siblings and does not double count through shared parents", () => {
    const cells = [
      { pos: "S", name: "Frate" },
      { pos: "D", name: "Soră" },
      { pos: "SS", name: "P" },
      { pos: "SD", name: "M" },
      { pos: "DS", name: "P" },
      { pos: "DD", name: "M" },
      // P's sire appears behind P on both sides; those paths go through P and must not count.
      { pos: "SSS", name: "Bunic" },
      { pos: "DSS", name: "Bunic" },
    ];
    expect(computeCoi(cells).coi).toBeCloseTo(0.25);
  });
});

describe("mergeTrees", () => {
  it("lets manual entries win and reports differing derived names", () => {
    const { cells, conflicts } = mergeTrees(
      [{ pos: "S", name: "Amnar de Predeal" }, { pos: "SS", name: "Corb" }],
      [
        { pos: "S", name: "amnar de predeal", dogId: "d1" },
        { pos: "SS", name: "Lupu", dogId: null },
      ],
    );
    expect(cells.find((c) => c.pos === "S")).toMatchObject({ source: "manual", dogId: "d1" });
    expect(conflicts).toEqual([{ pos: "SS", manual: "Corb", derived: "Lupu" }]);
  });
});

describe("summarizeHeats", () => {
  it("averages only the last 4 intervals", () => {
    const starts = ["2023-01-01", "2023-03-02", "2023-09-01", "2024-03-01", "2024-09-01", "2025-03-01"];
    // Last 4 intervals: 183, 182, 184, 181 → 182.5 → 183
    expect(averageInterval(starts)).toBe(183);
  });
  it("estimates the next two heats from the female's own average", () => {
    const s = summarizeHeats([{ startDate: "2025-01-01" }, { startDate: "2025-07-01" }], 150);
    expect(s.source).toBe("own");
    expect(s.interval).toBe(181);
    expect(s.next).toEqual(["2025-12-29", "2026-06-28"]);
  });
  it("falls back to the dam's average, then to 180 days", () => {
    expect(summarizeHeats([{ startDate: "2025-01-01" }], 170)).toMatchObject({ source: "dam", interval: 170 });
    expect(summarizeHeats([{ startDate: "2025-01-01" }], null)).toMatchObject({ source: "default", interval: 180 });
    expect(summarizeHeats([]).next).toEqual([]);
  });
  it("estimates the first heat from birthDate when no cycle is recorded", () => {
    expect(summarizeHeats([], 170, "2026-01-01")).toMatchObject({
      last: null,
      source: "dam",
      interval: 170,
      next: ["2026-06-20", "2026-12-07"],
    });
    expect(summarizeHeats([], null, "2026-01-01")).toMatchObject({
      last: null,
      source: "default",
      interval: 180,
      next: ["2026-06-30", "2026-12-27"],
    });
  });
  it("dates whelping 63 days after ovulation, else after the first mating", () => {
    expect(estimatedWhelping({ ovulationDate: "2026-08-25", matingDates: ["2026-08-26"] })).toBe("2026-10-27");
    expect(estimatedWhelping({ ovulationDate: null, matingDates: ["2026-08-28", "2026-08-26"] })).toBe("2026-10-28");
    expect(estimatedWhelping({ matingDates: [] })).toBeNull();
  });
});

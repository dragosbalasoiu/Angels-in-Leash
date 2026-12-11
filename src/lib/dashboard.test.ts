import { describe, expect, it } from "vitest";
import { DASHBOARD_CARDS, normalizeLayout } from "@/convex/shared/dashboard.ts";

describe("normalizeLayout", () => {
  it("returns the default order when nothing is saved", () => {
    expect(normalizeLayout(undefined)).toEqual([...DASHBOARD_CARDS]);
  });

  it("keeps the saved order and appends cards added later", () => {
    const result = normalizeLayout(["finante", "mesaje"]);
    expect(result.slice(0, 2)).toEqual(["finante", "mesaje"]);
    expect([...result].sort()).toEqual([...DASHBOARD_CARDS].sort());
  });

  it("drops unknown and duplicate ids", () => {
    const result = normalizeLayout(["mesaje", "vechi", "mesaje"]);
    expect(result.filter((id) => id === "mesaje")).toHaveLength(1);
    expect(result).not.toContain("vechi");
    expect(result).toHaveLength(DASHBOARD_CARDS.length);
  });
});

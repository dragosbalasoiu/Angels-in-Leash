import { describe, expect, it } from "vitest";
import { buyerProfile, majorityLetter, matchPuppy, puppyLevel } from "@/convex/shared/match.ts";

describe("majorityLetter", () => {
  it("picks the most frequent letter, earlier letter on ties", () => {
    expect(majorityLetter({ A: 1, B: 5, C: 2 })).toBe("B");
    expect(majorityLetter({ A: 3, B: 3, C: 0 })).toBe("A");
    expect(majorityLetter({ A: 0, B: 0, C: 0 })).toBeNull();
  });
});

describe("puppyLevel", () => {
  it("is the majority score, ties going towards 3", () => {
    expect(puppyLevel([3, 3, 2, 4])).toBe(3);
    expect(puppyLevel([2, 4])).toBe(2);
    expect(puppyLevel([2, 3])).toBe(3);
    expect(puppyLevel([])).toBeNull();
    expect(puppyLevel([9, 0])).toBeNull();
  });
});

const QUESTIONS = [
  { id: "q1", section: "Mediul de viață", label: "Unde va locui câinele?" },
  { id: "q2", section: "Dinamica socială", label: "Care este structura familiei?" },
  { id: "q3", section: "Experiența", label: "Stil de educație" },
];

describe("buyerProfile", () => {
  it("reads family and environment from their questions", () => {
    const p = buyerProfile({ q1: "C", q2: "A", q3: "B" }, QUESTIONS);
    expect(p.family).toBe("A");
    expect(p.environment).toBe("C");
    expect(p.profile).toBe("A");
  });
  it("falls back to the overall profile", () => {
    const p = buyerProfile({ q3: "B" }, QUESTIONS);
    expect(p).toMatchObject({ profile: "B", family: "B", environment: "B" });
  });
});

describe("matchPuppy", () => {
  it("never pairs an A family with a level-4 puppy", () => {
    const r = matchPuppy({ profile: "B", family: "A", environment: "B" }, [4, 4, 3]);
    expect(r).toMatchObject({ excluded: true });
  });
  it("never places a level-2 puppy in a C environment", () => {
    const r = matchPuppy({ profile: "B", family: "B", environment: "C" }, [2, 2, 3]);
    expect(r).toMatchObject({ excluded: true });
  });
  it("scores a balanced puppy highest for a B buyer", () => {
    const buyer = { profile: "B" as const, family: "B" as const, environment: "B" as const };
    const balanced = matchPuppy(buyer, [3, 3, 3]);
    const shy = matchPuppy(buyer, [2, 2, 3]);
    expect(balanced).toEqual({ excluded: false, percent: 100 });
    expect(shy && !shy.excluded && shy.percent).toBeLessThan(100);
  });
  it("returns null without scores or buyer answers", () => {
    expect(matchPuppy({ profile: "B", family: "B", environment: "B" }, [])).toBeNull();
    expect(matchPuppy({ profile: null, family: null, environment: null }, [3])).toBeNull();
  });
});

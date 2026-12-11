// Pure scoring rules shared by the backend and the UI.
// Buyer profile = majority letter of the A/B/C answers. Puppy level = majority
// temperament score (1..5, 3 = balanced).

export type Letter = "A" | "B" | "C";
export const LETTERS: readonly Letter[] = ["A", "B", "C"];

export type LetterCounts = Record<Letter, number>;

export function countLetters(letters: Iterable<Letter>): LetterCounts {
  const counts: LetterCounts = { A: 0, B: 0, C: 0 };
  for (const l of letters) counts[l] += 1;
  return counts;
}

/**
 * Majority letter; null with no answers. Ties go to the earlier letter
 * (A before B before C), the more cautious verdict for this breed.
 */
export function majorityLetter(counts: LetterCounts): Letter | null {
  let best: Letter | null = null;
  for (const l of LETTERS) {
    if (counts[l] > 0 && (best === null || counts[l] > counts[best])) best = l;
  }
  return best;
}

/** Majority temperament score; ties go to the score closest to 3. Null without scores. */
export function puppyLevel(scores: number[]): number | null {
  const valid = scores.filter((s) => Number.isInteger(s) && s >= 1 && s <= 5);
  if (valid.length === 0) return null;
  const freq = new Map<number, number>();
  for (const s of valid) freq.set(s, (freq.get(s) ?? 0) + 1);
  let best = valid[0];
  for (const [score, n] of freq) {
    const bestN = freq.get(best) ?? 0;
    if (n > bestN || (n === bestN && Math.abs(score - 3) < Math.abs(best - 3))) best = score;
  }
  return best;
}

export function averageScore(scores: number[]): number | null {
  const valid = scores.filter((s) => s >= 1 && s <= 5);
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

export type BuyerProfile = {
  /** Majority over all answers. */
  profile: Letter | null;
  /** Answer to the household question ("familie"), else the overall profile. */
  family: Letter | null;
  /** Majority of the living-environment section ("mediu"), else the overall profile. */
  environment: Letter | null;
  counts: LetterCounts;
};

type BuyerQuestion = { id: string; section: string; label: string };

export function buyerProfile(
  answers: Record<string, Letter>,
  questions: BuyerQuestion[],
): BuyerProfile {
  const counts = countLetters(Object.values(answers));
  const profile = majorityLetter(counts);
  const familyQ = questions.find((q) => /famili/i.test(q.label));
  const envLetters = questions
    .filter((q) => /mediu/i.test(q.section))
    .map((q) => answers[q.id])
    .filter((l): l is Letter => l !== undefined);
  return {
    profile,
    family: (familyQ && answers[familyQ.id]) || profile,
    environment: envLetters.length > 0 ? majorityLetter(countLetters(envLetters)) : profile,
    counts,
  };
}

/** The temperament each profile does best with: calm companions to bolder guardians. */
const TARGET: Record<Letter, number> = { A: 2.6, B: 3, C: 3.4 };

export type MatchResult =
  | { excluded: false; percent: number }
  | { excluded: true; reason: string };

/**
 * Compatibility of a tested puppy with a buyer. Hard rules first (never an A family
 * with a level-4 puppy, never a level-2 puppy in a C environment), then a percent
 * from how far the puppy's average score sits from the profile's ideal.
 */
export function matchPuppy(
  buyer: Pick<BuyerProfile, "profile" | "family" | "environment">,
  scores: number[],
): MatchResult | null {
  const level = puppyLevel(scores);
  const avg = averageScore(scores);
  if (level === null || avg === null || buyer.profile === null) return null;
  if (buyer.family === "A" && level === 4) {
    return { excluded: true, reason: "Familie de tip A cu pui de nivel 4" };
  }
  if (buyer.environment === "C" && level === 2) {
    return { excluded: true, reason: "Pui de nivel 2 într-un mediu de tip C" };
  }
  // Extreme levels (1 and 5) are a poor fit for every home.
  const extremePenalty = level === 1 || level === 5 ? 30 : 0;
  const distance = Math.abs(avg - TARGET[buyer.profile]);
  const percent = Math.round(100 - distance * 40 - extremePenalty);
  return { excluded: false, percent: Math.max(0, Math.min(100, percent)) };
}

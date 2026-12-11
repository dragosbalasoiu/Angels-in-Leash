// Pedigree helpers shared by the backend and the UI.
// Positions are S/D paths from the subject: "S" = sire, "SD" = sire's dam, max 4 letters.

export const MAX_GENERATIONS = 4;
export const POSITION_RE = /^[SD]{1,4}$/;

export type PedigreeCell = {
  pos: string;
  name: string;
  /** "manual" = typed on this dog's pedigree; "db" = derived from linked parents. */
  source: "manual" | "db";
  dogId: string | null;
};

export function isValidPosition(pos: string): boolean {
  return POSITION_RE.test(pos);
}

/** Every position of one generation, sire side first ("SS", "SD", "DS", "DD"). */
export function positionsForGeneration(generation: number): string[] {
  if (generation <= 0) return [""];
  return positionsForGeneration(generation - 1).flatMap((p) => [`${p}S`, `${p}D`]);
}

/** Readable relation for a position, e.g. "SD" = "Mama tatălui". */
export function positionLabel(pos: string): string {
  const first = pos[0] === "S" ? "Tatăl" : "Mama";
  if (pos.length === 1) return first;
  const parent = pos.slice(0, -1);
  const own = pos.endsWith("S") ? "Tatăl" : "Mama";
  return `${own} ${parentGenitive(parent)}`;
}

function parentGenitive(pos: string): string {
  if (pos.length === 1) return pos === "S" ? "tatălui" : "mamei";
  const own = pos.endsWith("S") ? "tatălui" : "mamei";
  return `${own} ${parentGenitive(pos.slice(0, -1))}`;
}

/** Only official names matter: compare without case, diacritics or extra spaces. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export type CommonAncestor = { name: string; contribution: number; paths: number };
export type CoiResult = { coi: number; ancestors: CommonAncestor[] };

/**
 * Wright's coefficient of inbreeding from a subject's tree (4 generations).
 * Each pair of paths (sire side, dam side) to the same ancestor adds
 * (1/2)^(n1 + n2 + 1), counting a pair only when the two paths share no
 * other individual. The ancestors' own inbreeding is unknown and taken as 0.
 */
export function computeCoi(cells: Array<{ pos: string; name: string }>): CoiResult {
  const byPos = new Map<string, string>();
  for (const c of cells) {
    if (isValidPosition(c.pos) && c.name.trim()) byPos.set(c.pos, normalizeName(c.name));
  }
  const display = new Map<string, string>();
  for (const c of cells) {
    const key = normalizeName(c.name);
    if (key && !display.has(key)) display.set(key, c.name.trim());
  }

  const occurrences = (side: "S" | "D") => [...byPos.entries()].filter(([pos]) => pos.startsWith(side));
  const between = (pos: string) => {
    const names: string[] = [];
    for (let i = 1; i < pos.length; i++) {
      const n = byPos.get(pos.slice(0, i));
      if (n) names.push(n);
    }
    return names;
  };

  const totals = new Map<string, CommonAncestor>();
  let coi = 0;
  for (const [sPos, sName] of occurrences("S")) {
    for (const [dPos, dName] of occurrences("D")) {
      if (sName !== dName) continue;
      const sPath = between(sPos);
      const dPath = between(dPos);
      if (sPath.some((n) => dPath.includes(n))) continue;
      const contribution = 0.5 ** (sPos.length + dPos.length - 1);
      coi += contribution;
      const entry = totals.get(sName) ?? { name: display.get(sName) ?? sName, contribution: 0, paths: 0 };
      entry.contribution += contribution;
      entry.paths += 1;
      totals.set(sName, entry);
    }
  }
  return {
    coi,
    ancestors: [...totals.values()].sort((a, b) => b.contribution - a.contribution),
  };
}

/** Names present on both the sire and the dam side (highlighted in the bracket). */
export function sharedNames(cells: Array<{ pos: string; name: string }>): Set<string> {
  const sire = new Set(cells.filter((c) => c.pos.startsWith("S")).map((c) => normalizeName(c.name)));
  const dam = new Set(cells.filter((c) => c.pos.startsWith("D")).map((c) => normalizeName(c.name)));
  return new Set([...sire].filter((n) => n && dam.has(n)));
}

/** Prefixes every position of a parent's tree, keeping the result within 4 generations. */
export function underParent<T extends { pos: string }>(side: "S" | "D", tree: T[]): T[] {
  return tree
    .map((c) => ({ ...c, pos: `${side}${c.pos}` }))
    .filter((c) => c.pos.length <= MAX_GENERATIONS);
}

export type PedigreeConflict = { pos: string; manual: string; derived: string };

/** Manual entries win; a differing derived name is reported as a conflict. */
export function mergeTrees(
  manual: Array<{ pos: string; name: string }>,
  derived: Array<{ pos: string; name: string; dogId: string | null }>,
): { cells: PedigreeCell[]; conflicts: PedigreeConflict[] } {
  const cells = new Map<string, PedigreeCell>();
  for (const d of derived) cells.set(d.pos, { pos: d.pos, name: d.name, source: "db", dogId: d.dogId });
  const conflicts: PedigreeConflict[] = [];
  for (const m of manual) {
    const prev = cells.get(m.pos);
    if (prev && normalizeName(prev.name) !== normalizeName(m.name)) {
      conflicts.push({ pos: m.pos, manual: m.name, derived: prev.name });
    }
    const sameDog = prev && normalizeName(prev.name) === normalizeName(m.name) ? prev.dogId : null;
    cells.set(m.pos, { pos: m.pos, name: m.name, source: "manual", dogId: sameDog });
  }
  return {
    cells: [...cells.values()].sort((a, b) => a.pos.length - b.pos.length || a.pos.localeCompare(b.pos)),
    conflicts: conflicts.sort((a, b) => a.pos.length - b.pos.length),
  };
}

/** COI tone thresholds: under 3.125% low, under 6.25% moderate, above high. */
export function coiLevel(coi: number): "low" | "moderate" | "high" {
  if (coi < 0.03125) return "low";
  if (coi < 0.0625) return "moderate";
  return "high";
}

import Papa from "papaparse";

export type WeightRow = { puppy: string; date: string; weightG: number };
export type ImportIssue = { record: number; reason: string };
export type ParsedWeights = { rows: WeightRow[]; issues: ImportIssue[]; error?: string };

const norm = (s: string) =>
  s
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const DATE_HEADERS = ["data", "date", "zi"];
const PUPPY_HEADERS = ["pui", "puppy", "nume", "caine", "zgarda", "culoare"];
const WEIGHT_HEADERS = ["greutate", "greutate_g", "greutate (g)", "grame", "g", "weight", "weight_g"];

/** "29.10.2026", "29/10/2026" or "2026-10-29" -> "2026-10-29". */
export function parseDay(value: string): string | null {
  const v = value.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
  const ro = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(v);
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : ro ? [ro[3], ro[2], ro[1]] : [];
  if (!y || !m || !d) return null;
  const out = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  const check = new Date(`${out}T00:00:00Z`);
  return Number.isNaN(check.getTime()) || check.toISOString().slice(0, 10) !== out ? null : out;
}

/** "1.540", "1540", "1540 g", "1,54 kg" -> grams. */
export function parseGrams(value: string): number | null {
  const v = value.trim().toLowerCase().replace(/\s+/g, "");
  if (!v) return null;
  if (v.endsWith("kg")) {
    const kg = Number(v.slice(0, -2).replace(",", "."));
    return Number.isFinite(kg) && kg > 0 ? Math.round(kg * 1000) : null;
  }
  const digits = v.replace(/g$/, "").replace(/[.,](?=\d{3}$)/, "");
  const grams = Number(digits.replace(",", "."));
  return Number.isFinite(grams) && grams > 0 ? Math.round(grams) : null;
}

/**
 * Accepts two layouts, separated by ";" (Excel RO) or ",":
 * - long:  pui;data;greutate  (one weighing per row)
 * - wide:  data;Rosu;Verde;...  (one day per row, one column per puppy)
 */
export function parseWeightCsv(text: string): ParsedWeights {
  const result = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    delimiter: "",
    delimitersToGuess: [";", ",", "\t"],
    skipEmptyLines: "greedy",
  });
  const [header, ...records] = result.data;
  if (!header || header.length < 2) return { rows: [], issues: [], error: "Fișierul nu are un rând de antet." };
  const heads = header.map(norm);
  const issues: ImportIssue[] = result.errors.map((e) => ({ record: (e.row ?? 0) + 1, reason: e.message }));
  const rows: WeightRow[] = [];

  const dateCol = heads.findIndex((h) => DATE_HEADERS.includes(h));
  const puppyCol = heads.findIndex((h) => PUPPY_HEADERS.includes(h));
  const weightCol = heads.findIndex((h) => WEIGHT_HEADERS.includes(h));
  if (dateCol < 0) return { rows: [], issues, error: "Lipsește coloana „data”." };

  if (puppyCol >= 0 && weightCol >= 0) {
    records.forEach((rec, i) => {
      const date = parseDay(rec[dateCol] ?? "");
      const grams = parseGrams(rec[weightCol] ?? "");
      const puppy = (rec[puppyCol] ?? "").trim();
      if (!puppy || !date || grams === null) {
        issues.push({ record: i + 1, reason: !puppy ? "Lipsește puiul." : !date ? "Dată invalidă." : "Greutate invalidă." });
        return;
      }
      rows.push({ puppy, date, weightG: grams });
    });
    return { rows, issues };
  }

  records.forEach((rec, i) => {
    const date = parseDay(rec[dateCol] ?? "");
    if (!date) {
      issues.push({ record: i + 1, reason: "Dată invalidă." });
      return;
    }
    header.forEach((name, col) => {
      if (col === dateCol) return;
      const raw = (rec[col] ?? "").trim();
      if (!raw) return;
      const grams = parseGrams(raw);
      const puppy = name.replace(/^\uFEFF/, "").trim();
      if (grams === null || !puppy) {
        issues.push({ record: i + 1, reason: `Greutate invalidă pentru ${puppy || "coloana " + (col + 1)}.` });
        return;
      }
      rows.push({ puppy, date, weightG: grams });
    });
  });
  return { rows, issues };
}

/** Wide CSV (BOM + ";") that Excel opens correctly, usable as an import template. */
export function weightsToCsv(puppies: string[], days: Array<{ date: string; weights: Array<number | null> }>): string {
  const lines = [["data", ...puppies].join(";")];
  for (const d of days) {
    const [y, m, dd] = d.date.split("-");
    lines.push([`${dd}.${m}.${y}`, ...d.weights.map((w) => (w === null ? "" : String(w)))].join(";"));
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

import type { FinanceCategory, FinanceType } from "./validators";

// All amounts are integer bani (1 leu = 100 bani).

export const INCOME_CATEGORIES: FinanceCategory[] = ["avans", "vanzare_pui", "taxa_monta", "alte_incasari"];
export const EXPENSE_CATEGORIES: FinanceCategory[] = [
  "hrana",
  "veterinar",
  "monta",
  "inscrieri",
  "echipamente",
  "transport",
  "publicitate",
  "utilitati",
  "alte_cheltuieli",
];

export function categoriesFor(type: FinanceType): FinanceCategory[] {
  return type === "incasare" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function categoryMatchesType(type: FinanceType, category: FinanceCategory): boolean {
  return categoriesFor(type).includes(category);
}

export type PriceSource = "convenit" | "contract" | "pui" | "fatare";

/**
 * Agreed total for a reservation. The explicitly agreed price wins, then the
 * live contract, then the allocated puppy's price, then the litter default.
 */
export function reservationPrice(sources: {
  agreed?: number | null;
  contract?: number | null;
  puppy?: number | null;
  litter?: number | null;
}): { price: number; source: PriceSource } | null {
  const order: [PriceSource, number | null | undefined][] = [
    ["convenit", sources.agreed],
    ["contract", sources.contract],
    ["pui", sources.puppy],
    ["fatare", sources.litter],
  ];
  for (const [source, value] of order) {
    if (typeof value === "number" && value > 0) return { price: value, source };
  }
  return null;
}

export type Balance = { total: number | null; paid: number; balance: number | null; settled: boolean };

/** Paid is the sum of income entries; balance never goes below zero (overpayment shows as settled). */
export function balanceOf(total: number | null, payments: { type: FinanceType; amount: number }[]): Balance {
  const paid = payments.reduce((sum, p) => (p.type === "incasare" ? sum + p.amount : sum), 0);
  if (total === null) return { total, paid, balance: null, settled: false };
  const balance = Math.max(0, total - paid);
  return { total, paid, balance, settled: balance === 0 };
}

export type Totals = { income: number; expenses: number; profit: number };

export function totalsOf(entries: { type: FinanceType; amount: number }[]): Totals {
  let income = 0;
  let expenses = 0;
  for (const e of entries) {
    if (e.type === "incasare") income += e.amount;
    else expenses += e.amount;
  }
  return { income, expenses, profit: income - expenses };
}

/** Totals per litter key; entries without a litter are grouped under `null`. */
export function totalsByLitter<K extends string>(
  entries: { type: FinanceType; amount: number; litter?: K | null }[],
): Map<K | null, Totals> {
  const groups = new Map<K | null, { type: FinanceType; amount: number }[]>();
  for (const e of entries) {
    const key = e.litter ?? null;
    const list = groups.get(key) ?? [];
    list.push(e);
    groups.set(key, list);
  }
  return new Map([...groups].map(([k, list]) => [k, totalsOf(list)]));
}

/** Parses a lei amount typed by the user ("1.500", "1500,50") into bani. */
export function leiToBani(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?$|^\d+(?:[.,]\d{1,2})?$/.test(trimmed)) return null;
  // Dots followed by exactly three digits are thousands separators.
  const normalized = /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(trimmed)
    ? trimmed.replace(/\./g, "").replace(",", ".")
    : trimmed.replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

/** Expense per puppy in bani, or null when the litter has no puppies recorded. */
export function costPerPuppyOf(expenses: number, puppyCount: number): number | null {
  return puppyCount > 0 ? Math.round(expenses / puppyCount) : null;
}

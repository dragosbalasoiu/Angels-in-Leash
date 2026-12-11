// Dashboard card ids, shared by the backend (layout validation) and the UI.

export const DASHBOARD_CARDS = [
  "rezervari",
  "mesaje",
  "sanatate",
  "calendar_sanatate",
  "calduri",
  "fatari",
  "contracte",
  "finante",
] as const;

export type DashboardCard = (typeof DASHBOARD_CARDS)[number];

export function isDashboardCard(id: string): id is DashboardCard {
  return (DASHBOARD_CARDS as readonly string[]).includes(id);
}

/**
 * The saved order with unknown or repeated ids dropped and cards added after
 * the layout was saved appended at the end, so every card shows exactly once.
 */
export function normalizeLayout(saved: readonly string[] | null | undefined): DashboardCard[] {
  const seen = new Set<DashboardCard>();
  for (const id of saved ?? []) {
    if (isDashboardCard(id)) seen.add(id);
  }
  for (const id of DASHBOARD_CARDS) seen.add(id);
  return [...seen];
}

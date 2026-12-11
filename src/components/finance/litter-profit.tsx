import { PawPrint } from "lucide-react";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { formatLei, formatYear } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import type { FinanceOverview } from "./ledger.tsx";

type Row = {
  key: string;
  name: string;
  sub: string;
  income: number;
  expenses: number;
  profit: number;
  puppyCount?: number;
  costPerPuppy?: number | null;
};

function ProfitRow({ row }: { row: Row }) {
  const max = Math.max(row.income, row.expenses, 1);
  return (
    <article className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{row.name}</h3>
          <p className="text-xs text-muted-foreground">{row.sub}</p>
        </div>
        <p className={cn("font-mono text-lg font-medium", row.profit < 0 ? "text-destructive" : "text-primary")}>
          {row.profit < 0 ? "−" : "+"}
          {formatLei(Math.abs(row.profit))}
        </p>
      </header>
      <dl className="space-y-2 font-mono text-xs">
        {[
          { label: "Încasări", value: row.income, bar: "bg-primary" },
          { label: "Cheltuieli", value: row.expenses, bar: "bg-muted-foreground/50" },
        ].map((b) => (
          <div key={b.label} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3">
            <dt className="text-muted-foreground">{b.label}</dt>
            <div className="h-1.5 rounded-full bg-muted">
              <div className={cn("h-full rounded-full", b.bar)} style={{ width: `${(b.value / max) * 100}%` }} />
            </div>
            <dd>{formatLei(b.value)}</dd>
          </div>
        ))}
      </dl>
      {row.costPerPuppy !== undefined && row.costPerPuppy !== null && row.puppyCount ? (
        <div className="flex items-center justify-between border-t pt-2.5 text-xs">
          <span className="text-muted-foreground">
            Cost per pui ({row.puppyCount} {row.puppyCount === 1 ? "pui" : "pui"})
          </span>
          <span className="font-mono font-medium">{formatLei(row.costPerPuppy)}</span>
        </div>
      ) : null}
    </article>
  );
}

/** Income minus expenses per litter, newest first, plus general costs. */
export default function LitterProfit({ overview }: { overview: FinanceOverview }) {
  const rows: Row[] = overview.perLitter.map((l) => ({
    key: l._id,
    name: l.name,
    sub: l.birthDate ? `născută în ${formatYear(l.birthDate)}` : "nenăscută încă",
    income: l.income,
    expenses: l.expenses,
    profit: l.profit,
    puppyCount: l.puppyCount,
    costPerPuppy: l.costPerPuppy,
  }));
  if (overview.unassigned) {
    rows.push({ key: "general", name: "Cheltuieli generale", sub: "fără fătare asociată", ...overview.unassigned });
  }
  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PawPrint />
          </EmptyMedia>
          <EmptyTitle>Nimic de calculat încă</EmptyTitle>
          <EmptyDescription>Leagă încasările și cheltuielile de o fătare ca să vezi profitul ei.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {rows.map((r) => (
        <ProfitRow key={r.key} row={r} />
      ))}
    </div>
  );
}

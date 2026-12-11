import { useState } from "react";
import type { FunctionReturnType } from "convex/server";
import { useMutation } from "convex/react";
import { Check, Pencil, Plus, Wallet } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { leiToBani } from "@/convex/shared/finance.ts";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { errorMessage, formatDate, formatLei } from "@/lib/format.ts";
import { FINANCE_CATEGORY_LABEL, PRICE_SOURCE_LABEL, WAITLIST_STATUS_LABEL } from "@/lib/labels.ts";
import type { EntryDraft } from "./entry-dialog.tsx";

export type ReservationFinanceRow = FunctionReturnType<typeof api.admin.finance.reservations>[number];

function PriceEditor({ row, onDone }: { row: ReservationFinanceRow; onDone: () => void }) {
  const save = useMutation(api.admin.finance.setAgreedPrice);
  const [value, setValue] = useState(row.total ? String(row.total / 100) : "");
  const bani = leiToBani(value);

  const submit = async (price: number | null) => {
    try {
      await save({ waitlist: row._id, price });
      toast.success(price === null ? "Prețul convenit a fost șters." : "Prețul a fost salvat.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Prețul nu a putut fi salvat."));
    }
  };

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (bani) void submit(bani);
      }}
    >
      <Input
        aria-label="Preț total (lei)"
        autoFocus
        inputMode="decimal"
        className="h-8 w-32 font-mono"
        placeholder="3000"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <Button size="sm" type="submit" disabled={!bani}>
        <Check aria-hidden />
        Salvează
      </Button>
      {row.agreedPrice !== null ? (
        <Button size="sm" variant="ghost" type="button" onClick={() => void submit(null)}>
          Folosește prețul implicit
        </Button>
      ) : null}
      <Button size="sm" variant="ghost" type="button" onClick={onDone}>
        Renunță
      </Button>
    </form>
  );
}

function ReservationCard({ row, onPay }: { row: ReservationFinanceRow; onPay: (d: EntryDraft) => void }) {
  const [editing, setEditing] = useState(false);
  const percent = row.total ? Math.min(100, Math.round((row.paid / row.total) * 100)) : 0;

  return (
    <article className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-lg font-semibold">{row.name}</h3>
            {row.settled ? (
              <StatusBadge tone="ok">Achitat</StatusBadge>
            ) : row.total === null ? (
              <StatusBadge tone="neutral">Fără preț</StatusBadge>
            ) : (
              <StatusBadge tone="wait">Sold deschis</StatusBadge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {row.litter?.name ?? "Fără fătare"} · {WAITLIST_STATUS_LABEL[row.status]}
            {row.email ? ` · ${row.email}` : ""}
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => onPay({ type: "incasare", waitlist: row._id, litter: row.litter?._id ?? null, category: "avans" })}
        >
          <Plus aria-hidden />
          Plată
        </Button>
      </header>

      <dl className="grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-3 font-mono">
        {[
          { label: "Total", value: row.total },
          { label: "Plătit", value: row.paid },
          { label: "Sold", value: row.balance },
        ].map((c) => (
          <div key={c.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{c.label}</dt>
            <dd className="truncate text-sm font-medium sm:text-lg">{c.value === null ? "–" : formatLei(c.value)}</dd>
          </div>
        ))}
      </dl>
      {row.total !== null ? <Progress value={percent} aria-label={`${percent}% plătit`} /> : null}

      {editing ? (
        <PriceEditor row={row} onDone={() => setEditing(false)} />
      ) : (
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          onClick={() => setEditing(true)}
        >
          <Pencil className="size-3.5" aria-hidden />
          {row.total === null ? "Stabilește prețul total" : `Preț: ${row.priceSource ? PRICE_SOURCE_LABEL[row.priceSource] : ""} · modifică`}
        </button>
      )}

      {row.payments.length > 0 ? (
        <ul className="divide-y border-t text-sm">
          {row.payments.map((p) => (
            <li key={p._id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 truncate">
                <span className="font-mono text-xs text-muted-foreground">{formatDate(p.date)}</span>{" "}
                {p.description ?? FINANCE_CATEGORY_LABEL[p.category]}
              </span>
              <span className="shrink-0 font-mono">{formatLei(p.amount)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

/** One card per reservation: agreed total, what was paid and what remains. */
export default function ReservationBalances({
  rows,
  onPay,
}: {
  rows: ReservationFinanceRow[];
  onPay: (d: EntryDraft) => void;
}) {
  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wallet />
          </EmptyMedia>
          <EmptyTitle>Nicio rezervare cu bani de urmărit</EmptyTitle>
          <EmptyDescription>Rezervările confirmate apar aici cu prețul și plățile lor.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  const open = rows.reduce((s, r) => s + (r.balance ?? 0), 0);
  return (
    <div className="space-y-4">
      <p className="text-center font-mono text-xs text-muted-foreground">
        {rows.length} rezervări · de încasat {formatLei(open)}
      </p>
      {rows.map((r) => (
        <ReservationCard key={r._id} row={r} onPay={onPay} />
      ))}
    </div>
  );
}

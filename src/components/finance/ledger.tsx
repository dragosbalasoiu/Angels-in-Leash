import type { FunctionReturnType } from "convex/server";
import { useMutation } from "convex/react";
import { ArrowDownLeft, ArrowUpRight, Pencil, ReceiptText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { errorMessage, formatDate, formatLei } from "@/lib/format.ts";
import { FINANCE_CATEGORY_LABEL } from "@/lib/labels.ts";
import { cn } from "@/lib/utils.ts";
import type { EntryDraft } from "./entry-dialog.tsx";

export type FinanceOverview = FunctionReturnType<typeof api.admin.finance.overview>;
type Entry = FinanceOverview["entries"][number];

function EntryRow({ entry, onEdit }: { entry: Entry; onEdit: (d: EntryDraft) => void }) {
  const remove = useMutation(api.admin.finance.removeEntry);
  const income = entry.type === "incasare";
  const Icon = income ? ArrowDownLeft : ArrowUpRight;
  const context = [entry.buyerName, entry.litterName].filter(Boolean).join(" · ");

  return (
    <li className="flex min-w-0 items-center gap-2 py-3 sm:gap-3">
      <span
        className={cn(
          "hidden size-8 shrink-0 items-center justify-center rounded-full sm:flex",
          income ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{entry.description ?? FINANCE_CATEGORY_LABEL[entry.category]}</p>
        <p className="truncate text-xs text-muted-foreground">
          <span className="font-mono">{formatDate(entry.date)}</span> · {FINANCE_CATEGORY_LABEL[entry.category]}
          {context ? ` · ${context}` : ""}
        </p>
      </div>
      <span className={cn("shrink-0 font-mono text-xs font-medium sm:text-sm", income ? "text-primary" : "text-foreground")}>
        {income ? "+" : "−"}
        {formatLei(entry.amount)}
      </span>
      <div className="flex shrink-0">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Editează"
          onClick={() =>
            onEdit({
              id: entry._id,
              type: entry.type,
              category: entry.category,
              amount: entry.amount,
              date: entry.date,
              litter: entry.litter,
              waitlist: entry.waitlist,
              description: entry.description,
            })
          }
        >
          <Pencil aria-hidden />
        </Button>
        <ConfirmAction
          trigger={
            <Button size="icon-sm" variant="ghost" aria-label="Șterge" className="text-destructive">
              <Trash2 aria-hidden />
            </Button>
          }
          title="Ștergi înregistrarea?"
          description={`${FINANCE_CATEGORY_LABEL[entry.category]} de ${formatLei(entry.amount)} din ${formatDate(entry.date)}.`}
          onConfirm={async () => {
            try {
              await remove({ id: entry._id });
              toast.success("Înregistrarea a fost ștearsă.");
            } catch (error) {
              toast.error(errorMessage(error, "Nu s-a putut șterge."));
            }
          }}
        />
      </div>
    </li>
  );
}

/** Chronological register of every income and expense line. */
export default function Ledger({
  overview,
  filtered,
  onEdit,
}: {
  overview: FinanceOverview;
  filtered: boolean;
  onEdit: (d: EntryDraft) => void;
}) {
  if (overview.entries.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ReceiptText />
          </EmptyMedia>
          <EmptyTitle>Nicio înregistrare</EmptyTitle>
          <EmptyDescription>
            {filtered ? "Nimic pentru filtrele alese." : "Adaugă prima încasare sau cheltuială."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <div className="min-w-0 rounded-2xl border bg-card px-3 sm:px-5">
      <ul className="divide-y">
        {overview.entries.map((e) => (
          <EntryRow key={e._id} entry={e} onEdit={onEdit} />
        ))}
      </ul>
      {overview.count > overview.entries.length ? (
        <p className="border-t py-3 text-center text-xs text-muted-foreground">
          Se afișează ultimele {overview.entries.length} din {overview.count}. Filtrează după an sau fătare pentru restul.
        </p>
      ) : null}
    </div>
  );
}

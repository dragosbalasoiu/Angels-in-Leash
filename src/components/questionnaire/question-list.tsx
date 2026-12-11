import type { ReactNode } from "react";
import { useMutation } from "convex/react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { errorMessage } from "@/lib/format.ts";

export type QuestionTable = "waitlistQuestions" | "buyerQuestions" | "compatQuestions";

type Row = { _id: string; label: string; active: boolean; section?: string };

/** Ordered question list with move, edit and delete. */
export default function QuestionList<T extends Row>({
  table,
  rows,
  onEdit,
  onAdd,
  meta,
}: {
  table: QuestionTable;
  rows: T[];
  onEdit: (row: T) => void;
  onAdd: () => void;
  meta?: (row: T) => ReactNode;
}) {
  const move = useMutation(api.admin.questions.move);
  const remove = useMutation(api.admin.questions.remove);

  const doMove = async (id: string, direction: "up" | "down") => {
    try {
      await move({ table, id, direction });
    } catch (error) {
      toast.error(errorMessage(error, "Nu s-a putut muta."));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-center sm:justify-end">
        <Button onClick={onAdd}>
          <Plus aria-hidden />
          Întrebare nouă
        </Button>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nicio întrebare încă.</p>
      ) : (
        <ol className="space-y-2">
          {rows.map((r, i) => (
            <li key={r._id} className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center">
              <span className="font-mono text-xs text-primary">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-medium text-pretty">{r.label}</p>
                <div className="flex flex-wrap gap-1">
                  {r.section ? <StatusBadge tone="neutral">{r.section}</StatusBadge> : null}
                  {!r.active ? <StatusBadge tone="alert">Inactivă</StatusBadge> : null}
                  {meta?.(r)}
                </div>
              </div>
              <div className="flex shrink-0 gap-1 self-end sm:self-auto">
                <Button size="icon-sm" variant="ghost" aria-label="Mută mai sus" disabled={i === 0} onClick={() => void doMove(r._id, "up")}>
                  <ArrowUp aria-hidden />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label="Mută mai jos" disabled={i === rows.length - 1} onClick={() => void doMove(r._id, "down")}>
                  <ArrowDown aria-hidden />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label="Editează" onClick={() => onEdit(r)}>
                  <Pencil aria-hidden />
                </Button>
                <ConfirmAction
                  trigger={
                    <Button size="icon-sm" variant="ghost" className="text-destructive" aria-label="Șterge">
                      <Trash2 aria-hidden />
                    </Button>
                  }
                  title="Ștergi întrebarea?"
                  description="Răspunsurile deja primite rămân în rezervări. Ca să o ascunzi doar temporar, dezactiveaz-o."
                  onConfirm={async () => {
                    try {
                      await remove({ table, id: r._id });
                    } catch (error) {
                      toast.error(errorMessage(error, "Ștergerea nu a reușit."));
                    }
                  }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

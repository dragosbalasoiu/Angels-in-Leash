import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Check, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { errorMessage } from "@/lib/format.ts";
import { TABLE_LABEL, fieldLabel } from "../-lib/translations.ts";

export type TranslationItem = FunctionReturnType<typeof api.translations.list>[number];
type FieldRow = TranslationItem["fields"][number];

function FieldEditor({ item, row }: { item: TranslationItem; row: FieldRow }) {
  const edit = useMutation(api.translations.edit);
  const [text, setText] = useState(row.en ?? "");
  const [saving, setSaving] = useState(false);
  const dirty = text.trim() !== (row.en ?? "").trim();

  const save = async () => {
    setSaving(true);
    try {
      await edit({ table: item.table, docId: item.docId, field: row.field, text });
      toast.success("Traducerea a fost salvată.");
    } catch (error) {
      toast.error(errorMessage(error, "Traducerea nu a putut fi salvată."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-3 border-t pt-4 first:border-t-0 first:pt-0 md:grid-cols-2">
      <div className="space-y-1.5">
        <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
          {fieldLabel(row.field)} · RO
        </p>
        <p className="text-sm text-pretty whitespace-pre-line">{row.ro}</p>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">EN</p>
          {row.en === null ? (
            <StatusBadge tone="wait">Se traduce</StatusBadge>
          ) : row.outdated ? (
            <StatusBadge tone="alert">Original schimbat</StatusBadge>
          ) : row.edited ? (
            <StatusBadge tone="info">Corectat de tine</StatusBadge>
          ) : null}
        </div>
        <Textarea
          aria-label={`${fieldLabel(row.field)} în engleză`}
          rows={Math.min(8, Math.max(2, Math.ceil(row.ro.length / 70)))}
          value={text}
          placeholder="Traducerea apare aici în câteva secunde…"
          onChange={(e) => setText(e.target.value)}
        />
        {dirty ? (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setText(row.en ?? "")}>
              Renunță
            </Button>
            <Button size="sm" disabled={saving || !text.trim()} onClick={() => void save()}>
              {saving ? <Spinner /> : <Check aria-hidden />}
              Salvează
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** One translated item (a litter, a question…) with its Romanian and English texts side by side. */
export default function TranslationCard({ item }: { item: TranslationItem }) {
  const retranslate = useMutation(api.translations.retranslate);
  return (
    <article className="space-y-4 rounded-2xl border bg-card p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <p className="font-mono text-[11px] tracking-[0.12em] text-primary uppercase">{TABLE_LABEL[item.table]}</p>
          <h2 className="truncate font-semibold">{item.title}</h2>
        </div>
        <ConfirmAction
          trigger={
            <Button size="sm" variant="ghost">
              <RotateCcw aria-hidden />
              Tradu din nou
            </Button>
          }
          title="Traduci din nou?"
          description="Textele în engleză ale acestui element, inclusiv corecturile tale, se înlocuiesc cu o traducere nouă."
          confirmLabel="Tradu din nou"
          onConfirm={async () => {
            try {
              await retranslate({ table: item.table, docId: item.docId });
            } catch (error) {
              toast.error(errorMessage(error, "Traducerea nu a putut fi pornită."));
            }
          }}
        />
      </header>
      <div className="space-y-4">
        {item.fields.map((row) => (
          // Remount when the stored English changes so the editor shows it.
          <FieldEditor key={`${row.field}|${row.en ?? ""}`} item={item} row={row} />
        ))}
      </div>
    </article>
  );
}

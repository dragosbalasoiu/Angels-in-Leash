import { useState } from "react";
import { useMutation } from "convex/react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import ConfirmAction from "@/components/confirm-action.tsx";
import CollarDot from "@/components/dog/collar-dot.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { errorMessage } from "@/lib/format.ts";
import type { LitterDetail } from "./types.ts";

// Common collar colours, offered as one-click additions.
const PRESETS = [
  { label: "Roșu", hex: "#d93636" },
  { label: "Albastru", hex: "#2f6fe0" },
  { label: "Verde", hex: "#2f9e57" },
  { label: "Galben", hex: "#f2c200" },
  { label: "Mov", hex: "#8a4fd6" },
  { label: "Roz", hex: "#f07aae" },
  { label: "Portocaliu", hex: "#f08a24" },
  { label: "Negru", hex: "#1f1f1f" },
  { label: "Alb", hex: "#f4f4f4" },
  { label: "Maro", hex: "#7a4b2a" },
];

function CollarEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: { label: string; hex: string };
  onSave: (v: { label: string; hex: string }) => Promise<void>;
  onCancel?: () => void;
}) {
  const [label, setLabel] = useState(initial.label);
  const [hex, setHex] = useState(initial.hex);
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave({ label, hex });
      }}
    >
      <input
        type="color"
        aria-label="Culoare"
        value={hex}
        onChange={(e) => setHex(e.target.value)}
        className="size-9 shrink-0 cursor-pointer rounded-md border bg-transparent p-1"
      />
      <Input value={label} aria-label="Denumire" placeholder="Turcoaz" onChange={(e) => setLabel(e.target.value)} />
      <Button type="submit" size="icon" aria-label="Salvează" disabled={!label.trim()}>
        <Check />
      </Button>
      {onCancel ? (
        <Button type="button" variant="ghost" size="icon" aria-label="Renunță" onClick={onCancel}>
          <X />
        </Button>
      ) : null}
    </form>
  );
}

export default function CollarsTab({ litter }: { litter: LitterDetail }) {
  const add = useMutation(api.admin.litters.addCollar);
  const update = useMutation(api.admin.litters.updateCollar);
  const remove = useMutation(api.admin.litters.removeCollar);
  const [editing, setEditing] = useState<Id<"collarColors"> | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    }
  };
  const used = new Set(litter.collars.map((c) => c.label.toLowerCase()));
  const puppyByCollar = new Map(litter.puppies.filter((p) => p.collar).map((p) => [p.collar?._id, p]));

  return (
    <div className="space-y-6">
      <ul className="divide-y rounded-2xl border bg-card">
        {litter.collars.length === 0 ? (
          <li className="p-6 text-center text-sm text-muted-foreground">Nicio culoare de zgardă definită.</li>
        ) : null}
        {litter.collars.map((c) => (
          <li key={c._id} className="px-4 py-3">
            {editing === c._id ? (
              <CollarEditor
                initial={c}
                onCancel={() => setEditing(null)}
                onSave={(v) => run(async () => {
                  await update({ collarId: c._id, ...v });
                  setEditing(null);
                })}
              />
            ) : (
              <div className="flex items-center gap-3">
                <CollarDot hex={c.hex} label={c.label} />
                <span className="flex-1 font-medium">{c.label}</span>
                <span className="hidden font-mono text-xs text-muted-foreground sm:inline">{c.hex}</span>
                <span className="text-xs text-muted-foreground">{puppyByCollar.get(c._id)?.name ?? "neatribuită"}</span>
                <Button variant="ghost" size="icon-sm" aria-label="Editează" onClick={() => setEditing(c._id)}>
                  <Pencil />
                </Button>
                <ConfirmAction
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label="Șterge">
                      <Trash2 />
                    </Button>
                  }
                  title={`Ștergi culoarea ${c.label}?`}
                  description="Puiul care o poartă rămâne fără zgardă."
                  onConfirm={() => run(() => remove({ collarId: c._id }))}
                />
              </div>
            )}
          </li>
        ))}
      </ul>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Adaugă rapid</h3>
        <div className="flex flex-wrap gap-2">
          {PRESETS.filter((p) => !used.has(p.label.toLowerCase())).map((p) => (
            <Button key={p.label} variant="secondary" size="sm" onClick={() => void run(() => add({ litterId: litter._id, ...p }))}>
              <CollarDot hex={p.hex} label={p.label} />
              {p.label}
            </Button>
          ))}
        </div>
        <h3 className="pt-2 text-sm font-semibold">Culoare personalizată</h3>
        <div className="max-w-md">
          <CollarEditor
            key={litter.collars.length}
            initial={{ label: "", hex: "#3a8f8a" }}
            onSave={(v) => run(() => add({ litterId: litter._id, ...v }))}
          />
        </div>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Plus className="size-3" aria-hidden />
          Atribuie culoarea fiecărui pui din fișa lui.
        </p>
      </section>
    </div>
  );
}

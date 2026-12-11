import { useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { positionLabel, sharedNames, type PedigreeConflict } from "@/convex/shared/pedigree.ts";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";
import PedigreeBracket, { type BracketCell } from "./pedigree-bracket.tsx";

export type PedigreeTarget = { dog: Id<"dogs"> } | { subject: string };

/** Editable bracket: click a box to type the official name for that position. */
export default function PedigreeEditor({
  target,
  cells,
  conflicts = [],
}: {
  target: PedigreeTarget;
  cells: BracketCell[];
  conflicts?: PedigreeConflict[];
}) {
  const setEntry = useMutation(api.admin.pedigree.setEntry);
  const [editing, setEditing] = useState<{ pos: string; cell?: BracketCell } | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const open = (pos: string, cell: BracketCell | undefined) => {
    setEditing({ pos, cell });
    setName(cell?.name ?? "");
  };

  const save = async (value: string) => {
    if (!editing) return;
    setBusy(true);
    try {
      await setEntry({ target, pos: editing.pos, name: value });
      setEditing(null);
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {conflicts.length > 0 ? (
        <div className="rounded-xl border border-[oklch(0.75_0.12_80)] bg-[oklch(0.97_0.03_85)] p-3 text-sm dark:bg-[oklch(0.28_0.05_80)]">
          <p className="font-medium">Diferențe față de fișele părinților</p>
          <ul className="mt-1 space-y-0.5 text-muted-foreground">
            {conflicts.map((c) => (
              <li key={c.pos}>
                {positionLabel(c.pos)}: manual „{c.manual}”, în fișa părintelui „{c.derived}”. Se folosește varianta manuală.
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <PedigreeBracket cells={cells} shared={sharedNames(cells)} onEdit={open} />

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? positionLabel(editing.pos) : ""}</DialogTitle>
            <DialogDescription>Scrie numele oficial (de pedigree). Doar numele oficiale contează la calculul COI.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save(name);
            }}
          >
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="ped-name">Nume oficial</FieldLabel>
                <Input id="ped-name" autoFocus value={name} placeholder="Amnar de Predeal" onChange={(e) => setName(e.target.value)} />
                {editing?.cell?.source === "db" ? (
                  <FieldDescription>Vine din fișa părintelui. Un nume scris aici o înlocuiește doar în acest pedigree.</FieldDescription>
                ) : null}
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy || !name.trim()}>
                  {busy ? <Spinner /> : null}
                  Salvează
                </Button>
                {editing?.cell?.source === "manual" ? (
                  <Button type="button" variant="ghost" className="text-destructive" disabled={busy} onClick={() => void save("")}>
                    Șterge numele
                  </Button>
                ) : null}
              </div>
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

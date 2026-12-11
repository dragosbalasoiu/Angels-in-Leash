import { useState } from "react";
import { useMutation } from "convex/react";
import { FileUp } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";
import { parseWeightCsv, type ParsedWeights } from "@/lib/weight-import.ts";
import type { LitterDetail } from "./types.ts";

const BATCH = 500;

export default function CsvImportDialog({
  litter,
  open,
  onOpenChange,
}: {
  litter: LitterDetail;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const importCsv = useMutation(api.admin.weights.importCsv);
  const [parsed, setParsed] = useState<ParsedWeights | null>(null);
  const [busy, setBusy] = useState(false);

  const known = new Set(
    litter.puppies.flatMap((p) => [p.name, p.callName ?? "", p.collar?.label ?? ""].map((s) => s.trim().toLowerCase())),
  );
  const newPuppies = parsed ? [...new Set(parsed.rows.map((r) => r.puppy))].filter((n) => !known.has(n.toLowerCase())) : [];

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Fișierul este prea mare (maximum 2 MB).");
      return;
    }
    setParsed(parseWeightCsv(await file.text()));
  };

  const submit = async () => {
    if (!parsed) return;
    setBusy(true);
    try {
      let saved = 0;
      let created = 0;
      for (let i = 0; i < parsed.rows.length; i += BATCH) {
        const res = await importCsv({ litterId: litter._id, rows: parsed.rows.slice(i, i + BATCH) });
        saved += res.saved;
        created += res.created;
      }
      toast.success(`Am importat ${saved} cântăriri${created ? ` și am creat ${created} pui noi` : ""}.`);
      setParsed(null);
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, "Importul nu a reușit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setParsed(null);
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import greutăți din CSV</DialogTitle>
          <DialogDescription>
            Separator „;”. Prima coloană „data” (zz.ll.aaaa), apoi câte o coloană pentru fiecare pui (nume sau culoarea zgărzii), cu greutatea în grame. Merge și formatul pe rânduri: pui;data;greutate.
          </DialogDescription>
        </DialogHeader>
        <Input type="file" accept=".csv,text/csv" onChange={(e) => void readFile(e.target.files?.[0])} />
        {parsed ? (
          <div className="space-y-3 text-sm">
            {parsed.error ? (
              <p className="rounded-lg bg-destructive/10 p-3 text-destructive">{parsed.error}</p>
            ) : (
              <p className="rounded-lg bg-muted p-3">
                <FileUp className="mr-1 inline size-4" aria-hidden />
                {parsed.rows.length} cântăriri găsite
                {newPuppies.length > 0 ? `, ${newPuppies.length} pui noi (vor fi creați ca masculi): ${newPuppies.join(", ")}` : ""}.
              </p>
            )}
            {parsed.issues.length > 0 ? (
              <div className="max-h-32 overflow-y-auto rounded-lg border p-3 text-xs">
                <p className="mb-1 font-medium">{parsed.issues.length} rânduri ignorate:</p>
                <ul className="space-y-0.5 text-muted-foreground">
                  {parsed.issues.slice(0, 30).map((i, idx) => (
                    <li key={idx}>
                      Înregistrarea {i.record}: {i.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
        <Button disabled={!parsed || !!parsed.error || parsed.rows.length === 0 || busy} onClick={() => void submit()}>
          {busy ? <Spinner /> : null}
          Importă
        </Button>
      </DialogContent>
    </Dialog>
  );
}

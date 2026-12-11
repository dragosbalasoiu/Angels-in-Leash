import { useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { errorMessage, formatDate } from "@/lib/format.ts";

/** Moves every weigh-in from one day to another date. */
export default function MoveDayDialog({ litterId, from, onClose }: { litterId: Id<"litters">; from: string; onClose: () => void }) {
  const moveDay = useMutation(api.admin.weights.moveDay);
  const [to, setTo] = useState(from);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schimbă data cântăririi</DialogTitle>
          <DialogDescription>Toate greutățile din {formatDate(from)} se mută în ziua aleasă.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setBusy(true);
            moveDay({ litterId, from, to })
              .then(onClose)
              .catch((error: unknown) => toast.error(errorMessage(error, "Mutarea nu a reușit.")))
              .finally(() => setBusy(false));
          }}
        >
          <Field>
            <FieldLabel htmlFor="move-to">Data nouă</FieldLabel>
            <Input id="move-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full" disabled={busy || to === from || !to}>
            Mută cântăririle
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

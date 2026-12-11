import { useState } from "react";
import { useMutation } from "convex/react";
import { Ban, Cpu, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { ContractRow } from "@/convex/admin/contracts.ts";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { errorMessage, formatLei } from "@/lib/format.ts";
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_TONE, SEX_LABEL } from "@/lib/labels.ts";
import IntegrityBadge from "./integrity-badge.tsx";
import { CopyLinkButton } from "./send-contract-dialog.tsx";

function formatInstant(iso: string) {
  return new Date(iso).toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric" });
}

function Microchip({ contract }: { contract: ContractRow }) {
  const save = useMutation(api.admin.contracts.setMicrochip);
  const [value, setValue] = useState(contract.microchip ?? "");
  const dirty = value.trim() !== (contract.microchip ?? "");
  const submit = async () => {
    try {
      await save({ id: contract._id, microchip: value });
      toast.success("Microcipul a fost salvat.");
    } catch (error) {
      toast.error(errorMessage(error, "Nu s-a putut salva."));
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Cpu className="size-4 text-primary" aria-hidden />
      <label htmlFor={`chip-${contract._id}`} className="text-sm text-muted-foreground">
        Microcip la predare
      </label>
      <Input
        id={`chip-${contract._id}`}
        className="h-8 w-48 font-mono text-sm"
        placeholder="642090000000000"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {dirty ? (
        <Button size="sm" onClick={() => void submit()}>
          Salvează
        </Button>
      ) : null}
    </div>
  );
}

export default function ContractCard({ contract }: { contract: ContractRow }) {
  const cancel = useMutation(api.admin.contracts.cancel);
  const signed = contract.status === "semnat";
  return (
    <article className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{contract.buyerName ?? contract.recipientName}</h3>
            <StatusBadge tone={CONTRACT_STATUS_TONE[contract.status]}>{CONTRACT_STATUS_LABEL[contract.status]}</StatusBadge>
            <IntegrityBadge integrity={contract.integrity} />
          </div>
          <p className="text-sm text-muted-foreground">
            {contract.litterName ?? "Fără fătare"}
            {contract.puppySex ? ` · ${SEX_LABEL[contract.puppySex]}` : ""}
            {contract.recipientEmail ? ` · ${contract.recipientEmail}` : ""}
          </p>
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          {signed && contract.signedAt ? `semnat ${formatInstant(contract.signedAt)}` : `trimis ${formatInstant(contract.sentAt)}`}
        </p>
      </header>

      <dl className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-sm">
        <div className="flex gap-1.5">
          <dt className="text-muted-foreground">Preț</dt>
          <dd>{contract.price !== null ? formatLei(contract.price) : "–"}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-muted-foreground">Avans</dt>
          <dd>{contract.deposit !== null ? formatLei(contract.deposit) : "–"}</dd>
        </div>
        {contract.price !== null && contract.deposit !== null ? (
          <div className="flex gap-1.5">
            <dt className="text-muted-foreground">Rest</dt>
            <dd>{formatLei(contract.price - contract.deposit)}</dd>
          </div>
        ) : null}
      </dl>

      {signed ? <Microchip contract={contract} /> : null}

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          render={<a href={`/contract/${contract.token}`} target="_blank" rel="noreferrer" />}
          nativeButton={false}
        >
          <ExternalLink aria-hidden />
          Deschide
        </Button>
        {contract.status === "trimis" ? (
          <>
            <CopyLinkButton token={contract.token} />
            <ConfirmAction
              trigger={
                <Button size="sm" variant="ghost" className="text-destructive">
                  <Ban aria-hidden />
                  Anulează
                </Button>
              }
              title="Anulezi contractul?"
              description="Linkul nu mai poate fi folosit. Poți trimite apoi un contract nou pentru aceeași rezervare."
              confirmLabel="Anulează contractul"
              onConfirm={async () => {
                try {
                  await cancel({ id: contract._id });
                  toast.success("Contractul a fost anulat.");
                } catch (error) {
                  toast.error(errorMessage(error, "Nu s-a putut anula."));
                }
              }}
            />
          </>
        ) : null}
      </div>
    </article>
  );
}

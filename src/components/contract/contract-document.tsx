import type { ContractView } from "@/convex/lib/contracts.ts";
import { formatDate } from "@/lib/format.ts";
import ContractBody from "./contract-body.tsx";
import IntegrityBadge from "./integrity-badge.tsx";

function formatInstant(iso: string) {
  return new Date(iso).toLocaleString("ro-RO", { dateStyle: "long", timeStyle: "short" });
}

function SignatureBox({ title, name, image }: { title: string; name: string | null; image: string | null }) {
  return (
    <div className="space-y-2">
      <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">{title}</p>
      <div className="flex h-28 items-end justify-center rounded-xl border bg-[oklch(0.985_0.008_85)] p-2">
        {image ? (
          <img src={image} alt={`Semnătura: ${name ?? title}`} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="pb-6 text-xs text-[oklch(0.5_0.01_85)]">Nesemnat</span>
        )}
      </div>
      <p className="text-sm font-medium">{name ?? "–"}</p>
    </div>
  );
}

/** The contract as a paper document: title, text, signatures and the seal. */
export default function ContractDocument({ contract, body }: { contract: ContractView; body?: string }) {
  const signed = contract.status === "semnat";
  return (
    <article className="rounded-2xl border bg-card p-5 shadow-sm sm:p-10 print:border-0 print:p-0 print:shadow-none">
      <header className="space-y-1 border-b pb-5 text-center">
        <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">{contract.kennelName}</p>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Contract de rezervare a unui pui</h1>
        {contract.birthDate ? (
          <p className="text-sm text-muted-foreground">Fătarea din {formatDate(contract.birthDate)}</p>
        ) : null}
      </header>

      <ContractBody body={body ?? contract.body} className="pt-5" />

      {contract.microchip ? (
        <p className="mt-4 rounded-lg bg-muted/60 p-3 text-sm">
          Microcip adăugat la predare: <span className="font-mono">{contract.microchip}</span>
        </p>
      ) : null}

      <div className="mt-8 grid gap-6 border-t pt-6 sm:grid-cols-2">
        <SignatureBox title="Crescător" name={contract.kennelName} image={contract.breederSignature} />
        <SignatureBox title="Proprietar" name={contract.buyerName} image={contract.buyerSignature} />
      </div>

      {signed ? (
        <footer className="mt-6 space-y-2 rounded-xl bg-muted/50 p-4 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <IntegrityBadge integrity={contract.integrity} />
            {contract.signedAt ? <span>Semnat pe {formatInstant(contract.signedAt)}</span> : null}
          </div>
          {contract.buyerAddress ? <p>Adresa: {contract.buyerAddress}</p> : null}
          {contract.buyerCnpMasked ? <p>CNP: <span className="font-mono">{contract.buyerCnpMasked}</span></p> : null}
          {contract.contentHash ? (
            <p className="break-all">
              Amprentă SHA-256: <span className="font-mono">{contract.contentHash}</span>
            </p>
          ) : null}
        </footer>
      ) : null}
    </article>
  );
}

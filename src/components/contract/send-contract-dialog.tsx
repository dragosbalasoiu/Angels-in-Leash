import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Check, Copy, Send } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage, formatLei } from "@/lib/format.ts";
import { SEX_LABEL } from "@/lib/labels.ts";
import { contractLink } from "@/lib/contract-link.ts";

/** Copies a signing link and briefly shows a check. */
export function CopyLinkButton({ token, size = "sm" }: { token: string; size?: "sm" | "default" }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contractLink(token));
      setCopied(true);
      toast.success("Linkul a fost copiat.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Nu am putut copia. Copiază manual din bara de adrese.");
    }
  };
  return (
    <Button size={size} variant="secondary" onClick={() => void copy()}>
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      Copiază linkul
    </Button>
  );
}

function leiToBani(value: string): number | null {
  const n = Number(value.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

function SendForm({
  onSent,
  initialWaitlistId,
}: {
  onSent: (token: string) => void;
  initialWaitlistId?: string;
}) {
  const candidates = useQuery(api.admin.contracts.candidates);
  const send = useMutation(api.admin.contracts.send);
  const [waitlistId, setWaitlistId] = useState(initialWaitlistId ?? "");
  const [price, setPrice] = useState("");
  const [deposit, setDeposit] = useState("");
  const [emailBuyer, setEmailBuyer] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!candidates || !initialWaitlistId) return;
    const c = candidates.find((x) => x._id === initialWaitlistId);
    if (c) {
      setWaitlistId(c._id);
      if (c.price && !price) {
        setPrice(String(c.price / 100));
        if (!deposit) setDeposit(String(Math.round(c.price / 300)));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidates, initialWaitlistId]);

  if (candidates === undefined) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (candidates.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        Nicio rezervare activă fără contract.
      </p>
    );
  }

  const selected = candidates.find((c) => c._id === waitlistId);
  const priceBani = leiToBani(price);
  const depositBani = leiToBani(deposit);
  const ready = selected?.hasLitter && priceBani !== null && priceBani > 0 && depositBani !== null && depositBani <= priceBani;

  const choose = (id: string) => {
    setWaitlistId(id);
    const c = candidates.find((x) => x._id === id);
    if (c?.price) {
      setPrice(String(c.price / 100));
      if (!deposit) setDeposit(String(Math.round(c.price / 300)));
    }
  };

  const submit = async () => {
    if (!selected || priceBani === null || depositBani === null) return;
    setBusy(true);
    try {
      const { token } = await send({
        waitlist: selected._id,
        price: priceBani,
        deposit: depositBani,
        emailBuyer: emailBuyer && selected.email !== null,
        appOrigin: window.location.origin,
      });
      toast.success("Contractul a fost creat.");
      onSent(token);
    } catch (error) {
      toast.error(errorMessage(error, "Contractul nu a putut fi trimis."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FieldGroup className="gap-4">
      <Field>
        <FieldLabel htmlFor="c-wl">Rezervarea</FieldLabel>
        <NativeSelect id="c-wl" className="w-full" value={waitlistId} onChange={(e) => choose(e.target.value)}>
          <NativeSelectOption value="">Alege cumpărătorul</NativeSelectOption>
          {candidates.map((c) => (
            <NativeSelectOption key={c._id} value={c._id}>
              {c.name} · {c.litterName ?? "fără fătare"}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {selected ? (
          <FieldDescription>
            {selected.email ?? "Fără email"} · sex pui: {selected.puppySex ? SEX_LABEL[selected.puppySex] : "îl alege cumpărătorul"}
            {!selected.hasLitter ? " · alege mai întâi fătarea în Rezervări" : ""}
          </FieldDescription>
        ) : null}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="c-price">Preț total (lei)</FieldLabel>
          <Input id="c-price" inputMode="decimal" className="font-mono" placeholder="3000" value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="c-dep">Avans (lei)</FieldLabel>
          <Input id="c-dep" inputMode="decimal" className="font-mono" placeholder="1000" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
        </Field>
      </div>
      {priceBani !== null && depositBani !== null && priceBani > 0 ? (
        <p className="font-mono text-xs text-muted-foreground">
          {depositBani > priceBani ? "Avansul depășește prețul." : `Rest de plată: ${formatLei(priceBani - depositBani)}`}
        </p>
      ) : null}
      <Field orientation="horizontal">
        <Checkbox
          id="c-email"
          checked={emailBuyer && selected?.email !== null}
          disabled={selected?.email === null}
          onCheckedChange={(c) => setEmailBuyer(c === true)}
        />
        <FieldLabel htmlFor="c-email" className="font-normal">
          Trimite linkul pe email cumpărătorului
        </FieldLabel>
      </Field>
      <Button disabled={!ready || busy} onClick={() => void submit()}>
        {busy ? <Spinner /> : <Send aria-hidden />}
        Creează contractul
      </Button>
    </FieldGroup>
  );
}

/** Creates a contract from a reservation and hands back its secret link. */
export default function SendContractDialog({
  open,
  onOpenChange,
  initialWaitlistId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialWaitlistId?: string;
}) {
  const [sentToken, setSentToken] = useState<string | null>(null);
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) setSentToken(null);
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{sentToken ? "Contractul este gata" : "Trimite un contract"}</DialogTitle>
          <DialogDescription>
            {sentToken
              ? "Trimite linkul cumpărătorului. Oricine are linkul poate semna, așa că trimite-l doar lui."
              : "Datele fătării, prețul și semnătura ta se completează automat din șablon."}
          </DialogDescription>
        </DialogHeader>
        {sentToken ? (
          <div className="space-y-3">
            <Input readOnly value={contractLink(sentToken)} className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
            <div className="flex gap-2">
              <CopyLinkButton token={sentToken} size="default" />
              <Button variant="ghost" onClick={() => close(false)}>
                Gata
              </Button>
            </div>
          </div>
        ) : open ? (
          <SendForm onSent={setSentToken} initialWaitlistId={initialWaitlistId} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

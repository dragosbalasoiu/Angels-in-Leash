import { useState } from "react";
import { useMutation } from "convex/react";
import { PenLine } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { ContractView } from "@/convex/lib/contracts.ts";
import { SEX_WORD, fillTemplate, isValidCnp } from "@/convex/shared/contract.ts";
import type { Sex } from "@/convex/shared/validators.ts";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";
import { SEX_LABEL } from "@/lib/labels.ts";
import ContractDocument from "./contract-document.tsx";
import SignaturePad from "./signature-pad.tsx";

/** Buyer fills their details, sees them in the text live, draws a signature and signs. */
export default function SignContract({ contract }: { contract: ContractView }) {
  const sign = useMutation(api.contracts.sign);
  const [name, setName] = useState(contract.recipientName ?? "");
  const [address, setAddress] = useState("");
  const [cnp, setCnp] = useState("");
  const [sex, setSex] = useState<Sex | "">(contract.puppySex ?? "");
  const [signature, setSignature] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const errors = {
    name: name.trim().length < 3 ? "Scrie numele complet, ca în buletin." : null,
    address: address.trim().length < 5 ? "Scrie adresa de domiciliu." : null,
    cnp: !isValidCnp(cnp.trim()) ? "CNP-ul are 13 cifre și trebuie să fie valid." : null,
    sex: sex === "" ? "Alege sexul puiului." : null,
    signature: signature === null ? "Desenează semnătura." : null,
    consent: !consent ? "Bifează confirmarea." : null,
  };
  const valid = Object.values(errors).every((e) => e === null);
  const show = (key: keyof typeof errors) => (submitted ? errors[key] : null);

  const preview = fillTemplate(contract.body, {
    nume: name.trim() || undefined,
    adresa: address.trim() || undefined,
    cnp: cnp.trim() || undefined,
    sex: sex ? SEX_WORD[sex] : undefined,
  });

  const submit = async () => {
    setSubmitted(true);
    if (!valid || !signature || !sex) return;
    setBusy(true);
    try {
      await sign({
        token: contract.token,
        buyerName: name,
        buyerAddress: address,
        buyerCnp: cnp.trim(),
        puppySex: sex,
        signature,
        consent,
      });
      toast.success("Contractul a fost semnat. Mulțumim!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      toast.error(errorMessage(error, "Semnarea nu a reușit. Încearcă din nou."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-6 rounded-2xl border bg-card p-5 sm:p-8" aria-labelledby="sign-title">
        <div className="space-y-1">
          <h2 id="sign-title" className="flex items-center gap-2 text-xl font-semibold">
            <PenLine className="size-5 text-primary" aria-hidden />
            Datele tale și semnătura
          </h2>
          <p className="text-sm text-muted-foreground">Ce completezi apare imediat în textul contractului de mai jos.</p>
        </div>

        <FieldGroup className="gap-5">
          <Field data-invalid={show("name") !== null}>
            <FieldLabel htmlFor="s-name">Nume complet</FieldLabel>
            <Input id="s-name" autoComplete="name" placeholder="Ion Popescu" value={name} onChange={(e) => setName(e.target.value)} />
            <FieldError>{show("name")}</FieldError>
          </Field>
          <Field data-invalid={show("address") !== null}>
            <FieldLabel htmlFor="s-address">Domiciliul</FieldLabel>
            <Input
              id="s-address"
              autoComplete="street-address"
              placeholder="Str. Florilor nr. 4, Constanța, jud. Constanța"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <FieldError>{show("address")}</FieldError>
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={show("cnp") !== null}>
              <FieldLabel htmlFor="s-cnp">CNP</FieldLabel>
              <Input
                id="s-cnp"
                inputMode="numeric"
                maxLength={13}
                className="font-mono"
                placeholder="1900101123456"
                value={cnp}
                onChange={(e) => setCnp(e.target.value.replace(/\D/g, ""))}
              />
              <FieldDescription>Apare doar în contract, nu este afișat altor persoane.</FieldDescription>
              <FieldError>{show("cnp")}</FieldError>
            </Field>
            <Field data-invalid={show("sex") !== null}>
              <FieldLabel htmlFor="s-sex">Sexul puiului</FieldLabel>
              <NativeSelect
                id="s-sex"
                className="w-full"
                disabled={contract.puppySex !== null}
                value={sex}
                onChange={(e) => {
                  const v = e.target.value;
                  setSex(v === "mascul" || v === "femela" ? v : "");
                }}
              >
                <NativeSelectOption value="">Alege</NativeSelectOption>
                <NativeSelectOption value="mascul">{SEX_LABEL.mascul}</NativeSelectOption>
                <NativeSelectOption value="femela">{SEX_LABEL.femela}</NativeSelectOption>
              </NativeSelect>
              {contract.puppySex ? <FieldDescription>Stabilit de crescător.</FieldDescription> : null}
              <FieldError>{show("sex")}</FieldError>
            </Field>
          </div>

          <Field data-invalid={show("signature") !== null}>
            <FieldLabel>Semnătura</FieldLabel>
            <SignaturePad onChange={setSignature} />
            <FieldError>{show("signature")}</FieldError>
          </Field>

          <Field orientation="horizontal" data-invalid={show("consent") !== null}>
            <Checkbox id="s-consent" checked={consent} onCheckedChange={(c) => setConsent(c === true)} />
            <FieldLabel htmlFor="s-consent" className="font-normal">
              Am citit contractul și sunt de acord cu el. Înțeleg că după semnare nu mai poate fi modificat.
            </FieldLabel>
          </Field>
        </FieldGroup>

        <Button size="lg" className="w-full sm:w-auto" disabled={busy} onClick={() => void submit()}>
          {busy ? <Spinner /> : <PenLine aria-hidden />}
          Semnează contractul
        </Button>
        {submitted && !valid ? (
          <p role="alert" className="text-sm text-destructive">Completează câmpurile marcate.</p>
        ) : null}
      </section>

      <ContractDocument contract={contract} body={preview} />
    </div>
  );
}

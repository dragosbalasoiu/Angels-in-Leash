import { useState } from "react";
import { useMutation } from "convex/react";
import { Eye, PenLine, Save } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { TEMPLATE_VARS } from "@/convex/shared/contract.ts";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { errorMessage } from "@/lib/format.ts";
import ContractBody from "./contract-body.tsx";
import SignaturePad from "./signature-pad.tsx";

function BreederSignature({ current }: { current: string | null }) {
  const save = useMutation(api.admin.contracts.saveBreederSignature);
  const [editing, setEditing] = useState(current === null);
  const [drawn, setDrawn] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!drawn) return;
    setBusy(true);
    try {
      await save({ signature: drawn });
      toast.success("Semnătura a fost salvată.");
      setEditing(false);
    } catch (error) {
      toast.error(errorMessage(error, "Semnătura nu a putut fi salvată."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border bg-card p-5">
      <div>
        <h2 className="font-semibold">Semnătura ta</h2>
        <p className="text-sm text-muted-foreground">Se pune automat pe fiecare contract trimis de acum înainte.</p>
      </div>
      {editing ? (
        <>
          <SignaturePad onChange={setDrawn} label="Semnează aici" />
          <div className="flex gap-2">
            <Button size="sm" disabled={!drawn || busy} onClick={() => void submit()}>
              {busy ? <Spinner /> : <Save aria-hidden />}
              Salvează semnătura
            </Button>
            {current ? (
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Renunță
              </Button>
            ) : null}
          </div>
        </>
      ) : current ? (
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex h-28 w-full max-w-sm items-center justify-center rounded-xl border bg-[oklch(0.985_0.008_85)] p-2">
            <img src={current} alt="Semnătura crescătorului" className="max-h-full max-w-full object-contain" />
          </div>
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            <PenLine aria-hidden />
            Semnează din nou
          </Button>
        </div>
      ) : null}
    </section>
  );
}

/** Contract template with variables, live preview, and the breeder's saved signature. */
export default function TemplateEditor({ templateBody, breederSignature }: { templateBody: string; breederSignature: string | null }) {
  const save = useMutation(api.admin.contracts.saveTemplate);
  const [body, setBody] = useState(templateBody);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = body !== templateBody;

  const submit = async () => {
    setBusy(true);
    try {
      await save({ templateBody: body });
      toast.success("Șablonul a fost salvat. Contractele deja trimise rămân neschimbate.");
    } catch (error) {
      toast.error(errorMessage(error, "Șablonul nu a putut fi salvat."));
    } finally {
      setBusy(false);
    }
  };

  const insert = (key: string) => setBody((b) => `${b}{{${key}}}`);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_17rem]">
      <div className="space-y-6">
        <section className="space-y-3 rounded-2xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Textul contractului</h2>
            <Button size="sm" variant="ghost" onClick={() => setPreview((p) => !p)}>
              <Eye aria-hidden />
              {preview ? "Editează" : "Previzualizează"}
            </Button>
          </div>
          {preview ? (
            <ContractBody body={body} className="max-h-[70vh] overflow-y-auto rounded-xl border p-4" />
          ) : (
            <Textarea
              aria-label="Textul contractului"
              rows={24}
              className="font-mono text-sm leading-relaxed"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          )}
          <p className="text-xs text-muted-foreground">
            Rândurile care încep cu „# ” devin titluri, cele cu „- ” devin liste.
          </p>
          <Button disabled={!dirty || busy} onClick={() => void submit()}>
            {busy ? <Spinner /> : <Save aria-hidden />}
            Salvează șablonul
          </Button>
        </section>
        <BreederSignature current={breederSignature} />
      </div>

      <aside className="h-fit space-y-3 rounded-2xl border bg-card p-5 lg:sticky lg:top-6">
        <h2 className="font-semibold">Variabile</h2>
        <p className="text-xs text-muted-foreground">Apasă ca să adaugi la final. Se înlocuiesc automat.</p>
        <ul className="space-y-2">
          {TEMPLATE_VARS.map((v) => (
            <li key={v.key}>
              <button
                type="button"
                onClick={() => insert(v.key)}
                className="w-full cursor-pointer rounded-lg border p-2 text-left transition-colors hover:bg-muted"
              >
                <span className="font-mono text-xs text-primary">{`{{${v.key}}}`}</span>
                <span className="block text-xs text-muted-foreground">{v.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

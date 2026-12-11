import { useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { SAMPLE_DATA, renderTemplate } from "@/convex/shared/notifications.ts";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { errorMessage } from "@/lib/format.ts";

type Draft = { name: string; subject: string; body: string; subjectEn: string; bodyEn: string };

const EMPTY: Draft = { name: "", subject: "", body: "", subjectEn: "", bodyEn: "" };

function toDraft(t: Doc<"notificationTemplates"> | null): Draft {
  if (!t) return EMPTY;
  return { name: t.name, subject: t.subject, body: t.body, subjectEn: t.subjectEn ?? "", bodyEn: t.bodyEn ?? "" };
}

function Preview({ subject, body }: { subject: string; body: string }) {
  return (
    <div className="space-y-2 rounded-xl border bg-muted/40 p-4 text-sm">
      <p className="font-mono text-xs text-muted-foreground">Previzualizare cu date de exemplu</p>
      <p className="font-semibold">{renderTemplate(subject, SAMPLE_DATA) || "—"}</p>
      <p className="whitespace-pre-wrap text-pretty">{renderTemplate(body, SAMPLE_DATA) || "—"}</p>
    </div>
  );
}

export default function TemplateDialog({
  open,
  onOpenChange,
  template,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: Doc<"notificationTemplates"> | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {/* Keyed so each opening starts from the template being edited. */}
        <TemplateForm key={template?._id ?? "new"} template={template} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function TemplateForm({ template, onDone }: { template: Doc<"notificationTemplates"> | null; onDone: () => void }) {
  const save = useMutation(api.admin.notifications.saveTemplate);
  const [draft, setDraft] = useState<Draft>(toDraft(template));
  const [busy, setBusy] = useState(false);
  const set = (key: keyof Draft) => (value: string) => setDraft((d) => ({ ...d, [key]: value }));

  const submit = async () => {
    setBusy(true);
    try {
      const id: Id<"notificationTemplates"> | undefined = template?._id;
      await save({ id, ...draft });
      toast.success("Șablonul a fost salvat.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Șablonul nu a putut fi salvat."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{template ? "Editează șablonul" : "Șablon nou"}</DialogTitle>
        <DialogDescription>Folosește câmpuri automate între acolade, de exemplu {"{nume_câine}"} sau {"{data}"}.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="tpl-name">Nume șablon</FieldLabel>
          <Input id="tpl-name" value={draft.name} onChange={(e) => set("name")(e.target.value)} placeholder="Reamintire vaccin" />
        </Field>
        <Field>
          <FieldLabel htmlFor="tpl-subject">Subiect</FieldLabel>
          <Input id="tpl-subject" value={draft.subject} onChange={(e) => set("subject")(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="tpl-body">Text (română)</FieldLabel>
          <Textarea id="tpl-body" rows={6} value={draft.body} onChange={(e) => set("body")(e.target.value)} />
        </Field>
        <Preview subject={draft.subject} body={draft.body} />
        <Field>
          <FieldLabel htmlFor="tpl-subject-en">Subiect în engleză (opțional)</FieldLabel>
          <Input id="tpl-subject-en" value={draft.subjectEn} onChange={(e) => set("subjectEn")(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="tpl-body-en">Text în engleză (opțional)</FieldLabel>
          <Textarea id="tpl-body-en" rows={5} value={draft.bodyEn} onChange={(e) => set("bodyEn")(e.target.value)} />
          <FieldDescription>Se folosește pentru proprietarii care văd site-ul în engleză.</FieldDescription>
        </Field>
        {draft.bodyEn.trim() ? <Preview subject={draft.subjectEn} body={draft.bodyEn} /> : null}
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onDone}>
          Anulează
        </Button>
        <Button disabled={busy} onClick={() => void submit()}>
          {busy ? <Spinner /> : null}
          Salvează
        </Button>
      </DialogFooter>
    </>
  );
}

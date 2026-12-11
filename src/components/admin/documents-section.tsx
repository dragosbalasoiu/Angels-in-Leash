import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { FileText, Download, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import type { DocumentKind } from "@/convex/shared/validators.ts";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Field, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";
import { DOCUMENT_KIND_LABEL, DOCUMENT_KINDS } from "@/lib/labels.ts";

const MAX_BYTES = 15 * 1024 * 1024;

export default function DocumentsSection({ dogId }: { dogId: Id<"dogs"> }) {
  const docs = useQuery(api.admin.records.listDocuments, { dogId });
  const add = useMutation(api.admin.records.addDocument);
  const remove = useMutation(api.admin.records.removeDocument);
  const upload = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<DocumentKind>("pedigree");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!file || !title.trim()) return;
    if (file.size > MAX_BYTES) {
      toast.error("Fișierul depășește 15 MB.");
      return;
    }
    setBusy(true);
    try {
      const storageId = await upload(file);
      await add({ dogId, title, kind, file: storageId, fileName: file.name });
      setTitle("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      toast.success("Documentul a fost adăugat.");
    } catch (error) {
      toast.error(errorMessage(error, "Încărcarea nu a reușit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <form
        className="grid gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field>
          <FieldLabel htmlFor="doc-title">Titlu</FieldLabel>
          <Input id="doc-title" value={title} placeholder="Pedigree oficial" onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="doc-kind">Tip</FieldLabel>
          <NativeSelect id="doc-kind" className="w-full" value={kind} onChange={(e) => {
            const next = DOCUMENT_KINDS.find((k) => k === e.target.value);
            if (next) setKind(next);
          }}>
            {DOCUMENT_KINDS.map((k) => (
              <NativeSelectOption key={k} value={k}>
                {DOCUMENT_KIND_LABEL[k]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="doc-file">Fișier (maximum 15 MB)</FieldLabel>
          <Input id="doc-file" ref={fileRef} type="file" accept=".pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
        <Button type="submit" disabled={!file || !title.trim() || busy} className="sm:w-fit">
          {busy ? <Spinner /> : <Upload aria-hidden />}
          Încarcă documentul
        </Button>
      </form>

      {docs === undefined ? (
        <Skeleton className="h-24 w-full" />
      ) : docs.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileText />
            </EmptyMedia>
            <EmptyTitle>Niciun document</EmptyTitle>
            <EmptyDescription>Pedigree, carnet de sănătate, certificate. Proprietarul le va vedea în portal.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {docs.map((d) => (
            <li key={d._id} className="flex items-center gap-3 px-4 py-3">
              <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{d.title}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <StatusBadge tone="neutral">{DOCUMENT_KIND_LABEL[d.kind]}</StatusBadge>
                  {d.fileName ? <span className="truncate">{d.fileName}</span> : null}
                </div>
              </div>
              {d.url ? (
                <Button variant="ghost" size="icon-sm" aria-label="Descarcă" render={<a href={d.url} target="_blank" rel="noreferrer" />} nativeButton={false}>
                  <Download />
                </Button>
              ) : null}
              <ConfirmAction
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label="Șterge">
                    <Trash2 />
                  </Button>
                }
                title="Ștergi documentul?"
                description={`„${d.title}” va fi șters definitiv.`}
                onConfirm={() => remove({ documentId: d._id })}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

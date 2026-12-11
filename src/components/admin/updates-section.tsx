import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { BookOpen, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Field, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";

/** Journal posts the owner reads in the portal. */
export default function UpdatesSection({ dogId }: { dogId: Id<"dogs"> }) {
  const updates = useQuery(api.admin.records.listUpdates, { dogId });
  const add = useMutation(api.admin.records.addUpdate);
  const remove = useMutation(api.admin.records.removeUpdate);
  const upload = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!title.trim()) return;
    setBusy(true);
    try {
      const photos = await Promise.all(files.slice(0, 8).map(upload));
      await add({ dogId, title, body: body.trim() || undefined, photos });
      setTitle("");
      setBody("");
      setFiles([]);
      if (fileRef.current) fileRef.current.value = "";
    } catch (error) {
      toast.error(errorMessage(error, "Postarea nu a reușit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <form
        className="space-y-4 rounded-2xl border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field>
          <FieldLabel htmlFor="u-title">Titlu</FieldLabel>
          <Input id="u-title" value={title} placeholder="Prima zi în curte" onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="u-body">Text</FieldLabel>
          <Textarea id="u-body" rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="u-photos">Poze (maximum 8)</FieldLabel>
          <Input id="u-photos" ref={fileRef} type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
        </Field>
        <Button type="submit" disabled={!title.trim() || busy}>
          {busy ? <Spinner /> : <ImagePlus aria-hidden />}
          Publică în jurnal
        </Button>
      </form>

      {updates === undefined ? (
        <Skeleton className="h-32 w-full" />
      ) : updates.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpen />
            </EmptyMedia>
            <EmptyTitle>Jurnalul e gol</EmptyTitle>
            <EmptyDescription>Postările apar în portalul proprietarului.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {updates.map((u) => (
            <li key={u._id} className="space-y-3 rounded-2xl border bg-card p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{u.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(u.postedAt).toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                </div>
                <ConfirmAction
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label="Șterge">
                      <Trash2 />
                    </Button>
                  }
                  title="Ștergi postarea?"
                  description="Postarea și pozele ei vor fi șterse definitiv."
                  onConfirm={() => remove({ updateId: u._id })}
                />
              </div>
              {u.body ? <p className="text-sm whitespace-pre-line">{u.body}</p> : null}
              {u.photos.length > 0 ? (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {u.photos.map((url) => (
                    <img key={url} src={url} alt="" className="aspect-square w-full rounded-lg object-cover" loading="lazy" />
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ArrowUpRight, Eye, EyeOff, ImagePlus, Newspaper, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import AdminHeader from "@/components/admin/admin-header.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

export const Route = createFileRoute("/admin/aparitii-media")({
  head: () => ({ meta: [{ title: "Apariții media" }] }),
  component: Page,
});

type MediaItem = FunctionReturnType<typeof api.admin.media.list>[number];

function MediaForm({
  initial,
  onDone,
}: {
  initial: MediaItem | null;
  onDone: () => void;
}) {
  const create = useMutation(api.admin.media.create);
  const update = useMutation(api.admin.media.update);
  const upload = useUpload();
  const fileInput = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [image, setImage] = useState<Id<"_storage"> | undefined>(initial?.image ?? undefined);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initial?.imageUrl ?? null);
  const [isHighlight, setIsHighlight] = useState(initial?.isHighlight ?? true);
  const [isPublic, setIsPublic] = useState(initial?.isPublic ?? true);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    setUploading(true);
    try {
      const id = await upload(file);
      setImage(id);
      setPreviewUrl(URL.createObjectURL(file));
    } catch (error) {
      toast.error(errorMessage(error, "Imaginea nu a putut fi încărcată."));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const valid = title.trim().length > 0 && url.trim().length > 0 && !uploading;

  const submit = async () => {
    setBusy(true);
    try {
      const payload = {
        title,
        description: description.trim() || undefined,
        url,
        image,
        isHighlight,
        isPublic,
      };
      if (initial) await update({ id: initial._id, ...payload });
      else await create(payload);
      toast.success(initial ? "Apariția media a fost actualizată." : "Apariția media a fost adăugată.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) void submit();
      }}
    >
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel>Imagine</FieldLabel>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
          {previewUrl ? (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border bg-muted">
              <img src={previewUrl} alt="" className="h-full w-full object-cover" />
              <div className="absolute top-2 right-2 flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={uploading}
                  onClick={() => fileInput.current?.click()}
                >
                  {uploading ? <Spinner /> : <ImagePlus aria-hidden />}
                  Schimbă
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="secondary"
                  aria-label="Elimină imaginea"
                  onClick={() => {
                    setImage(undefined);
                    setPreviewUrl(null);
                  }}
                >
                  <X aria-hidden />
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => fileInput.current?.click()}
              className="w-full justify-center py-6"
            >
              {uploading ? <Spinner /> : <ImagePlus aria-hidden />}
              Încarcă imagine (opțional)
            </Button>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="m-title">Titlu *</FieldLabel>
          <Input
            id="m-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Reportaj TV despre canisa noastră"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="m-desc">Scurtă descriere</FieldLabel>
          <Textarea
            id="m-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Despre istoria rasei și viața puiilor în familie..."
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="m-url">Link către material *</FieldLabel>
          <Input
            id="m-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            required
          />
        </Field>
        <div className="flex flex-col gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={isHighlight} onCheckedChange={(v) => setIsHighlight(v === true)} />
            Highlight pe pagina principală
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={isPublic} onCheckedChange={(v) => setIsPublic(v === true)} />
            Public pe site
          </label>
        </div>
        <Button type="submit" disabled={!valid || busy}>
          {busy ? <Spinner /> : null}
          {initial ? "Salvează" : "Adaugă"}
        </Button>
      </FieldGroup>
    </form>
  );
}

function MediaRow({ item, onEdit }: { item: MediaItem; onEdit: () => void }) {
  const setPublic = useMutation(api.admin.media.setPublic);
  const setHighlight = useMutation(api.admin.media.setHighlight);
  const remove = useMutation(api.admin.media.remove);

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border bg-card">
      <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <Newspaper className="size-8 opacity-40" aria-hidden />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge tone={item.isPublic ? "ok" : "neutral"}>{item.isPublic ? "Public" : "Ascuns"}</StatusBadge>
          {item.isHighlight ? <StatusBadge tone="info">Highlight</StatusBadge> : null}
        </div>
        <h3 className="font-semibold leading-snug">{item.title}</h3>
        {item.description ? <p className="line-clamp-3 text-sm text-muted-foreground">{item.description}</p> : null}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 truncate text-xs text-primary hover:underline"
        >
          <span className="truncate">{item.url}</span>
          <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
        </a>
        <div className="mt-auto flex flex-wrap items-center justify-end gap-1 border-t border-dashed pt-3">
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={item.isHighlight ? "Scoate din highlights" : "Marchează highlight"}
            title={item.isHighlight ? "Scoate din highlights" : "Marchează highlight"}
            onClick={() => void setHighlight({ id: item._id, isHighlight: !item.isHighlight })}
          >
            <Star className={cn(item.isHighlight && "fill-primary text-primary")} aria-hidden />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={item.isPublic ? "Ascunde de pe site" : "Arată pe site"}
            title={item.isPublic ? "Ascunde de pe site" : "Arată pe site"}
            onClick={() => void setPublic({ id: item._id, isPublic: !item.isPublic })}
          >
            {item.isPublic ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label={`Editează ${item.title}`} onClick={onEdit}>
            <Pencil aria-hidden />
          </Button>
          <ConfirmAction
            trigger={
              <Button size="icon-sm" variant="ghost" className="text-muted-foreground hover:text-destructive" aria-label={`Șterge ${item.title}`}>
                <Trash2 aria-hidden />
              </Button>
            }
            title="Ștergi apariția media?"
            description={`„${item.title}” va fi ștearsă definitiv.`}
            confirmLabel="Șterge"
            onConfirm={async () => {
              try {
                await remove({ id: item._id });
                toast.success("Apariția media a fost ștearsă.");
              } catch (error) {
                toast.error(errorMessage(error, "Ștergerea nu a reușit."));
              }
            }}
          />
        </div>
      </div>
    </li>
  );
}

function Page() {
  const items = useQuery(api.admin.media.list);
  const [editing, setEditing] = useState<MediaItem | null | undefined>(undefined);
  const highlightCount = items?.filter((i) => i.isPublic && i.isHighlight).length ?? 0;

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Apariții media"
        description={
          items && items.length > 0
            ? `${items.length} apariții (${highlightCount} highlight pe pagina principală).`
            : "Interviuri, articole și reportaje despre canisă."
        }
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus aria-hidden />
            Adaugă apariție
          </Button>
        }
      />

      {items === undefined ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Empty className="mx-auto max-w-lg border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Newspaper />
            </EmptyMedia>
            <EmptyTitle>Nicio apariție media încă</EmptyTitle>
            <EmptyDescription>Adaugă articole, interviuri sau materiale video despre canisă.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => setEditing(null)}>Adaugă prima apariție</Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <MediaRow key={item._id} item={item} onEdit={() => setEditing(item)} />
          ))}
        </ul>
      )}

      <Dialog open={editing !== undefined} onOpenChange={(o) => !o && setEditing(undefined)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editează apariția media" : "Apariție media nouă"}</DialogTitle>
          </DialogHeader>
          {editing !== undefined ? <MediaForm initial={editing} onDone={() => setEditing(undefined)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

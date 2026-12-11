import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ImagePlus, Images, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { GalleryCategory } from "@/convex/shared/validators.ts";
import AdminHeader from "@/components/admin/admin-header.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";

export const Route = createFileRoute("/admin/galerie")({
  head: () => ({ meta: [{ title: "Galerie" }] }),
  component: Page,
});

type Photo = FunctionReturnType<typeof api.admin.gallery.list>[number];

const CATEGORY_LABEL: Record<GalleryCategory, string> = {
  canisa: "La canisă",
  proprietari: "La proprietari",
};
const CATEGORIES: GalleryCategory[] = ["canisa", "proprietari"];
const MAX_BATCH = 20;

function CategorySelect({ value, onChange, id }: { value: GalleryCategory; onChange: (c: GalleryCategory) => void; id?: string }) {
  return (
    <NativeSelect
      id={id}
      aria-label="Categorie"
      value={value}
      onChange={(e) => onChange(e.target.value === "proprietari" ? "proprietari" : "canisa")}
    >
      {CATEGORIES.map((c) => (
        <NativeSelectOption key={c} value={c}>
          {CATEGORY_LABEL[c]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

function EditDialog({ photo, onClose }: { photo: Photo | null; onClose: () => void }) {
  return (
    <Dialog open={photo !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editează fotografia</DialogTitle>
        </DialogHeader>
        {photo ? <EditForm key={photo._id} photo={photo} onDone={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EditForm({ photo, onDone }: { photo: Photo; onDone: () => void }) {
  const update = useMutation(api.admin.gallery.update);
  const [category, setCategory] = useState(photo.category);
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await update({ id: photo._id, category, caption: caption || undefined });
      toast.success("Fotografia a fost salvată.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {photo.url ? <img src={photo.url} alt="" className="max-h-60 w-full rounded-lg object-contain" /> : null}
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="g-caption">Descriere</FieldLabel>
          <Input id="g-caption" placeholder="Pui la 8 săptămâni" maxLength={200} value={caption} onChange={(e) => setCaption(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="g-category">Categorie</FieldLabel>
          <CategorySelect id="g-category" value={category} onChange={setCategory} />
        </Field>
      </FieldGroup>
      <DialogFooter>
        <Button disabled={busy} onClick={() => void save()}>
          {busy ? <Spinner /> : null}
          Salvează
        </Button>
      </DialogFooter>
    </>
  );
}

function PhotoTile({ photo, onEdit }: { photo: Photo; onEdit: () => void }) {
  const remove = useMutation(api.admin.gallery.remove);
  return (
    <li className="group relative overflow-hidden rounded-xl border bg-muted">
      {photo.url ? (
        <img src={photo.url} alt={photo.caption ?? ""} loading="lazy" className="aspect-square w-full object-cover" />
      ) : (
        <div className="flex aspect-square items-center justify-center text-xs text-muted-foreground">Lipsește fișierul</div>
      )}
      <span className="absolute top-2 left-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium">
        {CATEGORY_LABEL[photo.category]}
      </span>
      <div className="absolute top-2 right-2 flex gap-1">
        <Button variant="secondary" size="icon-sm" aria-label="Editează fotografia" onClick={onEdit}>
          <Pencil />
        </Button>
        <ConfirmAction
          trigger={
            <Button variant="secondary" size="icon-sm" aria-label="Șterge fotografia">
              <Trash2 />
            </Button>
          }
          title="Ștergi fotografia?"
          description="Dispare din galeria publică și nu poate fi recuperată."
          onConfirm={async () => {
            try {
              await remove({ id: photo._id });
            } catch (error) {
              toast.error(errorMessage(error, "Fotografia nu a putut fi ștearsă."));
            }
          }}
        />
      </div>
      {photo.caption ? (
        <p className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-2 pt-6 pb-2 text-xs text-white">
          {photo.caption}
        </p>
      ) : null}
    </li>
  );
}

function Page() {
  const photos = useQuery(api.admin.gallery.list);
  const add = useMutation(api.admin.gallery.add);
  const upload = useUpload();
  const input = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<GalleryCategory>("canisa");
  const [filter, setFilter] = useState<GalleryCategory | "toate">("toate");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Photo | null>(null);

  const addFiles = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith("image/")).slice(0, MAX_BATCH);
    if (images.length === 0) return;
    setBusy(true);
    try {
      const ids = await Promise.all(images.map(upload));
      await add({ images: ids, category });
      toast.success(images.length === 1 ? "Fotografia a fost adăugată." : `${images.length} fotografii adăugate.`);
      if (files.length > MAX_BATCH) toast.info(`Poți adăuga maximum ${MAX_BATCH} poze odată.`);
    } catch (error) {
      toast.error(errorMessage(error, "Pozele nu au putut fi încărcate."));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const shown = filter === "toate" ? photos : photos?.filter((p) => p.category === filter);
  const uploadButton = (
    <Button disabled={busy} onClick={() => input.current?.click()}>
      {busy ? <Spinner /> : <ImagePlus aria-hidden />}
      Adaugă poze
    </Button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Galerie"
        description="Fotografiile din galeria publică. Cele mai noi apar primele pe site."
        actions={
          <>
            <CategorySelect value={category} onChange={setCategory} />
            {uploadButton}
          </>
        }
      />
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => void addFiles(Array.from(e.target.files ?? []))}
      />

      {photos && photos.length > 0 ? (
        <div className="mb-4 flex justify-center gap-1" role="group" aria-label="Filtru">
          {(["toate", ...CATEGORIES] as const).map((f) => (
            <Button key={f} size="sm" variant={filter === f ? "default" : "ghost"} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === "toate" ? `Toate (${photos.length})` : CATEGORY_LABEL[f]}
            </Button>
          ))}
        </div>
      ) : null}

      {shown === undefined ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-full rounded-xl" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Images />
            </EmptyMedia>
            <EmptyTitle>Nicio fotografie</EmptyTitle>
            <EmptyDescription>Adaugă poze cu câinii de la canisă sau trimise de proprietari.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{uploadButton}</EmptyContent>
        </Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((p) => (
            <PhotoTile key={p._id} photo={p} onEdit={() => setEditing(p)} />
          ))}
        </ul>
      )}

      <EditDialog photo={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

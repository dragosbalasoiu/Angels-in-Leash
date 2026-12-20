import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { Camera, ImagePlus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import DogAvatar from "@/components/dog/dog-avatar.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";

/** Dog photo with replace / remove controls. */
export default function DogPhoto({
  dogId,
  url,
  name,
}: {
  dogId: Id<"dogs">;
  url: string | null;
  name: string;
}) {
  const setPhoto = useMutation(api.admin.dogs.setPhoto);
  const upload = useUpload();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const change = async (file: File | null) => {
    setBusy(true);
    try {
      await setPhoto({ dogId, photo: file ? await upload(file) : null });
    } catch (error) {
      toast.error(errorMessage(error, "Poza nu a putut fi salvată."));
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <DogAvatar url={url} name={name} className="size-28 rounded-2xl sm:size-32" />
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void change(e.target.files?.[0] ?? null)}
      />
      <div className="flex gap-1">
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => ref.current?.click()}>
          {busy ? <Spinner /> : <Camera aria-hidden />}
          {url ? "Schimbă" : "Adaugă poză"}
        </Button>
        {url ? (
          <Button variant="ghost" size="icon-sm" aria-label="Șterge poza" disabled={busy} onClick={() => void change(null)}>
            <Trash2 />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export type DogGalleryItem = {
  id: Id<"_storage">;
  url: string;
  isMain: boolean;
};

/** Multi-photo gallery for a dog, with batch upload and main-photo selection. */
export function DogGallery({
  dogId,
  photos,
}: {
  dogId: Id<"dogs">;
  photos: DogGalleryItem[];
}) {
  const addPhotos = useMutation(api.admin.dogs.addGalleryPhotos);
  const setMain = useMutation(api.admin.dogs.setMainPhoto);
  const removePhoto = useMutation(api.admin.dogs.removeGalleryPhoto);
  const upload = useUpload();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onFiles = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith("image/")).slice(0, 12);
    if (images.length === 0) return;
    setBusy(true);
    try {
      const ids = await Promise.all(images.map(upload));
      await addPhotos({ dogId, photos: ids });
      toast.success(images.length === 1 ? "Fotografia a fost adăugată." : `${images.length} fotografii adăugate.`);
    } catch (error) {
      toast.error(errorMessage(error, "Fotografiile nu au putut fi încărcate."));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="rounded-2xl border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Galerie foto</h2>
          <p className="text-xs text-muted-foreground">
            Alege fotografia principală afișată pe carduri și în profil.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => void onFiles(Array.from(e.target.files ?? []))}
        />
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? <Spinner /> : <ImagePlus aria-hidden />}
          Adaugă fotografii
        </Button>
      </div>
      {photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nicio fotografie în galerie încă.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {photos.map((p) => (
            <li key={p.id} className="group relative overflow-hidden rounded-xl border bg-muted">
              <img src={p.url} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              {p.isMain ? (
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                  <Star className="size-3 fill-current" aria-hidden />
                  Principală
                </span>
              ) : null}
              <div className="absolute top-2 right-2 flex gap-1">
                {!p.isMain ? (
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    title="Setează ca fotografie principală"
                    aria-label="Setează ca fotografie principală"
                    onClick={() =>
                      void setMain({ dogId, photo: p.id })
                        .then(() => toast.success("Fotografia principală a fost actualizată."))
                        .catch((err) => toast.error(errorMessage(err, "Nu s-a putut actualiza.")))
                    }
                  >
                    <Star />
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  size="icon-sm"
                  title="Șterge fotografia"
                  aria-label="Șterge fotografia"
                  onClick={() =>
                    void removePhoto({ dogId, photo: p.id })
                      .then(() => toast.success("Fotografia a fost ștearsă."))
                      .catch((err) => toast.error(errorMessage(err, "Nu s-a putut șterge.")))
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

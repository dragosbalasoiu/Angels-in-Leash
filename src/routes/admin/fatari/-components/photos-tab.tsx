import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";
import type { LitterDetail } from "./types.ts";

const MAX_PHOTOS = 12;

export default function PhotosTab({ litter }: { litter: LitterDetail }) {
  const setPhotos = useMutation(api.admin.litters.setPhotos);
  const upload = useUpload();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const ids = litter.photos.map((p) => p.id);
  const room = MAX_PHOTOS - ids.length;

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const uploaded = await Promise.all(files.slice(0, room).map(upload));
      await setPhotos({ litterId: litter._id, photos: [...ids, ...uploaded] });
      if (files.length > room) toast.info(`S-au adăugat doar ${room} poze (maximum ${MAX_PHOTOS}).`);
    } catch (error) {
      toast.error(errorMessage(error, "Pozele nu au putut fi încărcate."));
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };

  const removeAt = async (index: number) => {
    try {
      await setPhotos({ litterId: litter._id, photos: ids.filter((_, i) => i !== index) });
    } catch (error) {
      toast.error(errorMessage(error, "Poza nu a putut fi ștearsă."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {ids.length} din {MAX_PHOTOS} poze. Prima este coperta fătării.
        </p>
        <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void addFiles(Array.from(e.target.files ?? []))} />
        <Button disabled={busy || room <= 0} onClick={() => ref.current?.click()}>
          {busy ? <Spinner /> : <ImagePlus aria-hidden />}
          Adaugă poze
        </Button>
      </div>
      {ids.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nicio poză încă.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {litter.photos.map((p, i) => (
            <li key={p.id} className="group relative overflow-hidden rounded-xl border">
              <img src={p.url} alt={`Poza ${i + 1}`} className="aspect-[4/3] w-full object-cover" loading="lazy" />
              {i === 0 ? (
                <span className="absolute top-2 left-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium">Copertă</span>
              ) : null}
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label="Șterge poza"
                className="absolute top-2 right-2"
                onClick={() => void removeAt(i)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

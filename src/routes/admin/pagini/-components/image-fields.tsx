import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { ImagePlus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";

type Images = Record<string, string>;
type OnUploaded = (id: Id<"_storage">, url: string) => void;

function useImageUpload(onUploaded: OnUploaded) {
  const upload = useUpload();
  const imageUrl = useMutation(api.admin.pages.imageUrl);
  const [busy, setBusy] = useState(false);
  const run = async (files: File[]): Promise<Id<"_storage">[]> => {
    setBusy(true);
    const ids: Id<"_storage">[] = [];
    try {
      for (const file of files) {
        const id = await upload(file);
        onUploaded(id, await imageUrl({ storageId: id }));
        ids.push(id);
      }
    } catch (error) {
      toast.error(errorMessage(error, "Imaginea nu a putut fi încărcată."));
    } finally {
      setBusy(false);
    }
    return ids;
  };
  return { busy, run };
}

function HiddenInput({
  inputRef,
  multiple,
  onFiles,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      multiple={multiple}
      className="hidden"
      onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        if (files.length) onFiles(files);
      }}
    />
  );
}

/** One image slot: upload, replace or remove. Changes stay local until the page is saved. */
export function ImageField({
  label,
  value,
  images,
  onUploaded,
  onChange,
}: {
  label: string;
  value: Id<"_storage"> | undefined;
  images: Images;
  onUploaded: OnUploaded;
  onChange: (id: Id<"_storage"> | undefined) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { busy, run } = useImageUpload(onUploaded);
  const url = value ? images[value] : undefined;
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex aspect-[16/9] items-center justify-center overflow-hidden rounded-xl border bg-muted">
        {url ? <img src={url} alt="" className="size-full object-cover" /> : <span className="text-xs text-muted-foreground">Fără imagine</span>}
      </div>
      <HiddenInput
        inputRef={input}
        onFiles={(files) =>
          void run(files.slice(0, 1)).then(([id]) => {
            if (id) onChange(id);
          })
        }
      />
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Spinner /> : <ImagePlus aria-hidden />}
          {url ? "Schimbă" : "Încarcă"}
        </Button>
        {value ? (
          <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => onChange(undefined)}>
            <Trash2 aria-hidden />
            Elimină
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** Photo list for a gallery block. */
export function GalleryField({
  value,
  max,
  images,
  onUploaded,
  onChange,
}: {
  value: Id<"_storage">[];
  max: number;
  images: Images;
  onUploaded: OnUploaded;
  onChange: (ids: Id<"_storage">[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { busy, run } = useImageUpload(onUploaded);
  const room = max - value.length;
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">
        Fotografii <span className="font-normal text-muted-foreground">({value.length}/{max})</span>
      </p>
      {value.length > 0 ? (
        <div className="grid grid-cols-3 gap-2">
          {value.map((id) => (
            <div key={id} className="group relative aspect-square overflow-hidden rounded-lg bg-muted">
              {images[id] ? <img src={images[id]} alt="" className="size-full object-cover" /> : null}
              <button
                type="button"
                aria-label="Scoate fotografia"
                onClick={() => onChange(value.filter((x) => x !== id))}
                className="absolute top-1 right-1 flex size-6 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
      <HiddenInput
        inputRef={input}
        multiple
        onFiles={(files) => void run(files.slice(0, room)).then((ids) => onChange([...value, ...ids]))}
      />
      <Button size="sm" variant="secondary" disabled={busy || room <= 0} onClick={() => input.current?.click()}>
        {busy ? <Spinner /> : <ImagePlus aria-hidden />}
        Adaugă fotografii
      </Button>
    </div>
  );
}

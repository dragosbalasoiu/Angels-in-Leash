import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { Camera, Trash2 } from "lucide-react";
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

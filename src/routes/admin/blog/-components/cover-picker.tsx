import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";

/** Cover image picker for one post; saves immediately. */
export default function CoverPicker({ postId, url }: { postId: Id<"blogPosts">; url: string | null }) {
  const setCover = useMutation(api.admin.blog.setCover);
  const upload = useUpload();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const run = async (file: File | null) => {
    setBusy(true);
    try {
      await setCover({ id: postId, cover: file ? await upload(file) : null });
    } catch (error) {
      toast.error(errorMessage(error, "Coperta nu a putut fi salvată."));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Copertă</p>
      <div className="flex aspect-[16/9] items-center justify-center overflow-hidden rounded-xl border bg-muted">
        {url ? <img src={url} alt="Coperta articolului" className="size-full object-cover" /> : <span className="text-xs text-muted-foreground">Fără copertă</span>}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void run(file);
        }}
      />
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Spinner /> : <ImagePlus aria-hidden />}
          {url ? "Schimbă" : "Încarcă"}
        </Button>
        {url ? (
          <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => void run(null)}>
            <Trash2 aria-hidden />
            Elimină
          </Button>
        ) : null}
      </div>
    </div>
  );
}

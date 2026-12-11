import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import SettingsCard from "@/components/account/settings-card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

type Slot = "logo" | "favicon" | "cover";

const SLOTS: { slot: Slot; label: string; hint: string; preview: string }[] = [
  { slot: "logo", label: "Logo", hint: "Apare în antetul site-ului.", preview: "size-20 object-contain" },
  { slot: "favicon", label: "Iconiță", hint: "Pătrată, apare în fila browserului.", preview: "size-12 object-contain" },
  { slot: "cover", label: "Copertă", hint: "Imaginea mare de pe prima pagină și din previzualizări.", preview: "h-20 w-36 object-cover" },
];

function ImageSlot({ slot, label, hint, preview, url }: (typeof SLOTS)[number] & { url: string | null }) {
  const setImage = useMutation(api.admin.settings.setImage);
  const upload = useUpload();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const run = async (file: File | null) => {
    setBusy(true);
    try {
      await setImage({ slot, image: file ? await upload(file) : null });
      toast.success(file ? `${label} actualizat.` : `${label} eliminat.`);
    } catch (error) {
      toast.error(errorMessage(error, "Imaginea nu a putut fi salvată."));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <li className="flex items-center gap-4 py-3">
      <div className="flex h-20 w-36 shrink-0 items-center justify-center rounded-lg border bg-muted">
        {url ? <img src={url} alt={label} className={cn("rounded", preview)} /> : <span className="text-xs text-muted-foreground">Fără</span>}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <p className="text-sm font-medium">{label}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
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
    </li>
  );
}

export default function BrandImages({
  urls,
  disabled,
}: {
  urls: Record<Slot, string | null>;
  disabled: boolean;
}) {
  return (
    <SettingsCard title="Imagini" description={disabled ? "Salvează mai întâi numele canisei." : undefined}>
      <ul className={cn("divide-y", disabled && "pointer-events-none opacity-50")}>
        {SLOTS.map((s) => (
          <ImageSlot key={s.slot} {...s} url={urls[s.slot]} />
        ))}
      </ul>
    </SettingsCard>
  );
}

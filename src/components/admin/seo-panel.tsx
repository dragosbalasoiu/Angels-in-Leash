import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { applyTitleTemplate, SEO_LIMITS } from "@/convex/shared/seo.ts";
import { Button } from "@/components/ui/button.tsx";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";
import type { SeoDraft } from "@/lib/seo-draft.ts";
import { GooglePreview, LengthHint, SeoChecklist } from "./seo-preview.tsx";

function ShareImage({ draft, onChange }: { draft: SeoDraft; onChange: (d: SeoDraft) => void }) {
  const upload = useUpload();
  const imageUrl = useMutation(api.admin.seo.imageUrl);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (file: File) => {
    setBusy(true);
    try {
      const id = await upload(file);
      onChange({ ...draft, image: id, imageUrl: await imageUrl({ storageId: id }) });
    } catch (error) {
      toast.error(errorMessage(error, "Imaginea nu a putut fi încărcată."));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Imagine la distribuire</p>
      <div className="flex aspect-[1.91/1] items-center justify-center overflow-hidden rounded-xl border bg-muted">
        {draft.imageUrl ? (
          <img src={draft.imageUrl} alt="Imaginea de distribuire" className="size-full object-cover" />
        ) : (
          <span className="px-3 text-center text-xs text-muted-foreground">Se folosește imaginea paginii sau cea implicită din Setări → SEO</span>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void pick(file);
        }}
      />
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Spinner /> : <ImagePlus aria-hidden />}
          {draft.imageUrl ? "Schimbă" : "Încarcă"}
        </Button>
        {draft.imageUrl ? (
          <Button type="button" size="sm" variant="ghost" className="text-destructive" onClick={() => onChange({ ...draft, image: null, imageUrl: null })}>
            <Trash2 aria-hidden />
            Elimină
          </Button>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">Apare pe Facebook și WhatsApp când cineva trimite linkul. Ideal 1200 × 630.</p>
    </div>
  );
}

/**
 * Google title, description, share image, hide switch and main keyword of one page or article,
 * with a live Google preview and checklist. Saved together with the page.
 */
export default function SeoPanel({
  draft,
  onChange,
  pageTitle,
  description,
  onDescriptionChange,
  path,
  h1,
  imagesWithoutText,
  titleTemplate,
  kennelName,
  fixedTitle,
}: {
  draft: SeoDraft;
  onChange: (d: SeoDraft) => void;
  pageTitle: string;
  /** Description shown in Google; pages keep it on the page, articles in the draft. */
  description: string;
  onDescriptionChange: (value: string) => void;
  path: string;
  h1: string;
  imagesWithoutText: number;
  titleTemplate: string | null;
  kennelName: string;
  /** Automatic title that skips the pattern (the home page has its own). */
  fixedTitle?: string;
}) {
  const autoTitle = fixedTitle ?? applyTitleTemplate(titleTemplate, pageTitle || "Titlu", kennelName);
  const title = draft.title.trim() || autoTitle;
  const L = SEO_LIMITS;

  return (
    <div className="space-y-5">
      <div>
        <p className="font-semibold">Google și distribuire</p>
        <p className="text-sm text-muted-foreground">Cum apare pagina în căutări. Engleza se traduce automat.</p>
      </div>

      <GooglePreview title={title} description={description} path={path} />

      <Field>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor="seo-title">Titlu în Google</FieldLabel>
          <LengthHint length={title.length} min={L.titleIdealMin} max={L.titleIdealMax} />
        </div>
        <Input
          id="seo-title"
          value={draft.title}
          maxLength={L.titleMax}
          placeholder={autoTitle}
          onChange={(e) => onChange({ ...draft, title: e.target.value })}
        />
        <FieldDescription>Lasă gol ca să se folosească titlul paginii și modelul din Setări → SEO.</FieldDescription>
      </Field>

      <Field>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor="seo-desc">Descriere în Google</FieldLabel>
          <LengthHint length={description.trim().length} min={L.descriptionIdealMin} max={L.descriptionIdealMax} />
        </div>
        <Textarea
          id="seo-desc"
          rows={3}
          maxLength={L.descriptionMax}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="O frază care convinge omul să dea click."
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="seo-keyword">Cuvânt cheie principal</FieldLabel>
        <Input
          id="seo-keyword"
          value={draft.keyword}
          maxLength={L.keywordMax}
          placeholder="pui de rasa cu pedigree"
          onChange={(e) => onChange({ ...draft, keyword: e.target.value })}
        />
        <FieldDescription>Ce ar căuta cineva pe Google ca să ajungă aici. Nu apare pe site.</FieldDescription>
      </Field>

      <div className="space-y-2 rounded-xl bg-muted/60 p-3">
        <p className="text-sm font-medium">Verificare</p>
        <SeoChecklist
          title={title}
          description={description}
          keyword={draft.keyword}
          h1={h1}
          slug={path}
          imagesWithoutText={imagesWithoutText}
          noindex={draft.noindex}
        />
      </div>

      <ShareImage draft={draft} onChange={onChange} />

      <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3">
        <span>
          <span className="block text-sm font-medium">Ascunde din Google</span>
          <span className="block text-xs text-muted-foreground">Pagina rămâne pe site, dar nu apare în căutări.</span>
        </span>
        <Switch checked={draft.noindex} onCheckedChange={(noindex) => onChange({ ...draft, noindex })} />
      </label>
    </div>
  );
}

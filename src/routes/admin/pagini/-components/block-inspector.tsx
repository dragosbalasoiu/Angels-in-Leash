import type { ReactNode } from "react";
import { Copy, Trash2 } from "lucide-react";
import { PAGE_LIMITS, isSafeHref, type BlockColumn, type LiveBlockType, type PageBlock } from "@/convex/shared/pageBlocks.ts";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button.tsx";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { cn } from "@/lib/utils.ts";
import { ALIGN_OPTIONS, BG_OPTIONS, BLOCK_META } from "../-lib/blocks.ts";
import { GalleryField, ImageField } from "./image-fields.tsx";

type Images = Record<string, string>;
type Props = {
  block: PageBlock;
  images: Images;
  onChange: (block: PageBlock) => void;
  onUploaded: (id: Id<"_storage">, url: string) => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              value === o.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  long,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  long?: boolean;
  placeholder?: string;
  hint?: ReactNode;
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      {long ? (
        <Textarea
          rows={6}
          value={value}
          maxLength={PAGE_LIMITS.long}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input value={value} maxLength={PAGE_LIMITS.short} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
    </Field>
  );
}

const MARKDOWN_HINT = "**îngroșat**, *cursiv*, - listă, [text](https://link)";

function LinkField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const bad = value.trim() !== "" && !isSafeHref(value);
  return (
    <TextField
      label="Link"
      value={value}
      onChange={onChange}
      placeholder="/lista-asteptare sau https://…"
      hint={bad ? <span className="text-destructive">Folosește o adresă care începe cu / sau https://</span> : "O pagină a site-ului sau o adresă completă."}
    />
  );
}

function ColumnsFields({ columns, images, onUploaded, onChange }: {
  columns: BlockColumn[];
  images: Images;
  onUploaded: Props["onUploaded"];
  onChange: (c: BlockColumn[]) => void;
}) {
  const set = (i: number, patch: Partial<BlockColumn>) => onChange(columns.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <div className="space-y-4">
      <Choice
        label="Număr de coloane"
        value={String(columns.length)}
        options={[{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }]}
        onChange={(n) => {
          const count = Number(n);
          const extra = Array.from({ length: Math.max(0, count - columns.length) }, () => ({ title: "Un punct nou", body: "" }));
          onChange([...columns, ...extra].slice(0, count));
        }}
      />
      {columns.map((c, i) => (
        <div key={i} className="space-y-3 rounded-xl border p-3">
          <p className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">Coloana {i + 1}</p>
          <ImageField label="Imagine (opțional)" value={c.image} images={images} onUploaded={onUploaded} onChange={(image) => set(i, { image })} />
          <TextField label="Titlu" value={c.title} onChange={(title) => set(i, { title })} />
          <TextField label="Text" long value={c.body} onChange={(body) => set(i, { body })} hint={MARKDOWN_HINT} />
        </div>
      ))}
    </div>
  );
}

function ContentFields({ block, images, onChange, onUploaded }: Omit<Props, "onDuplicate" | "onRemove">) {
  switch (block.type) {
    case "hero":
      return (
        <>
          <TextField
            label="Supratitlu (opțional)"
            value={block.eyebrow ?? ""}
            onChange={(eyebrow) => onChange({ ...block, eyebrow })}
            placeholder="Vasile Alecsandri, Tulcea"
          />
          <TextField label="Titlu" value={block.title} onChange={(title) => onChange({ ...block, title })} />
          <TextField label="Subtitlu" long value={block.subtitle} onChange={(subtitle) => onChange({ ...block, subtitle })} />
          <ImageField
            label="Imagine de fundal"
            value={block.image}
            images={images}
            onUploaded={onUploaded}
            onChange={(image) => onChange({ ...block, image })}
          />
          <TextField
            label="Text buton (opțional)"
            value={block.buttonLabel}
            onChange={(buttonLabel) => onChange({ ...block, buttonLabel })}
            placeholder="Rezervă un pui"
          />
          {block.buttonLabel.trim() ? <LinkField value={block.buttonHref} onChange={(buttonHref) => onChange({ ...block, buttonHref })} /> : null}
          <TextField
            label="Al doilea buton (opțional)"
            value={block.button2Label ?? ""}
            onChange={(button2Label) => onChange({ ...block, button2Label })}
            placeholder="Fă testul de compatibilitate"
          />
          {block.button2Label?.trim() ? (
            <LinkField value={block.button2Href ?? ""} onChange={(button2Href) => onChange({ ...block, button2Href })} />
          ) : null}
        </>
      );
    case "heading":
      return (
        <>
          <TextField label="Supratitlu (opțional)" value={block.eyebrow} onChange={(eyebrow) => onChange({ ...block, eyebrow })} placeholder="Despre noi" />
          <TextField label="Titlu" value={block.text} onChange={(text) => onChange({ ...block, text })} />
          <TextField
            label="Text sub titlu (opțional)"
            long
            value={block.subtitle ?? ""}
            onChange={(subtitle) => onChange({ ...block, subtitle })}
          />
          <Choice
            label="Tip"
            value={block.level ?? "section"}
            options={[
              { value: "section", label: "Titlu de secțiune" },
              { value: "page", label: "Titlul paginii" },
            ]}
            onChange={(level) => onChange({ ...block, level })}
          />
          <Choice
            label="Mărime"
            value={block.narrow ? "small" : "large"}
            options={[
              { value: "large", label: "Mare" },
              { value: "small", label: "Mic, aliniat cu textul" },
            ]}
            onChange={(size) => onChange({ ...block, narrow: size === "small" })}
          />
        </>
      );
    case "text":
      return <TextField label="Text" long value={block.body} onChange={(body) => onChange({ ...block, body })} hint={MARKDOWN_HINT} />;
    case "image":
      return (
        <>
          <ImageField label="Imagine" value={block.image} images={images} onUploaded={onUploaded} onChange={(image) => onChange({ ...block, image })} />
          <TextField label="Legendă (opțional)" value={block.caption} onChange={(caption) => onChange({ ...block, caption })} />
          <Choice
            label="Lățime"
            value={block.size}
            options={[{ value: "normal", label: "Normală" }, { value: "wide", label: "Lată" }]}
            onChange={(size) => onChange({ ...block, size })}
          />
        </>
      );
    case "gallery":
      return (
        <GalleryField
          value={block.images}
          max={PAGE_LIMITS.gallery}
          images={images}
          onUploaded={onUploaded}
          onChange={(ids) => onChange({ ...block, images: ids })}
        />
      );
    case "button":
      return (
        <>
          <TextField label="Text buton" value={block.label} onChange={(label) => onChange({ ...block, label })} />
          <LinkField value={block.href} onChange={(href) => onChange({ ...block, href })} />
          <Choice
            label="Stil"
            value={block.style}
            options={[{ value: "primary", label: "Plin" }, { value: "secondary", label: "Discret" }]}
            onChange={(style) => onChange({ ...block, style })}
          />
        </>
      );
    case "columns":
      return <ColumnsFields columns={block.columns} images={images} onUploaded={onUploaded} onChange={(columns) => onChange({ ...block, columns })} />;
    case "faq":
      return (
        <div className="space-y-3">
          <TextField label="Supratitlu (opțional)" value={block.eyebrow ?? ""} onChange={(eyebrow) => onChange({ ...block, eyebrow })} />
          <TextField label="Titlu" value={block.title} onChange={(title) => onChange({ ...block, title })} />
          <div className="space-y-2">
            {block.items.map((item, i) => (
              <div key={i} className="space-y-2 rounded-xl border p-3">
                <TextField
                  label={`Întrebarea ${i + 1}`}
                  value={item.q}
                  onChange={(q) => {
                    const items = block.items.map((x, idx) => (idx === i ? { ...x, q } : x));
                    onChange({ ...block, items });
                  }}
                />
                <TextField
                  label="Răspuns"
                  long
                  value={item.a}
                  onChange={(a) => {
                    const items = block.items.map((x, idx) => (idx === i ? { ...x, a } : x));
                    onChange({ ...block, items });
                  }}
                />
                <button
                  type="button"
                  onClick={() => onChange({ ...block, items: block.items.filter((_, idx) => idx !== i) })}
                  className="text-xs text-destructive hover:underline"
                >
                  Șterge întrebarea
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => onChange({ ...block, items: [...block.items, { q: "", a: "" }] })}
              className="text-xs font-medium text-primary hover:underline"
            >
              + Adaugă întrebare
            </button>
          </div>
        </div>
      );
    case "quote":
      return (
        <>
          <TextField label="Citat" long value={block.text} onChange={(text) => onChange({ ...block, text })} />
          <TextField label="Autor (opțional)" value={block.author} onChange={(author) => onChange({ ...block, author })} placeholder="Familia Popescu" />
        </>
      );
    case "litters":
    case "photos":
    case "reviews":
    case "media":
      return (
        <>
          <LiveNote type={block.type} />
          <TextField label="Supratitlu (opțional)" value={block.eyebrow} onChange={(eyebrow) => onChange({ ...block, eyebrow })} />
          <TextField label="Titlu (opțional)" value={block.title} onChange={(title) => onChange({ ...block, title })} />
        </>
      );
    case "breeders":
      return (
        <>
          <LiveNote type={block.type} />
          <TextField label="Supratitlu (opțional)" value={block.eyebrow} onChange={(eyebrow) => onChange({ ...block, eyebrow })} />
          <TextField label="Titlu (opțional)" value={block.title} onChange={(title) => onChange({ ...block, title })} />
          <TextField label="Text buton (opțional)" value={block.buttonLabel} onChange={(buttonLabel) => onChange({ ...block, buttonLabel })} />
          {block.buttonLabel.trim() ? <LinkField value={block.buttonHref} onChange={(buttonHref) => onChange({ ...block, buttonHref })} /> : null}
        </>
      );
    case "socials":
      return (
        <>
          <LiveNote type={block.type} />
          <TextField label="Text alături (opțional)" value={block.text} onChange={(text) => onChange({ ...block, text })} placeholder="Urmărește-ne" />
        </>
      );
    case "coverPhoto":
    case "contactForm":
    case "cookieChoice":
      return <LiveNote type={block.type} />;
    case "divider":
      return (
        <Choice
          label="Spațiu"
          value={block.size}
          options={[{ value: "small", label: "Mic" }, { value: "large", label: "Mare" }]}
          onChange={(size) => onChange({ ...block, size })}
        />
      );
  }
}

const LIVE_SOURCE: Record<LiveBlockType, string> = {
  coverPhoto: "Fotografia de copertă se alege din Setări. Dacă lipsește, se folosește cea mai nouă fotografie din Galerie.",
  socials: "Linkurile către rețelele sociale se modifică din Setări.",
  litters: "Arată automat fătările din Fătări. Pe site, secțiunea se ascunde când nu e nicio fătare.",
  breeders: "Arată automat reproducătorii publici (cel mult 6).",
  photos: "Arată automat fotografiile din Galerie.",
  reviews: "Arată automat recenziile publice din Recenzii.",
  media: "Arată automat aparițiile media marcate ca highlight în Apariții media.",
  contactForm: "Datele de contact (oraș, telefon, email) vin din Setări. Mesajele ajung în Mesaje.",
  cookieChoice: "Vizitatorul vede ce a ales despre cookie-uri și poate schimba alegerea.",
};

function LiveNote({ type }: { type: LiveBlockType }) {
  return <p className="rounded-xl bg-accent p-3 text-sm text-pretty text-accent-foreground">{LIVE_SOURCE[type]}</p>;
}

/** Settings of the selected block. */
export default function BlockInspector(props: Props) {
  const { block, onChange, onDuplicate, onRemove } = props;
  const meta = BLOCK_META[block.type];
  const Icon = meta.icon;
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="size-4" aria-hidden />
        </span>
        <p className="flex-1 font-semibold">{meta.label}</p>
        <Button size="icon-sm" variant="ghost" aria-label="Duplică blocul" title="Duplică" onClick={onDuplicate}>
          <Copy />
        </Button>
        <Button size="icon-sm" variant="ghost" className="text-destructive" aria-label="Șterge blocul" title="Șterge" onClick={onRemove}>
          <Trash2 />
        </Button>
      </div>
      <ContentFields {...props} />
      <div className="space-y-4 border-t pt-4">
        <div className="space-y-2">
          <p className="text-sm font-medium">Fundal</p>
          <div className="flex flex-wrap gap-2">
            {BG_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                title={o.label}
                aria-label={o.label}
                aria-pressed={block.bg === o.value}
                onClick={() => onChange({ ...block, bg: o.value })}
                className={cn(
                  "size-8 cursor-pointer rounded-full border-2 ring-offset-2 ring-offset-background transition",
                  o.swatch,
                  block.bg === o.value ? "border-primary ring-2 ring-primary" : "border-border",
                )}
              />
            ))}
          </div>
        </div>
        {!["divider", "gallery", "coverPhoto", "contactForm", "cookieChoice"].includes(block.type) ? (
          <Choice label="Aliniere" value={block.align} options={ALIGN_OPTIONS} onChange={(align) => onChange({ ...block, align })} />
        ) : null}
      </div>
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { slugify } from "@/convex/shared/slug.ts";
import type { SystemPath } from "@/convex/shared/systemPages.ts";
import { Button } from "@/components/ui/button.tsx";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Switch } from "@/components/ui/switch.tsx";

export type PageMeta = { title: string; slug: string; description: string; showInNav: boolean };

/** Title, address and menu visibility; shown when no block is selected. Google texts live in the SEO panel. */
export default function PageSettings({
  meta,
  onChange,
  publishedSlug,
  systemPath,
}: {
  meta: PageMeta;
  onChange: (meta: PageMeta) => void;
  publishedSlug: string | null;
  /** Address of a built-in page; it cannot change and the page is always in the menu. */
  systemPath: SystemPath | null;
}) {
  const shown = slugify(meta.slug || meta.title) || "…";
  return (
    <div className="space-y-5">
      <div>
        <p className="font-semibold">Setările paginii</p>
        <p className="text-sm text-muted-foreground">Apasă pe un bloc din pagină ca să-l modifici.</p>
      </div>
      <Field>
        <FieldLabel htmlFor="page-title">Titlu</FieldLabel>
        <Input id="page-title" value={meta.title} maxLength={120} onChange={(e) => onChange({ ...meta, title: e.target.value })} />
        <FieldDescription>Apare în meniu și, dacă nu alegi altul mai jos, în Google.</FieldDescription>
      </Field>
      {systemPath ? (
        <div className="space-y-1 rounded-xl bg-muted p-3 text-sm">
          <p className="font-medium">Pagină a site-ului</p>
          <p className="text-muted-foreground">
            Adresa <span className="font-mono">{systemPath}</span> rămâne aceeași. Modificările apar pe site imediat ce salvezi.
          </p>
        </div>
      ) : null}
      {systemPath ? null : (
      <Field>
        <FieldLabel htmlFor="page-slug">Adresa</FieldLabel>
        <Input
          id="page-slug"
          value={meta.slug}
          onChange={(e) => onChange({ ...meta, slug: e.target.value })}
          onBlur={() => onChange({ ...meta, slug: slugify(meta.slug || meta.title) })}
        />
        <FieldDescription className="break-all">/p/{shown}</FieldDescription>
      </Field>
      )}
      {systemPath ? null : (
      <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3">
        <span>
          <span className="block text-sm font-medium">Arată în meniul site-ului</span>
          <span className="block text-xs text-muted-foreground">Doar după ce pagina e publicată.</span>
        </span>
        <Switch checked={meta.showInNav} onCheckedChange={(showInNav) => onChange({ ...meta, showInNav })} />
      </label>
      )}
      {systemPath ? (
        <Button variant="ghost" className="w-full" render={<a href={systemPath} target="_blank" rel="noreferrer" />} nativeButton={false}>
          <ExternalLink aria-hidden />
          Vezi pe site
        </Button>
      ) : null}
      {publishedSlug && !systemPath ? (
        <Button
          variant="ghost"
          className="w-full"
          render={<Link to="/p/$slug" params={{ slug: publishedSlug }} target="_blank" />}
          nativeButton={false}
        >
          <ExternalLink aria-hidden />
          Vezi pe site
        </Button>
      ) : null}
    </div>
  );
}

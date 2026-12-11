import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Dog, Eye, ImagePlus, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { ALL_BLOCK_TYPES, type BlockType } from "@/convex/shared/pageBlocks.ts";
import { blocksImagesWithoutText, pageH1 } from "@/convex/shared/seo.ts";
import AdminHeader, { BackLink } from "@/components/admin/admin-header.tsx";
import SeoPanel from "@/components/admin/seo-panel.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useMediaQuery } from "@/hooks/use-media-query.ts";
import { useUpload } from "@/hooks/use-upload.ts";
import { errorMessage } from "@/lib/format.ts";
import { fromSeoDraft, sameSeo, toSeoDraft, type SeoDraft } from "@/lib/seo-draft.ts";
import BlockInspector from "../pagini/-components/block-inspector.tsx";
import BlockPalette, { PaletteGhost } from "../pagini/-components/block-palette.tsx";
import PageCanvas from "../pagini/-components/page-canvas.tsx";
import { usePageBlocks } from "../pagini/-hooks/use-page-blocks.ts";
import { CANVAS_DROP_ID, PALETTE_PREFIX } from "../pagini/-lib/blocks.ts";

export const Route = createFileRoute("/admin/rase/$breedId")({
  head: () => ({ meta: [{ title: "Editare rasă" }] }),
  component: BreedDetailAdminPage,
});

type EditableBreed = NonNullable<FunctionReturnType<typeof api.admin.breeds.get>>;

function paletteType(id: string | number): BlockType | null {
  const s = String(id);
  if (!s.startsWith(PALETTE_PREFIX)) return null;
  const t = s.slice(PALETTE_PREFIX.length);
  return ALL_BLOCK_TYPES.find((b) => b === t) ?? null;
}

const collision: CollisionDetection = (args) =>
  paletteType(args.active.id) ? pointerWithin(args) : closestCenter(args);

function BreedEditor({ breed }: { breed: EditableBreed }) {
  const save = useMutation(api.admin.breeds.save);
  const setCoverImage = useMutation(api.admin.breeds.setCoverImage);
  const upload = useUpload();
  const coverInput = useRef<HTMLInputElement>(null);
  const siteSeo = useQuery(api.seo.site, { locale: "ro" });

  const [name, setName] = useState(breed.name);
  const [shortName, setShortName] = useState(breed.shortName);
  const [slug, setSlug] = useState(breed.slug);
  const [summary, setSummary] = useState(breed.summary);
  const [isPublic, setIsPublic] = useState(breed.isPublic);
  const initialSeo = toSeoDraft(breed.seo, breed.seoImageUrl);
  const [seo, setSeo] = useState<SeoDraft>(initialSeo);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [draggingPalette, setDraggingPalette] = useState<BlockType | null>(null);
  const wide = useMediaQuery("(min-width: 1024px)");

  const state = usePageBlocks(breed.blocks, breed.images);
  const dirty =
    JSON.stringify(state.blocks) !== JSON.stringify(breed.blocks) ||
    name !== breed.name ||
    shortName !== breed.shortName ||
    slug !== breed.slug ||
    summary !== breed.summary ||
    isPublic !== breed.isPublic ||
    !sameSeo(seo, initialSeo);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragStart = ({ active }: DragStartEvent) => setDraggingPalette(paletteType(active.id));
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDraggingPalette(null);
    if (!over) return;
    const type = paletteType(active.id);
    if (type) {
      const at = over.id === CANVAS_DROP_ID ? state.blocks.length : state.indexOf(String(over.id));
      state.insertAt(type, at < 0 ? state.blocks.length : at);
      return;
    }
    if (active.id === over.id || over.id === CANVAS_DROP_ID) return;
    const from = state.indexOf(String(active.id));
    const to = state.indexOf(String(over.id));
    if (from >= 0 && to >= 0) state.reorder(from, to);
  };

  const onSave = async () => {
    setSaving(true);
    try {
      const nextSlug = await save({
        id: breed._id,
        name: name.trim(),
        shortName: shortName.trim() || undefined,
        slug: slug.trim(),
        summary: summary.trim() || undefined,
        blocks: state.blocks,
        isPublic,
        seo: fromSeoDraft(seo),
      });
      setSlug(nextSlug);
      toast.success("Rasa a fost salvată.");
    } catch (error) {
      toast.error(errorMessage(error, "Rasa nu a putut fi salvată."));
    } finally {
      setSaving(false);
    }
  };

  const onUploadCover = async (file: File | null) => {
    setUploadingCover(true);
    try {
      await setCoverImage({ id: breed._id, image: file ? await upload(file) : null });
      toast.success(file ? "Imaginea de copertă a fost salvată." : "Imaginea a fost eliminată.");
    } catch (error) {
      toast.error(errorMessage(error, "Imaginea nu a putut fi salvată."));
    } finally {
      setUploadingCover(false);
      if (coverInput.current) coverInput.current.value = "";
    }
  };

  const inspector = state.selected ? (
    <BlockInspector
      key={state.selected.id}
      block={state.selected}
      images={state.images}
      onChange={state.update}
      onUploaded={state.addImage}
      onDuplicate={() => state.selected && state.duplicate(state.selected.id)}
      onRemove={() => state.selected && state.remove(state.selected.id)}
    />
  ) : null;

  return (
    <div className="space-y-6">
      <AdminHeader
        title={name || "Editare rasă"}
        back={<BackLink to="/admin/rase" label="Rase" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isPublic ? (
              <Button variant="secondary" render={<Link to="/rase/$slug" params={{ slug }} />} nativeButton={false}>
                <Eye aria-hidden />
                Vezi pagina
              </Button>
            ) : null}
            <Button onClick={() => void onSave()} disabled={saving || !dirty}>
              {saving ? <Spinner /> : <Save aria-hidden />}
              Salvează
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="breed-name">Numele rasei</Label>
          <Input id="breed-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="breed-short">Nume scurt (meniu & badge-uri)</Label>
          <Input id="breed-short" value={shortName} onChange={(e) => setShortName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="breed-slug">Adresă URL (/rase/...)</Label>
          <Input id="breed-slug" value={slug} className="font-mono" onChange={(e) => setSlug(e.target.value)} />
        </div>
        <div className="flex items-end pb-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={isPublic} onCheckedChange={(c) => setIsPublic(c === true)} />
            Vizibilă pe site-ul public
          </label>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="breed-summary">Descriere scurtă</Label>
          <Textarea id="breed-summary" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Imagine de copertă</Label>
          <div className="flex flex-wrap items-center gap-3">
            {breed.coverImageUrl ? (
              <img src={breed.coverImageUrl} alt={breed.name} className="h-16 w-28 rounded-lg border object-cover" />
            ) : null}
            <input
              ref={coverInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void onUploadCover(file);
              }}
            />
            <Button type="button" size="sm" variant="secondary" disabled={uploadingCover} onClick={() => coverInput.current?.click()}>
              {uploadingCover ? <Spinner /> : <ImagePlus aria-hidden />}
              {breed.coverImageUrl ? "Schimbă imaginea" : "Încarcă imagine"}
            </Button>
            {breed.coverImageUrl ? (
              <Button type="button" size="sm" variant="ghost" className="text-destructive" disabled={uploadingCover} onClick={() => void onUploadCover(null)}>
                <Trash2 aria-hidden />
                Elimină
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDraggingPalette(null)}>
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          {wide ? (
            <aside className="rounded-2xl border bg-card p-3">
              <BlockPalette onAdd={(t) => state.add(t)} />
            </aside>
          ) : (
            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={() => setPaletteOpen(true)}>
                <Plus aria-hidden />
                Adaugă bloc
              </Button>
            </div>
          )}
          <div className="min-w-0" onClick={(e) => e.target === e.currentTarget && state.select(null)}>
            <PageCanvas
              blocks={state.blocks}
              images={state.images}
              selectedId={state.selectedId}
              device="desktop"
              preview={false}
              actions={{ onSelect: state.select, onMove: state.move, onDuplicate: state.duplicate, onRemove: state.remove }}
            />
          </div>
        </div>
        <DragOverlay dropAnimation={null}>{draggingPalette ? <PaletteGhost type={draggingPalette} /> : null}</DragOverlay>
      </DndContext>

      <Sheet open={state.selected !== null} onOpenChange={(o) => !o && state.select(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Setări bloc</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">{inspector}</div>
        </SheetContent>
      </Sheet>

      {!wide ? (
        <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
          <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Adaugă un bloc</SheetTitle>
            </SheetHeader>
            <div className="px-4 pb-6">
              <BlockPalette
                onAdd={(t) => {
                  state.add(t);
                  setPaletteOpen(false);
                }}
              />
            </div>
          </SheetContent>
        </Sheet>
      ) : null}

      <div className="rounded-2xl border bg-card p-5">
        <SeoPanel
          draft={seo}
          onChange={setSeo}
          pageTitle={name}
          description={summary}
          onDescriptionChange={setSummary}
          path={`/rase/${slug}`}
          h1={pageH1(state.blocks) || name}
          imagesWithoutText={blocksImagesWithoutText(state.blocks)}
          titleTemplate={siteSeo?.titleTemplate ?? null}
          kennelName={siteSeo?.kennelName ?? "Canisă"}
        />
      </div>
    </div>
  );
}

function BreedDetailAdminPage() {
  const { breedId } = Route.useParams();
  const breed = useQuery(api.admin.breeds.get, { breedId });

  if (breed === undefined) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }
  if (breed === null) {
    return (
      <Empty className="mx-auto max-w-lg border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Dog />
          </EmptyMedia>
          <EmptyTitle>Rasa nu există</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link to="/admin/rase" />} nativeButton={false}>
            Înapoi la rase
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <BreedEditor key={breed._id} breed={breed} />
    </div>
  );
}

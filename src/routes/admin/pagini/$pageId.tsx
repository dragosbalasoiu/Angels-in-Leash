import { useState } from "react";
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
import { Eye, FileX, History, Monitor, PencilRuler, Plus, Save, Send, Smartphone, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { ALL_BLOCK_TYPES, type BlockType } from "@/convex/shared/pageBlocks.ts";
import { blocksImagesWithoutText, pageH1 } from "@/convex/shared/seo.ts";
import { slugify } from "@/convex/shared/slug.ts";
import { SYSTEM_PAGES } from "@/convex/shared/systemPages.ts";
import type { PostStatus } from "@/convex/shared/validators.ts";
import AdminHeader, { BackLink } from "@/components/admin/admin-header.tsx";
import SeoPanel from "@/components/admin/seo-panel.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useMediaQuery } from "@/hooks/use-media-query.ts";
import { errorMessage } from "@/lib/format.ts";
import { fromSeoDraft, sameSeo, toSeoDraft, type SeoDraft } from "@/lib/seo-draft.ts";
import { cn } from "@/lib/utils.ts";
import BlockInspector from "./-components/block-inspector.tsx";
import BlockPalette, { PaletteGhost } from "./-components/block-palette.tsx";
import PageCanvas from "./-components/page-canvas.tsx";
import PageSettings, { type PageMeta } from "./-components/page-settings.tsx";
import { usePageBlocks } from "./-hooks/use-page-blocks.ts";
import { CANVAS_DROP_ID, PALETTE_PREFIX } from "./-lib/blocks.ts";

export const Route = createFileRoute("/admin/pagini/$pageId")({
  head: () => ({ meta: [{ title: "Editor de pagină" }] }),
  component: Page,
});

type EditablePage = NonNullable<FunctionReturnType<typeof api.admin.pages.get>>;
type Device = "desktop" | "mobile";

function paletteType(id: string | number): BlockType | null {
  const s = String(id);
  if (!s.startsWith(PALETTE_PREFIX)) return null;
  const t = s.slice(PALETTE_PREFIX.length);
  return ALL_BLOCK_TYPES.find((b) => b === t) ?? null;
}

// New blocks drop only where the pointer is; existing ones snap to the nearest slot.
const collision: CollisionDetection = (args) =>
  paletteType(args.active.id) ? pointerWithin(args) : closestCenter(args);

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ value: T; label: string; icon: React.ReactNode }>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-lg bg-muted p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors",
            value === o.value && "bg-background text-foreground shadow-sm",
          )}
        >
          {o.icon}
          <span className="hidden sm:inline">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function Editor({ page, onReset }: { page: EditablePage; onReset: () => void }) {
  const save = useMutation(api.admin.pages.save);
  const remove = useMutation(api.admin.pages.remove);
  const navigate = Route.useNavigate();
  const state = usePageBlocks(page.blocks, page.images);
  const [meta, setMeta] = useState<PageMeta>({
    title: page.title,
    slug: page.slug,
    description: page.description,
    showInNav: page.showInNav,
  });
  const initialSeo = toSeoDraft(page.seo, page.seoImageUrl);
  const [seo, setSeo] = useState<SeoDraft>(initialSeo);
  const siteSeo = useQuery(api.seo.site, { locale: "ro" });
  const [device, setDevice] = useState<Device>("desktop");
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [dragging, setDragging] = useState<BlockType | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [saving, setSaving] = useState<PostStatus | null>(null);
  const wide = useMediaQuery("(min-width: 1280px)");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const isPublished = page.status === "publicat";
  const systemPath = page.systemKey ? SYSTEM_PAGES[page.systemKey].path : null;
  const dirty =
    JSON.stringify(state.blocks) !== JSON.stringify(page.blocks) ||
    meta.title !== page.title ||
    meta.slug !== page.slug ||
    meta.description !== page.description ||
    meta.showInNav !== page.showInNav ||
    !sameSeo(seo, initialSeo);
  const preview = mode === "preview";

  const onDragStart = ({ active }: DragStartEvent) => setDragging(paletteType(active.id));

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(null);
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

  const persist = async (status: PostStatus) => {
    setSaving(status);
    try {
      const slug = await save({ id: page._id, ...meta, blocks: state.blocks, status, seo: fromSeoDraft(seo) });
      setMeta((m) => ({ ...m, slug }));
      toast.success(
        systemPath
          ? "Modificările sunt pe site."
          : status === "publicat" && !isPublished
          ? "Pagina a fost publicată."
          : status === "ciorna" && isPublished
            ? "Pagina a fost retrasă de pe site."
            : "Modificările au fost salvate.",
      );
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    } finally {
      setSaving(null);
    }
  };

  const addFromPalette = (type: BlockType) => {
    state.add(type);
    setPaletteOpen(false);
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
  ) : (
    <div className="space-y-8">
      <PageSettings meta={meta} onChange={setMeta} publishedSlug={isPublished ? page.slug : null} systemPath={systemPath} />
      <div className="border-t pt-6">
        <SeoPanel
          draft={seo}
          onChange={setSeo}
          pageTitle={meta.title}
          description={meta.description}
          onDescriptionChange={(description) => setMeta((m) => ({ ...m, description }))}
          path={systemPath ?? `/p/${slugify(meta.slug || meta.title)}`}
          h1={pageH1(state.blocks)}
          imagesWithoutText={blocksImagesWithoutText(state.blocks)}
          titleTemplate={siteSeo?.titleTemplate ?? null}
          kennelName={siteSeo?.kennelName ?? "Canisă"}
        />
      </div>
    </div>
  );

  return (
    <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <div className="sticky top-14 z-20 -mx-4 mb-4 flex flex-wrap items-center gap-2 border-b bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
        <Segmented
          value={mode}
          onChange={(m) => {
            setMode(m);
            if (m === "preview") state.select(null);
          }}
          options={[
            { value: "edit", label: "Editare", icon: <PencilRuler className="size-3.5" /> },
            { value: "preview", label: "Previzualizare", icon: <Eye className="size-3.5" /> },
          ]}
        />
        <Segmented
          value={device}
          onChange={setDevice}
          options={[
            { value: "desktop", label: "Desktop", icon: <Monitor className="size-3.5" /> },
            { value: "mobile", label: "Telefon", icon: <Smartphone className="size-3.5" /> },
          ]}
        />
        {!wide && !preview ? (
          <Button size="sm" variant="secondary" onClick={() => setPaletteOpen(true)}>
            <Plus aria-hidden />
            Bloc
          </Button>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          {systemPath ? null : (
            <StatusBadge tone={isPublished ? "ok" : "neutral"}>{isPublished ? "Publicată" : "Ciornă"}</StatusBadge>
          )}
          {dirty ? <span className="hidden text-xs text-muted-foreground md:inline">Nesalvat</span> : null}
          {systemPath ? (
            <Button size="sm" disabled={saving !== null || !dirty} onClick={() => void persist("publicat")}>
              {saving === "publicat" ? <Spinner /> : <Save aria-hidden />}
              Salvează
            </Button>
          ) : isPublished ? (
            <>
              <Button size="sm" variant="ghost" disabled={saving !== null} onClick={() => void persist("ciorna")}>
                {saving === "ciorna" ? <Spinner /> : <Undo2 aria-hidden />}
                <span className="hidden sm:inline">Retrage</span>
              </Button>
              <Button size="sm" disabled={saving !== null || !dirty} onClick={() => void persist("publicat")}>
                {saving === "publicat" ? <Spinner /> : <Save aria-hidden />}
                Salvează
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="secondary" disabled={saving !== null || !dirty} onClick={() => void persist("ciorna")}>
                {saving === "ciorna" ? <Spinner /> : <Save aria-hidden />}
                <span className="hidden sm:inline">Salvează ciorna</span>
              </Button>
              <Button size="sm" disabled={saving !== null} onClick={() => void persist("publicat")}>
                {saving === "publicat" ? <Spinner /> : <Send aria-hidden />}
                Publică
              </Button>
            </>
          )}
        </div>
      </div>

      <div className={cn("grid gap-5", !preview && "xl:grid-cols-[230px_minmax(0,1fr)_320px]")}>
        {!preview && wide ? (
          <aside className="xl:sticky xl:top-32 xl:max-h-[calc(100vh-9rem)] xl:self-start xl:overflow-y-auto">
            <BlockPalette onAdd={addFromPalette} />
          </aside>
        ) : null}

        <div className="min-w-0" onClick={(e) => e.target === e.currentTarget && state.select(null)}>
          <PageCanvas
            title={meta.title}
            blocks={state.blocks}
            images={state.images}
            selectedId={state.selectedId}
            device={device}
            preview={preview}
            actions={{ onSelect: state.select, onMove: state.move, onDuplicate: state.duplicate, onRemove: state.remove }}
          />
        </div>

        {!preview && wide ? (
          <aside className="space-y-4 xl:sticky xl:top-32 xl:max-h-[calc(100vh-9rem)] xl:self-start xl:overflow-y-auto">
            {state.selected ? (
              <button
                type="button"
                onClick={() => state.select(null)}
                className="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
              >
                ← Setările paginii
              </button>
            ) : null}
            <div className="rounded-2xl border bg-card p-4">{inspector}</div>
            {!state.selected ? <PageDanger page={page} onReset={onReset} onDeleted={() => void navigate({ to: "/admin/pagini" })} remove={remove} /> : null}
          </aside>
        ) : null}
      </div>

      {!wide && !preview ? (
        <div className="mt-5 space-y-4 rounded-2xl border bg-card p-4">
          {state.selected ? null : inspector}
          {!state.selected ? <PageDanger page={page} onReset={onReset} onDeleted={() => void navigate({ to: "/admin/pagini" })} remove={remove} /> : null}
        </div>
      ) : null}

      <Sheet open={!wide && state.selected !== null} onOpenChange={(o) => !o && state.select(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Setări bloc</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">{state.selected ? inspector : null}</div>
        </SheetContent>
      </Sheet>

      <Sheet open={!wide && paletteOpen} onOpenChange={setPaletteOpen}>
        <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Adaugă un bloc</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">
            <BlockPalette onAdd={addFromPalette} />
          </div>
        </SheetContent>
      </Sheet>

      <DragOverlay dropAnimation={null}>{dragging ? <PaletteGhost type={dragging} /> : null}</DragOverlay>
    </DndContext>
  );
}

/** Delete for custom pages; built-in pages can only go back to their original content. */
function PageDanger({ onReset, ...props }: Parameters<typeof DeletePage>[0] & { onReset: () => void }) {
  return props.page.systemKey ? <ResetPage page={props.page} onReset={onReset} /> : <DeletePage {...props} />;
}

function ResetPage({ page, onReset }: { page: EditablePage; onReset: () => void }) {
  const reset = useMutation(api.admin.pages.resetSystem);
  return (
    <ConfirmAction
      trigger={
        <Button variant="ghost" className="w-full text-destructive">
          <History aria-hidden />
          Revino la conținutul original
        </Button>
      }
      title="Revii la conținutul original?"
      description="Pagina revine la textele și secțiunile de la început, cu traducerea lor. Modificările tale și imaginile încărcate se pierd."
      confirmLabel="Revino"
      onConfirm={async () => {
        try {
          await reset({ id: page._id });
          onReset();
          toast.success("Pagina a revenit la conținutul original.");
        } catch (error) {
          toast.error(errorMessage(error, "Pagina nu a putut fi resetată."));
        }
      }}
    />
  );
}

function DeletePage({
  page,
  remove,
  onDeleted,
}: {
  page: EditablePage;
  remove: ReturnType<typeof useMutation<typeof api.admin.pages.remove>>;
  onDeleted: () => void;
}) {
  return (
    <ConfirmAction
      trigger={
        <Button variant="ghost" className="w-full text-destructive">
          <Trash2 aria-hidden />
          Șterge pagina
        </Button>
      }
      title="Ștergi pagina?"
      description={`„${page.title}” se șterge definitiv, cu imaginile și traducerea ei.`}
      confirmLabel="Șterge"
      onConfirm={async () => {
        try {
          await remove({ id: page._id });
          onDeleted();
        } catch (error) {
          toast.error(errorMessage(error, "Pagina nu a putut fi ștearsă."));
        }
      }}
    />
  );
}

function Page() {
  const { pageId } = Route.useParams();
  const page = useQuery(api.admin.pages.get, { id: pageId });
  // Bumped after a reset so the editor reloads the original content.
  const [version, setVersion] = useState(0);

  return (
    <div className="mx-auto max-w-[1500px]">
      <AdminHeader title={page?.title ?? "Pagină"} back={<BackLink to="/admin/pagini" label="Pagini" />} />
      {page === undefined ? (
        <div className="grid gap-5 xl:grid-cols-[230px_1fr_320px]">
          <Skeleton className="hidden h-[520px] rounded-2xl xl:block" />
          <Skeleton className="h-[620px] w-full rounded-2xl" />
          <Skeleton className="hidden h-80 rounded-2xl xl:block" />
        </div>
      ) : page === null ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileX />
            </EmptyMedia>
            <EmptyTitle>Pagina nu există</EmptyTitle>
            <EmptyDescription>Poate a fost ștearsă.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button render={<Link to="/admin/pagini" />} nativeButton={false}>
              Înapoi la pagini
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        // Editor state is seeded once from the saved page.
        <Editor key={`${page._id}:${version}`} page={page} onReset={() => setVersion((n) => n + 1)} />
      )}
    </div>
  );
}

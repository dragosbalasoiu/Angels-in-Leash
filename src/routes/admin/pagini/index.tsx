import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { ChevronRight, House, LayoutTemplate, Menu, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { SYSTEM_PAGES, SYSTEM_PAGE_KEYS, type SystemPageKey } from "@/convex/shared/systemPages.ts";
import AdminHeader from "@/components/admin/admin-header.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";

export const Route = createFileRoute("/admin/pagini/")({
  head: () => ({ meta: [{ title: "Pagini" }] }),
  component: Page,
});

const dateFmt = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", year: "numeric" });

function NewPageDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const create = useMutation(api.admin.pages.create);
  const navigate = Route.useNavigate();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!title.trim()) return;
    setBusy(true);
    try {
      const id = await create({ title });
      await navigate({ to: "/admin/pagini/$pageId", params: { pageId: id } });
    } catch (error) {
      toast.error(errorMessage(error, "Pagina nu a putut fi creată."));
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pagină nouă</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Viața la canisă" maxLength={120} />
          <Button type="submit" className="w-full" disabled={busy || !title.trim()}>
            {busy ? <Spinner /> : null}
            Deschide editorul
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SitePages({ edited }: { edited: Set<SystemPageKey> }) {
  const open = useMutation(api.admin.pages.openSystem);
  const navigate = Route.useNavigate();
  const [busy, setBusy] = useState<SystemPageKey | null>(null);

  const go = async (key: SystemPageKey) => {
    setBusy(key);
    try {
      const id = await open({ key });
      await navigate({ to: "/admin/pagini/$pageId", params: { pageId: id } });
    } catch (error) {
      toast.error(errorMessage(error, "Pagina nu a putut fi deschisă."));
      setBusy(null);
    }
  };

  return (
    <section className="space-y-3">
      <h2 className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">Paginile site-ului</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {SYSTEM_PAGE_KEYS.map((key) => {
          const def = SYSTEM_PAGES[key];
          return (
            <li key={key}>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void go(key)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border bg-card p-4 text-left transition-colors hover:bg-muted/50 disabled:cursor-wait"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <House className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 space-y-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{def.title.ro}</span>
                    {edited.has(key) ? <StatusBadge tone="info">Modificată</StatusBadge> : null}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    <span className="font-mono">{def.path}</span> · {def.hint}
                  </span>
                </span>
                {busy === key ? <Spinner /> : <ChevronRight className="size-4 text-muted-foreground" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Page() {
  const pages = useQuery(api.admin.pages.list);
  const custom = pages?.filter((p) => p.systemKey === null);
  const edited = new Set(pages?.flatMap((p) => (p.systemKey ? [p.systemKey] : [])) ?? []);
  const [open, setOpen] = useState(false);

  const addButton = (
    <Button onClick={() => setOpen(true)}>
      <Plus aria-hidden />
      Pagină nouă
    </Button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Pagini"
        description="Modifică paginile site-ului sau construiește altele noi din blocuri. Textele se traduc automat în engleză."
        actions={addButton}
      />
      <div className="space-y-10">
      <SitePages edited={edited} />
      <section className="space-y-3">
      <h2 className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">Pagini noi</h2>
      {custom === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : custom.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LayoutTemplate />
            </EmptyMedia>
            <EmptyTitle>Nicio pagină încă</EmptyTitle>
            <EmptyDescription>Pagina apare pe site doar după ce o publici.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{addButton}</EmptyContent>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {custom.map((p) => (
            <li key={p._id}>
              <Link
                to="/admin/pagini/$pageId"
                params={{ pageId: p._id }}
                className="flex cursor-pointer items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:bg-muted/50"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <LayoutTemplate className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-semibold">{p.title}</h2>
                    <StatusBadge tone={p.status === "publicat" ? "ok" : "neutral"}>
                      {p.status === "publicat" ? "Publicată" : "Ciornă"}
                    </StatusBadge>
                    {p.showInNav ? (
                      <StatusBadge tone="info">
                        <Menu className="size-3" aria-hidden />
                        În meniu
                      </StatusBadge>
                    ) : null}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    /p/{p.slug} · {p.blockCount} {p.blockCount === 1 ? "bloc" : "blocuri"} · modificată {dateFmt.format(new Date(p.updatedAt))}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      </section>
      </div>
      <NewPageDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

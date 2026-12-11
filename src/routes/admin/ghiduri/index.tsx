import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { BookOpen, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import AdminHeader from "@/components/admin/admin-header.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";

export const Route = createFileRoute("/admin/ghiduri/")({
  head: () => ({ meta: [{ title: "Ghiduri" }] }),
  component: Page,
});

const dateFmt = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", year: "numeric" });

function NewGuideDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const create = useMutation(api.admin.blog.create);
  const navigate = Route.useNavigate();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!title.trim()) return;
    setBusy(true);
    try {
      const id = await create({ title });
      await navigate({ to: "/admin/ghiduri/$postId", params: { postId: id } });
    } catch (error) {
      toast.error(errorMessage(error, "Ghidul nu a putut fi creat."));
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ghid nou</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Caracter și temperament" maxLength={200} />
          <Button type="submit" className="w-full" disabled={busy || !title.trim()}>
            {busy ? <Spinner /> : null}
            Începe să scrii
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Page() {
  const posts = useQuery(api.admin.blog.list);
  const seedGuides = useMutation(api.admin.blog.seedBreedGuides);
  const [open, setOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const published = posts?.filter((p) => p.status === "publicat").length ?? 0;

  const generateDrafts = async () => {
    setSeeding(true);
    try {
      const res = await seedGuides({});
      toast.success(
        res.created > 0
          ? `Am creat ${res.created} ghiduri draft (Caracter, Standard FCI, Preț, Îngrijire, FAQ).`
          : "Ghidurile de bază există deja.",
      );
    } catch (error) {
      toast.error(errorMessage(error, "Nu am putut genera ghidurile."));
    } finally {
      setSeeding(false);
    }
  };

  const addButton = (
    <Button onClick={() => setOpen(true)}>
      <Plus aria-hidden />
      Ghid nou
    </Button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Ghiduri"
        description={
          posts && posts.length > 0
            ? `${published} publicate, ${posts.length - published} ciorne. Se traduc automat în engleză.`
            : "Creează ghiduri despre rasă (caracter, standard FCI, preț, îngrijire, FAQ)."
        }
        actions={
          <>
            <Button variant="outline" disabled={seeding} onClick={() => void generateDrafts()}>
              {seeding ? <Spinner /> : <Sparkles aria-hidden />}
              Generează ghiduri draft
            </Button>
            {addButton}
            <Button variant="secondary" render={<Link to="/ghiduri" />} nativeButton={false}>
              Vezi ghidurile
            </Button>
          </>
        }
      />
      {posts === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpen />
            </EmptyMedia>
            <EmptyTitle>Niciun ghid încă</EmptyTitle>
            <EmptyDescription>Generează cele 5 ghiduri draft pentru rasă sau scrie unul de la zero.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" disabled={seeding} onClick={() => void generateDrafts()}>
              {seeding ? <Spinner /> : <Sparkles aria-hidden />}
              Generează ghiduri draft
            </Button>
            {addButton}
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {posts.map((p) => (
            <li key={p._id}>
              <Link
                to="/admin/ghiduri/$postId"
                params={{ postId: p._id }}
                className="flex cursor-pointer items-center gap-4 rounded-2xl border bg-card p-3 transition-colors hover:bg-muted/50"
              >
                <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                  {p.coverUrl ? (
                    <img src={p.coverUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <BookOpen className="size-6 text-muted-foreground" aria-hidden />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-semibold">{p.title}</h2>
                    <StatusBadge tone={p.status === "publicat" ? "ok" : "neutral"}>
                      {p.status === "publicat" ? "Publicat" : "Ciornă"}
                    </StatusBadge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    /ghiduri/{p.slug} · {dateFmt.format(new Date(p.publishedAt ?? p.updatedAt))}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <NewGuideDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

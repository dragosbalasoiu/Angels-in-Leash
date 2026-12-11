import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ExternalLink, FileX, Plus, Save, Send, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { slugify } from "@/convex/shared/slug.ts";
import { markdownImagesWithoutText } from "@/convex/shared/seo.ts";
import type { PostStatus } from "@/convex/shared/validators.ts";
import AdminHeader, { BackLink } from "@/components/admin/admin-header.tsx";
import SeoPanel from "@/components/admin/seo-panel.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { errorMessage } from "@/lib/format.ts";
import { fromSeoDraft, sameSeo, toSeoDraft, type SeoDraft } from "@/lib/seo-draft.ts";
import CoverPicker from "../blog/-components/cover-picker.tsx";
import PostEditor from "../blog/-components/post-editor.tsx";

export const Route = createFileRoute("/admin/ghiduri/$postId")({
  head: () => ({ meta: [{ title: "Editează ghidul" }] }),
  component: Page,
});

type Post = NonNullable<FunctionReturnType<typeof api.admin.blog.get>>;
type FaqItem = { q: string; a: string };

function GuideForm({ post }: { post: Post }) {
  const update = useMutation(api.admin.blog.update);
  const remove = useMutation(api.admin.blog.remove);
  const breeds = useQuery(api.admin.breeds.list);
  const navigate = Route.useNavigate();
  const [title, setTitle] = useState(post.title);
  const [slug, setSlug] = useState(post.slug);
  const [excerpt, setExcerpt] = useState(post.excerpt);
  const [category, setCategory] = useState(post.category ?? "");
  const [breedId, setBreedId] = useState<string>(post.breedId ?? "none");
  const [faqs, setFaqs] = useState<FaqItem[]>(post.faqs ?? []);
  const [body, setBody] = useState(post.body);
  const [saving, setSaving] = useState<PostStatus | null>(null);
  const initialSeo = toSeoDraft(post.seo, post.seoImageUrl);
  const [seo, setSeo] = useState<SeoDraft>(initialSeo);
  const siteSeo = useQuery(api.seo.site, { locale: "ro" });

  const dirty =
    title !== post.title ||
    slug !== post.slug ||
    excerpt !== post.excerpt ||
    category !== (post.category ?? "") ||
    breedId !== (post.breedId ?? "none") ||
    JSON.stringify(faqs) !== JSON.stringify(post.faqs ?? []) ||
    body.trim() !== post.body ||
    !sameSeo(seo, initialSeo);
  const isPublished = post.status === "publicat";

  const save = async (status: PostStatus) => {
    setSaving(status);
    try {
      const saved = await update({
        id: post._id,
        title,
        slug,
        excerpt,
        category: category.trim() || undefined,
        breedId: breedId === "none" ? null : (breedId as Id<"breeds">),
        faqs,
        body,
        status,
        seo: fromSeoDraft(seo),
      });
      setSlug(saved);
      toast.success(
        status === "publicat" && !isPublished
          ? "Ghidul a fost publicat."
          : status === "ciorna" && isPublished
            ? "Ghidul a fost retras de pe site."
            : "Modificările au fost salvate.",
      );
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-6">
        <Input
          aria-label="Titlu"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          className="h-auto border-0 bg-transparent px-0 py-1 text-2xl font-semibold tracking-tight shadow-none focus-visible:ring-0 sm:text-3xl dark:bg-transparent"
          placeholder="Titlul ghidului"
        />
        <PostEditor initial={post.body} onChange={setBody} />

        <section className="space-y-4 rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Întrebări frecvente (FAQ)</h2>
              <p className="text-xs text-muted-foreground">Apar la finalul ghidului și ca date structurate FAQPage în Google.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => setFaqs([...faqs, { q: "", a: "" }])}>
              <Plus aria-hidden />
              Adaugă întrebare
            </Button>
          </div>
          {faqs.length > 0 ? (
            <div className="space-y-3">
              {faqs.map((item, i) => (
                <div key={i} className="space-y-2 rounded-xl border p-3">
                  <Input
                    value={item.q}
                    onChange={(e) => setFaqs(faqs.map((x, idx) => (idx === i ? { ...x, q: e.target.value } : x)))}
                    placeholder={`Întrebarea ${i + 1}`}
                  />
                  <Textarea
                    rows={2}
                    value={item.a}
                    onChange={(e) => setFaqs(faqs.map((x, idx) => (idx === i ? { ...x, a: e.target.value } : x)))}
                    placeholder="Răspunsul..."
                  />
                  <button
                    type="button"
                    onClick={() => setFaqs(faqs.filter((_, idx) => idx !== i))}
                    className="text-xs text-destructive hover:underline"
                  >
                    Șterge întrebarea
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      </div>

      <aside className="space-y-5 lg:sticky lg:top-4 lg:self-start">
        <div className="space-y-3 rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <StatusBadge tone={isPublished ? "ok" : "neutral"}>{isPublished ? "Publicat" : "Ciornă"}</StatusBadge>
            {dirty ? <span className="text-xs text-muted-foreground">Modificări nesalvate</span> : null}
          </div>
          {isPublished ? (
            <>
              <Button className="w-full" disabled={saving !== null || !dirty} onClick={() => void save("publicat")}>
                {saving === "publicat" ? <Spinner /> : <Save aria-hidden />}
                Salvează
              </Button>
              <Button variant="secondary" className="w-full" disabled={saving !== null} onClick={() => void save("ciorna")}>
                {saving === "ciorna" ? <Spinner /> : <Undo2 aria-hidden />}
                Retrage de pe site
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                render={<Link to="/ghiduri/$slug" params={{ slug: post.slug }} target="_blank" />}
                nativeButton={false}
              >
                <ExternalLink aria-hidden />
                Vezi pe site
              </Button>
            </>
          ) : (
            <>
              <Button className="w-full" disabled={saving !== null} onClick={() => void save("publicat")}>
                {saving === "publicat" ? <Spinner /> : <Send aria-hidden />}
                Publică
              </Button>
              <Button variant="secondary" className="w-full" disabled={saving !== null || !dirty} onClick={() => void save("ciorna")}>
                {saving === "ciorna" ? <Spinner /> : <Save aria-hidden />}
                Salvează ciorna
              </Button>
            </>
          )}
        </div>

        <div className="space-y-4 rounded-2xl border bg-card p-4">
          <CoverPicker postId={post._id} url={post.coverUrl} />
          <Field>
            <FieldLabel htmlFor="category">Categorie</FieldLabel>
            <Input
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Despre rasă / Îngrijire / FAQ"
            />
          </Field>
          {breeds && breeds.breeds.length > 0 ? (
            <Field>
              <FieldLabel>Rasă asociată</FieldLabel>
              <Select value={breedId} onValueChange={(v) => setBreedId(v ?? "none")}>
                <SelectTrigger>
                  <SelectValue placeholder="Fără rasă" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">General</SelectItem>
                  {breeds.breeds.map((b) => (
                    <SelectItem key={b._id} value={b._id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="excerpt">Rezumat</FieldLabel>
            <Textarea
              id="excerpt"
              rows={3}
              maxLength={500}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Două fraze care apar în lista de ghiduri."
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="slug">Adresa</FieldLabel>
            <Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} onBlur={() => setSlug(slugify(slug || title))} />
            <FieldDescription className="break-all">/ghiduri/{slugify(slug || title) || "…"}</FieldDescription>
          </Field>
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <SeoPanel
            draft={seo}
            onChange={setSeo}
            pageTitle={title}
            description={seo.description || excerpt}
            onDescriptionChange={(description) => setSeo((s) => ({ ...s, description }))}
            path={`/ghiduri/${slugify(slug || title)}`}
            h1={title}
            imagesWithoutText={markdownImagesWithoutText(body)}
            titleTemplate={siteSeo?.titleTemplate ?? null}
            kennelName={siteSeo?.kennelName ?? "Canisă"}
          />
        </div>

        <ConfirmAction
          trigger={
            <Button variant="ghost" className="w-full text-destructive">
              <Trash2 aria-hidden />
              Șterge ghidul
            </Button>
          }
          title="Ștergi ghidul?"
          description={`„${post.title}” se șterge definitiv, împreună cu traducerea.`}
          confirmLabel="Șterge"
          onConfirm={async () => {
            try {
              await remove({ id: post._id });
              toast.success("Ghidul a fost șters.");
              await navigate({ to: "/admin/ghiduri" });
            } catch (error) {
              toast.error(errorMessage(error, "Ștergerea nu a reușit."));
            }
          }}
        />
      </aside>
    </div>
  );
}

function Page() {
  const { postId } = Route.useParams();
  const post = useQuery(api.admin.blog.get, { id: postId });

  return (
    <div className="mx-auto max-w-6xl">
      <AdminHeader title={post?.title ?? "Ghid"} back={<BackLink to="/admin/ghiduri" label="Ghiduri" />} />
      {post === undefined ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <Skeleton className="h-[520px] rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      ) : post === null ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileX />
            </EmptyMedia>
            <EmptyTitle>Ghidul nu a fost găsit</EmptyTitle>
            <EmptyDescription>Poate a fost șters sau linkul nu mai este valid.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button render={<Link to="/admin/ghiduri" />} nativeButton={false}>
              Înapoi la ghiduri
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <GuideForm key={post._id} post={post} />
      )}
    </div>
  );
}

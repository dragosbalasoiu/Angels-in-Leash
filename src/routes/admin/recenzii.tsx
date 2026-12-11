import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { MessageSquareQuote, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useController, useForm, type Control } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import { CheckboxField, TextAreaField, TextField } from "@/components/admin/form-fields.tsx";
import AdminHeader from "@/components/admin/admin-header.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Stars } from "@/components/reviews/review-list.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { errorMessage } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

export const Route = createFileRoute("/admin/recenzii")({
  head: () => ({ meta: [{ title: "Recenzii" }] }),
  component: Page,
});

type Review = FunctionReturnType<typeof api.admin.reviews.list>[number];

const schema = z.object({
  author: z.string().trim().min(1, "Numele este obligatoriu.").max(120),
  location: z.string().trim().max(120),
  body: z.string().trim().min(1, "Scrie textul recenziei.").max(3000),
  rating: z.number().int().min(1).max(5),
  isPublic: z.boolean(),
});
type Values = z.infer<typeof schema>;

function RatingField({ control }: { control: Control<Values> }) {
  const { field } = useController({ control, name: "rating" });
  return (
    <Field>
      <FieldLabel>Stele</FieldLabel>
      <div className="flex gap-1" role="radiogroup" aria-label="Stele">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={field.value === n}
            aria-label={`${n} ${n === 1 ? "stea" : "stele"}`}
            onClick={() => field.onChange(n)}
            className="cursor-pointer rounded-md p-1 hover:bg-muted"
          >
            <Star className={cn("size-6", n <= field.value ? "fill-chart-2 text-chart-2" : "text-muted-foreground/40")} aria-hidden />
          </button>
        ))}
      </div>
    </Field>
  );
}

function ReviewForm({ review, onDone }: { review: Review | null; onDone: () => void }) {
  const create = useMutation(api.admin.reviews.create);
  const update = useMutation(api.admin.reviews.update);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      author: review?.author ?? "",
      location: review?.location ?? "",
      body: review?.body ?? "",
      rating: review?.rating ?? 5,
      isPublic: review?.isPublic ?? true,
    },
  });

  const onSubmit = async (v: Values) => {
    const payload = { ...v, location: v.location || undefined };
    try {
      if (review) await update({ id: review._id, ...payload });
      else await create(payload);
      toast.success(review ? "Recenzia a fost salvată." : "Recenzia a fost adăugată.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    }
  };

  return (
    <form onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField control={form.control} name="author" label="Nume" placeholder="Familia Ionescu" />
          <TextField control={form.control} name="location" label="Localitate" placeholder="Sibiu" />
        </div>
        <RatingField control={form.control} />
        <TextAreaField control={form.control} name="body" label="Recenzia" rows={5} placeholder="Cățelul a crescut minunat..." />
        <CheckboxField control={form.control} name="isPublic" label="Afișează pe site" />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner /> : null}
          {review ? "Salvează" : "Adaugă recenzia"}
        </Button>
      </FieldGroup>
    </form>
  );
}

function ReviewCard({ review, onEdit }: { review: Review; onEdit: () => void }) {
  const setPublic = useMutation(api.admin.reviews.setPublic);
  const remove = useMutation(api.admin.reviews.remove);
  const toggle = async (isPublic: boolean) => {
    try {
      await setPublic({ id: review._id, isPublic });
    } catch (error) {
      toast.error(errorMessage(error, "Recenzia nu a putut fi actualizată."));
    }
  };
  return (
    <article className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-5", !review.isPublic && "opacity-75")}>
      <div className="flex items-center justify-between gap-2">
        <Stars rating={review.rating} />
        <StatusBadge tone={review.isPublic ? "ok" : "neutral"}>{review.isPublic ? "Pe site" : "Ascunsă"}</StatusBadge>
      </div>
      <blockquote className="line-clamp-6 text-sm text-pretty">{review.body}</blockquote>
      <p className="mt-auto text-sm">
        <span className="font-medium">{review.author}</span>
        {review.location ? <span className="text-muted-foreground"> · {review.location}</span> : null}
      </p>
      <div className="flex items-center justify-between gap-2 border-t pt-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Switch checked={review.isPublic} onCheckedChange={(c) => void toggle(c)} />
          Pe site
        </label>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Editează recenzia" onClick={onEdit}>
            <Pencil />
          </Button>
          <ConfirmAction
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label="Șterge recenzia" className="text-destructive">
                <Trash2 />
              </Button>
            }
            title="Ștergi recenzia?"
            description={`Recenzia de la ${review.author} se șterge definitiv.`}
            onConfirm={async () => {
              try {
                await remove({ id: review._id });
              } catch (error) {
                toast.error(errorMessage(error, "Recenzia nu a putut fi ștearsă."));
              }
            }}
          />
        </div>
      </div>
    </article>
  );
}

function Page() {
  const reviews = useQuery(api.admin.reviews.list);
  // undefined = closed, null = new review.
  const [editing, setEditing] = useState<Review | null | undefined>(undefined);
  const publicCount = reviews?.filter((r) => r.isPublic).length ?? 0;

  const addButton = (
    <Button onClick={() => setEditing(null)}>
      <Plus aria-hidden />
      Adaugă recenzie
    </Button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Recenzii"
        description={
          reviews && reviews.length > 0
            ? `${publicCount} din ${reviews.length} apar pe site.`
            : "Ce spun familiile care au luat un pui de la tine."
        }
        actions={addButton}
      />
      {reviews === undefined ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-2xl" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessageSquareQuote />
            </EmptyMedia>
            <EmptyTitle>Nicio recenzie încă</EmptyTitle>
            <EmptyDescription>Adaugă ce ți-au scris proprietarii. Le poți ascunde oricând de pe site.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{addButton}</EmptyContent>
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => (
            <ReviewCard key={r._id} review={r} onEdit={() => setEditing(r)} />
          ))}
        </div>
      )}

      <Dialog open={editing !== undefined} onOpenChange={(o) => !o && setEditing(undefined)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editează recenzia" : "Recenzie nouă"}</DialogTitle>
          </DialogHeader>
          {editing !== undefined ? (
            <ReviewForm key={editing?._id ?? "new"} review={editing} onDone={() => setEditing(undefined)} />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

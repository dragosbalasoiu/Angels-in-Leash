import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { ArrowDown, ArrowUp, Dog, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import AdminHeader from "@/components/admin/admin-header.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { errorMessage } from "@/lib/format.ts";

export const Route = createFileRoute("/admin/rase/")({
  head: () => ({ meta: [{ title: "Rase" }] }),
  component: BreedsAdminPage,
});

function NewBreedDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: (id: string) => void;
}) {
  const create = useMutation(api.admin.breeds.create);
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const id = await create({
        name: name.trim(),
        shortName: shortName.trim() || undefined,
        summary: summary.trim() || undefined,
      });
      setName("");
      setShortName("");
      setSummary("");
      onCreated(id);
    } catch (error) {
      toast.error(errorMessage(error, "Rasa nu a putut fi creată."));
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rasă nouă</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="b-name">Numele rasei</Label>
            <Input
              id="b-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex. Golden Retriever"
              maxLength={120}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-short">Nume scurt (opțional)</Label>
            <Input
              id="b-short"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              placeholder="ex. Golden"
              maxLength={60}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-summary">Descriere scurtă (opțional)</Label>
            <Textarea
              id="b-summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={3}
              maxLength={500}
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy || !name.trim()}>
            {busy ? <Spinner /> : null}
            Adaugă rasa
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BreedsAdminPage() {
  const data = useQuery(api.admin.breeds.list);
  const move = useMutation(api.admin.breeds.move);
  const remove = useMutation(api.admin.breeds.remove);
  const navigate = Route.useNavigate();
  const [open, setOpen] = useState(false);

  const count = data?.breeds.length ?? 0;
  const maxBreeds = data?.maxBreeds ?? 1;
  const canAdd = data !== undefined && count < maxBreeds;

  const addButton = (
    <Button onClick={() => setOpen(true)} disabled={!canAdd}>
      <Plus aria-hidden />
      Adaugă rasă ({count}/{maxBreeds})
    </Button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Rase"
        description={`Canisa ta poate gestiona până la ${maxBreeds} ${maxBreeds === 1 ? "rasă" : "rase"} pe pachetul curent.`}
        actions={addButton}
      />

      {data === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : data.breeds.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Dog />
            </EmptyMedia>
            <EmptyTitle>Nicio rasă configurată</EmptyTitle>
            <EmptyDescription>
              Adaugă prima rasă pentru a crea pagina ei de prezentare și a lega reproducătorii și cuiburile.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{addButton}</EmptyContent>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {data.breeds.map((b, index) => (
            <li
              key={b._id}
              className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center"
            >
              <Link
                to="/admin/rase/$breedId"
                params={{ breedId: b._id }}
                className="flex min-w-0 flex-1 items-center gap-4"
              >
                {b.coverImageUrl ? (
                  <img
                    src={b.coverImageUrl}
                    alt={b.name}
                    className="size-16 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <Dog className="size-6" aria-hidden />
                  </span>
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-semibold">{b.name}</h2>
                    {b.shortName ? <StatusBadge tone="neutral">{b.shortName}</StatusBadge> : null}
                    <StatusBadge tone={b.isPublic ? "ok" : "neutral"}>
                      {b.isPublic ? "Publică" : "Ascunsă"}
                    </StatusBadge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    /rase/{b.slug} · {b.blockCount} {b.blockCount === 1 ? "bloc" : "blocuri"}
                  </p>
                </div>
              </Link>
              <div className="flex items-center gap-1 self-end sm:self-center">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={index === 0}
                  aria-label="Mută sus"
                  onClick={() => void move({ id: b._id, direction: "up" })}
                >
                  <ArrowUp className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={index === data.breeds.length - 1}
                  aria-label="Mută jos"
                  onClick={() => void move({ id: b._id, direction: "down" })}
                >
                  <ArrowDown className="size-4" />
                </Button>
                <ConfirmAction
                  trigger={
                    <Button type="button" size="icon" variant="ghost" className="text-destructive" aria-label="Șterge">
                      <Trash2 className="size-4" />
                    </Button>
                  }
                  title={`Ștergi rasa ${b.name}?`}
                  description="Rasa poate fi ștearsă doar dacă nu are câini sau fătări asociate."
                  onConfirm={async () => {
                    try {
                      await remove({ id: b._id });
                      toast.success("Rasa a fost ștearsă.");
                    } catch (error) {
                      toast.error(errorMessage(error, "Rasa nu a putut fi ștearsă."));
                    }
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <NewBreedDialog
        open={open}
        onOpenChange={setOpen}
        onCreated={(id) => {
          setOpen(false);
          void navigate({ to: "/admin/rase/$breedId", params: { breedId: id } });
        }}
      />
    </div>
  );
}

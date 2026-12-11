import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { Dog, Plus } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import AdminHeader from "@/components/admin/admin-header.tsx";
import DogForm from "@/components/admin/dog-form.tsx";
import DogAvatar from "@/components/dog/dog-avatar.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { ageLabel } from "@/lib/format.ts";
import { DOG_STATUS_LABEL, DOG_STATUS_TONE, SEX_LABEL } from "@/lib/labels.ts";

export const Route = createFileRoute("/admin/caini/")({
  head: () => ({ meta: [{ title: "Reproducători" }] }),
  component: BreedersPage,
});

function BreedersPage() {
  const dogs = useQuery(api.admin.dogs.listBreeders);
  const navigate = Route.useNavigate();
  const [open, setOpen] = useState(false);

  const addButton = (
    <Button onClick={() => setOpen(true)}>
      <Plus aria-hidden />
      Adaugă reproducător
    </Button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Reproducători"
        description="Puii se administrează din pagina fiecărei fătări."
        actions={addButton}
      />

      {dogs === undefined ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : dogs.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Dog />
            </EmptyMedia>
            <EmptyTitle>Niciun reproducător</EmptyTitle>
            <EmptyDescription>Adaugă primul câine de reproducție al canisei.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{addButton}</EmptyContent>
        </Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {dogs.map((dog) => (
            <li key={dog._id}>
              <Link
                to="/admin/caini/$dogId"
                params={{ dogId: dog._id }}
                className="flex cursor-pointer items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
              >
                <DogAvatar url={dog.photoUrl} name={dog.name} className="size-16" />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate font-medium">{dogDisplayName(dog)}</p>
                  <p className="text-sm text-muted-foreground">
                    {SEX_LABEL[dog.sex]}
                    {dog.birthDate ? ` · ${ageLabel(dog.birthDate)}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge tone={DOG_STATUS_TONE[dog.status]}>{DOG_STATUS_LABEL[dog.status]}</StatusBadge>
                    {dog.breedName ? <StatusBadge tone="info">{dog.breedName}</StatusBadge> : null}
                    {dog.isPublic ? null : <StatusBadge tone="neutral">Ascuns pe site</StatusBadge>}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Reproducător nou</DialogTitle>
          </DialogHeader>
          <DogForm
            kind="reproducator"
            onDone={(id) => {
              setOpen(false);
              void navigate({ to: "/admin/caini/$dogId", params: { dogId: id } });
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

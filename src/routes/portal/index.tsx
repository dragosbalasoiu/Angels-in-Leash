import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Authenticated, AuthLoading, useQuery } from "convex/react";
import { CalendarClock, ChevronRight, Dog, Plus } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import DogAvatar from "@/components/dog/dog-avatar.tsx";
import PageTitle from "@/components/page-title.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { useKennel } from "@/hooks/use-kennel.ts";
import { ageLabel, formatDate, relativeDays, todayIso } from "@/lib/format.ts";
import { HEALTH_TYPE_LABEL, SEX_LABEL } from "@/lib/labels.ts";
import ExternalPetDialog from "./-components/external-pet-dialog.tsx";

export const Route = createFileRoute("/portal/")({
  head: () => ({ meta: [{ title: "Câinii mei" }] }),
  component: Page,
});

function ListSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: 2 }).map((_, i) => (
        <Skeleton key={i} className="h-36 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function MyDogs() {
  const kennel = useKennel();
  const dogs = useQuery(api.portal.dogs.list);
  const [adding, setAdding] = useState(false);
  const today = todayIso();
  if (dogs === undefined) return <ListSkeleton />;
  if (dogs.length === 0) {
    return (
      <>
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Dog />
            </EmptyMedia>
            <EmptyTitle>Niciun câine în cont încă</EmptyTitle>
            <EmptyDescription>
              Când îți preiei puiul, crescătorul îl adaugă în contul tău și aici găsești greutățile, sănătatea, pedigree-ul și
              documentele lui.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="secondary" render={<Link to="/portal/rezervari" />} nativeButton={false}>
              Vezi rezervările mele
            </Button>
          </EmptyContent>
        </Empty>
      </>
    );
  }
  const hasKennelDog = dogs.some((d) => d.kind !== "extern");
  return (
    <div className="space-y-4">
      {hasKennelDog && kennel.features.externalPets ? (
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            <Plus aria-hidden />
            Adaugă animal
          </Button>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {dogs.map((dog) => (
          <Link
            key={dog._id}
            to="/portal/caini/$dogId"
            params={{ dogId: dog._id }}
            className="group flex cursor-pointer flex-col gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/50"
          >
            <div className="flex items-center gap-4">
              <DogAvatar url={dog.photoUrl} name={dog.name} className="size-16" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate font-semibold">{dogDisplayName(dog)}</p>
                  {dog.kind === "extern" ? (
                    <StatusBadge tone="neutral">{dog.speciesBreed ?? "Animal propriu"}</StatusBadge>
                  ) : null}
                </div>
                <p className="text-sm text-muted-foreground">
                  {SEX_LABEL[dog.sex]}
                  {dog.birthDate ? ` · ${ageLabel(dog.birthDate)}` : ""}
                </p>
                {dog.microchip ? <p className="truncate font-mono text-xs text-muted-foreground">{dog.microchip}</p> : null}
              </div>
              <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </div>
            <div className="flex items-center gap-2 border-t border-dashed pt-3 text-sm">
              <CalendarClock className="size-4 shrink-0 text-primary" aria-hidden />
              {dog.nextHealth ? (
                <span className="min-w-0 truncate">
                  {HEALTH_TYPE_LABEL[dog.nextHealth.type]}: {dog.nextHealth.title} · {formatDate(dog.nextHealth.date)}
                </span>
              ) : (
                <span className="text-muted-foreground">Nimic programat</span>
              )}
              {dog.nextHealth ? (
                <StatusBadge tone={dog.nextHealth.date < today ? "alert" : "wait"} className="ml-auto shrink-0">
                  {relativeDays(dog.nextHealth.date, today)}
                </StatusBadge>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
      {adding && kennel.features.externalPets ? <ExternalPetDialog open={adding} onOpenChange={setAdding} /> : null}
    </div>
  );
}

function Page() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageTitle eyebrow="Portal proprietar" title="Câinii mei" description="Greutăți, sănătate, pedigree și documente, totul într-un loc." />
      <AuthLoading>
        <ListSkeleton />
      </AuthLoading>
      <Authenticated>
        <MyDogs />
      </Authenticated>
    </div>
  );
}

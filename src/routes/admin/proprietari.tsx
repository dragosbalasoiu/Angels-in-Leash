import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { Search, UserPlus, Users } from "lucide-react";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import type { OwnerCard as Owner } from "@/convex/admin/owners.ts";
import AdminHeader from "@/components/admin/admin-header.tsx";
import OwnerCard from "@/components/owners/owner-card.tsx";
import OwnerDialog from "@/components/owners/owner-dialog.tsx";
import OwnerReservationDialog from "@/components/owners/owner-reservation-dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";

export const Route = createFileRoute("/admin/proprietari")({
  validateSearch: z.object({ q: z.string().optional().catch(undefined) }),
  head: () => ({ meta: [{ title: "Proprietari" }] }),
  component: Page,
});

function matches(owner: Owner, term: string): boolean {
  const haystack = [owner.name, owner.email, owner.phone, owner.city, ...owner.dogs.map((d) => `${d.name} ${d.callName ?? ""}`)]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("ro");
  return haystack.includes(term);
}

function Page() {
  const { q } = Route.useSearch();
  const owners = useQuery(api.admin.owners.list);
  const litters = useQuery(api.admin.litters.list);
  const [editing, setEditing] = useState<Owner | null | undefined>(undefined);
  const [reserving, setReserving] = useState<Owner | undefined>(undefined);
  const [search, setSearch] = useState(q ?? "");
  const [litterId, setLitterId] = useState("");
  const [showEmpty, setShowEmpty] = useState(false);
  const term = search.trim().toLocaleLowerCase("ro");
  const isActiveOwner = (o: Owner) => o.dogs.length > 0 || o.confirmedReservationCount > 0;
  const activeCount = owners?.filter(isActiveOwner).length ?? 0;
  const emptyCount = (owners?.length ?? 0) - activeCount;
  const visiblePool = owners?.filter((o) => (showEmpty ? !isActiveOwner(o) : isActiveOwner(o)));
  const shown = visiblePool?.filter(
    (o) => (!litterId || o.litterIds.some((id) => id === litterId)) && (!term || matches(o, term)),
  );

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Proprietari"
        description="Familiile care au primit un pui, cu câinii și situația plăților."
        actions={
          <Button onClick={() => setEditing(null)}>
            <UserPlus aria-hidden />
            Adaugă proprietar
          </Button>
        }
      />

      {owners && owners.length > 0 ? (
        <div className="mb-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <div className="w-full max-w-sm">
            <InputGroup>
              <InputGroupAddon>
                <Search aria-hidden />
              </InputGroupAddon>
              <InputGroupInput
                aria-label="Caută proprietar"
                placeholder="Caută după nume, email, câine"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </InputGroup>
          </div>
          {litters && litters.length > 0 ? (
            <NativeSelect
              aria-label="Filtru cuib"
              value={litterId}
              onChange={(e) => setLitterId(e.target.value)}
            >
              <NativeSelectOption value="">Toate cuiburile</NativeSelectOption>
              {litters.map((l) => (
                <NativeSelectOption key={l._id} value={l._id}>
                  {l.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          ) : null}
          {emptyCount > 0 || showEmpty ? (
            <Button variant={showEmpty ? "secondary" : "outline"} size="sm" onClick={() => setShowEmpty((v) => !v)}>
              {showEmpty ? `Vezi proprietarii activi (${activeCount})` : `Arată conturile goale (${emptyCount})`}
            </Button>
          ) : null}
        </div>
      ) : null}

      {shown === undefined ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-80 w-full rounded-2xl" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Users />
            </EmptyMedia>
            <EmptyTitle>{term || litterId ? "Niciun rezultat" : "Niciun proprietar încă"}</EmptyTitle>
            <EmptyDescription>
              {term || litterId
                ? "Încearcă alt nume, email sau cuib."
                : emptyCount > 0 && !showEmpty
                  ? "Există conturi goale ascunse (fără câini sau rezervări confirmate)."
                  : "Proprietarii apar aici când arhivezi o rezervare sau îi adaugi manual."}
            </EmptyDescription>
          </EmptyHeader>
          {!term && !litterId ? (
            <EmptyContent className="flex flex-wrap justify-center gap-2">
              {emptyCount > 0 && !showEmpty ? (
                <Button size="sm" variant="outline" onClick={() => setShowEmpty(true)}>
                  Arată conturile goale ({emptyCount})
                </Button>
              ) : null}
              <Button size="sm" onClick={() => setEditing(null)}>
                Adaugă proprietar
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <>
          <p className="mb-4 text-center font-mono text-xs text-muted-foreground">{shown.length} proprietari</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((o) => (
              <OwnerCard key={o._id} owner={o} onEdit={() => setEditing(o)} onReserve={() => setReserving(o)} />
            ))}
          </div>
        </>
      )}

      <OwnerReservationDialog owner={reserving} onClose={() => setReserving(undefined)} />

      <OwnerDialog owner={editing} onClose={() => setEditing(undefined)} />
    </div>
  );
}

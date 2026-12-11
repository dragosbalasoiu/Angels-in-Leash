import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { ClipboardList } from "lucide-react";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import AdminHeader from "@/components/admin/admin-header.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import EntryCard from "@/components/waitlist/entry-card.tsx";

const viewV = z.enum(["in_asteptare", "confirmate", "arhivate"]);
type WaitlistView = z.infer<typeof viewV>;

export const Route = createFileRoute("/admin/lista-asteptare")({
  validateSearch: z.object({
    view: viewV.optional().catch(undefined),
    litter: z.string().optional().catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Rezervări" }] }),
  component: Page,
});

function matchesView(status: string, view: WaitlistView): boolean {
  if (view === "in_asteptare") return status === "in_asteptare";
  if (view === "confirmate") return status === "confirmat" || status === "alocat";
  return status === "arhivat" || status === "anulat";
}

function Page() {
  const { view = "in_asteptare", litter } = Route.useSearch();
  const navigate = Route.useNavigate();
  const filters = useQuery(api.admin.waitlist.filters);
  const litterId = filters?.litters.find((l) => l._id === litter)?._id;
  const allEntries = useQuery(api.admin.waitlist.list, filters ? { litter: litterId } : "skip");
  const entries = allEntries?.filter((e) => matchesView(e.status, view));

  const counts = allEntries
    ? {
        in_asteptare: allEntries.filter((e) => matchesView(e.status, "in_asteptare")).length,
        confirmate: allEntries.filter((e) => matchesView(e.status, "confirmate")).length,
        arhivate: allEntries.filter((e) => matchesView(e.status, "arhivate")).length,
      }
    : null;

  return (
    <div className="mx-auto max-w-4xl">
      <AdminHeader title="Rezervări" description="Cererile de pe lista de așteptare, de la cea mai nouă." />

      <div className="mb-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
        <Tabs
          value={view}
          onValueChange={(v: string) =>
            void navigate({
              search: (s) => ({ ...s, view: v === "in_asteptare" ? undefined : viewV.safeParse(v).data }),
              replace: true,
            })
          }
        >
          <TabsList>
            <TabsTrigger value="in_asteptare" className="cursor-pointer px-3">
              În așteptare{counts ? ` (${counts.in_asteptare})` : ""}
            </TabsTrigger>
            <TabsTrigger value="confirmate" className="cursor-pointer px-3">
              Confirmate & Pui alocat{counts ? ` (${counts.confirmate})` : ""}
            </TabsTrigger>
            <TabsTrigger value="arhivate" className="cursor-pointer px-3">
              Arhivate{counts ? ` (${counts.arhivate})` : ""}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <NativeSelect
          aria-label="Filtru fătare"
          value={litterId ?? ""}
          onChange={(e) => void navigate({ search: (s) => ({ ...s, litter: e.target.value || undefined }), replace: true })}
        >
          <NativeSelectOption value="">Toate fătările</NativeSelectOption>
          {filters?.litters.map((l) => (
            <NativeSelectOption key={l._id} value={l._id}>
              {l.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {entries === undefined || filters === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ClipboardList />
            </EmptyMedia>
            <EmptyTitle>Nicio rezervare</EmptyTitle>
            <EmptyDescription>
              {litterId || view !== "in_asteptare" ? "Nimic pentru filtrele alese." : "Cererile noi în așteptare apar aici."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-4">
          <p className="text-center font-mono text-xs text-muted-foreground">{entries.length} rezervări</p>
          {entries.map((e) => (
            <EntryCard key={e._id} entry={e} litters={filters.litters} />
          ))}
        </div>
      )}
    </div>
  );
}

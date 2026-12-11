import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { CalendarHeart, HeartHandshake } from "lucide-react";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import { addDays } from "@/convex/shared/weights.ts";
import AdminHeader from "@/components/admin/admin-header.tsx";
import DogAvatar from "@/components/dog/dog-avatar.tsx";
import ExternalPedigrees from "@/components/pedigree/external-pedigrees.tsx";
import MatingPlanner from "@/components/pedigree/mating-planner.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { formatDate, relativeDays, todayIso } from "@/lib/format.ts";

const TAB_VALUES = ["femele", "monte", "planificator", "externi"] as const;

export const Route = createFileRoute("/admin/monte")({
  validateSearch: z.object({
    tab: z.enum(TAB_VALUES).optional().catch(undefined),
    mascul: z.string().optional().catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Monte" }] }),
  component: MatingsPage,
});

const TABS = [
  { value: "femele", label: "Femele" },
  { value: "monte", label: "Registru monte" },
  { value: "planificator", label: "Planificator COI" },
  { value: "externi", label: "Pedigree câini externi" },
] as const;

function MatingsPage() {
  const { tab = "femele" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader title="Monte" description="Călduri, monte și planificarea împerecherilor." />
      <Tabs
        value={tab}
        onValueChange={(value: string) => {
          const next = TAB_VALUES.find((t) => t === value);
          void navigate({ search: (prev) => ({ ...prev, tab: next }), replace: true });
        }}
      >
        <TabsList className="mx-auto flex h-auto w-full max-w-full flex-wrap justify-center">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="flex-none cursor-pointer px-3">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="femele" className="pt-4">
          <FemalesOverview />
        </TabsContent>
        <TabsContent value="monte" className="pt-4">
          <MatingRegister />
        </TabsContent>
        <TabsContent value="planificator" className="space-y-3 pt-4">
          <p className="text-center text-sm text-muted-foreground">
            COI-ul se calculează din pedigree-urile manuale și din părinții legați în fișe. Nu se salvează.
          </p>
          <MatingPlanner />
        </TabsContent>
        <TabsContent value="externi" className="space-y-3 pt-4">
          <p className="text-center text-sm text-muted-foreground">
            Pedigree-ul unui mascul sau al unei femele din afara canisei, folosit când apare ca părinte extern.
          </p>
          <ExternalPedigrees />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function FemalesOverview() {
  const rows = useQuery(api.admin.heat.overview);
  const today = todayIso();

  if (rows === undefined) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-36 rounded-2xl" />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarHeart />
          </EmptyMedia>
          <EmptyTitle>Nicio femelă reproducătoare</EmptyTitle>
          <EmptyDescription>Adaugă femelele în Reproducători ca să le urmărești căldurile.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {rows.map((f) => {
        const next = f.summary.next[0];
        const soon = next ? next >= today && next <= addDays(today, 30) : false;
        const late = next ? next < today : false;
        return (
          <li key={f._id}>
            <Link
              to="/admin/caini/$dogId"
              params={{ dogId: f._id }}
              search={{ tab: "calduri" }}
              className="flex h-full cursor-pointer gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
            >
              <DogAvatar url={f.photoUrl} name={f.name} className="size-14" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-semibold">{dogDisplayName(f)}</span>
                  {f.status !== "activ" ? <StatusBadge tone="neutral">Retrasă</StatusBadge> : null}
                  {soon ? <StatusBadge tone="wait">În curând</StatusBadge> : null}
                  {late ? <StatusBadge tone="alert">Estimare depășită</StatusBadge> : null}
                </div>
                <dl className="space-y-0.5 text-sm">
                  <Row label="Ultimele" value={f.summary.last ? formatDate(f.summary.last) : "—"} />
                  <Row label="Interval" value={`${f.summary.interval} zile${f.summary.source === "own" ? "" : f.summary.source === "dam" ? " (mama)" : " (implicit)"}`} />
                  <Row label="Următoarele" value={next ? `${formatDate(next)} · ${relativeDays(next, today)}` : "—"} strong />
                </dl>
                <p className="text-xs text-muted-foreground">
                  {f.cycleCount} {f.cycleCount === 1 ? "ciclu înregistrat" : "cicluri înregistrate"}
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={strong ? "text-right font-medium" : "text-right"}>{value}</dd>
    </div>
  );
}

function MatingRegister() {
  const rows = useQuery(api.admin.heat.matings);
  const { mascul = "" } = Route.useSearch();
  const navigate = Route.useNavigate();

  if (rows === undefined) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }
  const sires = [...new Set(rows.map((r) => r.sireLabel).filter((s): s is string => Boolean(s)))].sort((a, b) => a.localeCompare(b, "ro"));
  const visible = mascul ? rows.filter((r) => r.sireLabel === mascul) : rows;

  return (
    <div className="space-y-4">
      {sires.length > 0 ? (
        <div className="flex justify-center sm:justify-end">
          <NativeSelect
            aria-label="Filtru mascul"
            className="w-full sm:w-64"
            value={mascul}
            onChange={(e) => void navigate({ search: (prev) => ({ ...prev, mascul: e.target.value || undefined }), replace: true })}
          >
            <NativeSelectOption value="">Toți masculii</NativeSelectOption>
            {sires.map((s) => (
              <NativeSelectOption key={s} value={s}>
                {s}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HeartHandshake />
            </EmptyMedia>
            <EmptyTitle>Nicio montă înregistrată</EmptyTitle>
            <EmptyDescription>Bifează „A fost montată” pe un ciclu de călduri din fișa femelei.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {/* Table on wide screens, cards on mobile. */}
          <div className="hidden overflow-hidden rounded-2xl border bg-card md:block">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Femelă</th>
                  <th className="px-4 py-2 font-medium">Mascul</th>
                  <th className="px-4 py-2 font-medium">Monte</th>
                  <th className="px-4 py-2 font-medium">Ovulație</th>
                  <th className="px-4 py-2 font-medium">Rezultat</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {visible.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-2.5">
                      <DamLink row={r} />
                    </td>
                    <td className="px-4 py-2.5">{r.sireLabel ?? <span className="text-muted-foreground">Nespecificat</span>}</td>
                    <td className="px-4 py-2.5">{r.matingDates.map((d) => formatDate(d)).join(", ") || "—"}</td>
                    <td className="px-4 py-2.5">{r.ovulationDate ? formatDate(r.ovulationDate) : "—"}</td>
                    <td className="px-4 py-2.5">
                      <Outcome row={r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-2 md:hidden">
            {visible.map((r) => (
              <li key={r._id} className="space-y-1 rounded-2xl border bg-card p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <DamLink row={r} />
                  <Outcome row={r} />
                </div>
                <p className="text-muted-foreground">× {r.sireLabel ?? "mascul nespecificat"}</p>
                <p>Monte: {r.matingDates.map((d) => formatDate(d)).join(", ") || "—"}</p>
                {r.ovulationDate ? <p className="text-muted-foreground">Ovulație {formatDate(r.ovulationDate)}</p> : null}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

type MatingRow = FunctionReturnType<typeof api.admin.heat.matings>[number];

function DamLink({ row }: { row: MatingRow }) {
  if (!row.dam) return <span className="text-muted-foreground">Femelă ștearsă</span>;
  return (
    <Link
      to="/admin/caini/$dogId"
      params={{ dogId: row.dam._id }}
      search={{ tab: "calduri" }}
      className="cursor-pointer font-medium hover:text-primary hover:underline"
    >
      {dogDisplayName(row.dam)}
    </Link>
  );
}

function Outcome({ row }: { row: MatingRow }) {
  if (row.litter) {
    return (
      <Link to="/admin/fatari/$litterId" params={{ litterId: row.litter._id }} className="cursor-pointer">
        <StatusBadge tone="ok">Fătarea {row.litter.name}</StatusBadge>
      </Link>
    );
  }
  if (row.dueDate) {
    const past = row.dueDate < todayIso();
    return <StatusBadge tone={past ? "neutral" : "wait"}>{past ? "Fără fătare" : `Estimată ${formatDate(row.dueDate)}`}</StatusBadge>;
  }
  return <StatusBadge tone="neutral">—</StatusBadge>;
}

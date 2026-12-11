import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { Plus } from "lucide-react";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import AdminHeader from "@/components/admin/admin-header.tsx";
import EntryDialog, { type EntryDraft } from "@/components/finance/entry-dialog.tsx";
import Ledger from "@/components/finance/ledger.tsx";
import LitterProfit from "@/components/finance/litter-profit.tsx";
import ReservationBalances from "@/components/finance/reservation-balances.tsx";
import { Button } from "@/components/ui/button.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { formatLei } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

const tabV = z.enum(["solduri", "registru", "fatari"]);
const typeV = z.enum(["incasare", "cheltuiala"]);
// Special value of the litter filter: entries with no litter attached.
const GENERAL_LITTER = "generale";

export const Route = createFileRoute("/admin/finante")({
  validateSearch: z.object({
    tab: tabV.optional().catch(undefined),
    type: typeV.optional().catch(undefined),
    litter: z.string().optional().catch(undefined),
    year: z.string().regex(/^\d{4}$/).optional().catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Finanțe" }] }),
  component: Page,
});

function Totals({ income, expenses, profit }: { income: number; expenses: number; profit: number }) {
  const cells = [
    { label: "Încasări", value: formatLei(income), tone: "text-primary" },
    { label: "Cheltuieli", value: formatLei(expenses), tone: "text-foreground" },
    { label: "Profit", value: `${profit < 0 ? "−" : ""}${formatLei(Math.abs(profit))}`, tone: profit < 0 ? "text-destructive" : "text-primary" },
  ];
  return (
    <dl className="mb-6 grid grid-cols-3 divide-x rounded-2xl border bg-card">
      {cells.map((c) => (
        <div key={c.label} className="min-w-0 px-1 py-3 text-center sm:p-4">
          <dt className="text-xs text-muted-foreground">{c.label}</dt>
          <dd className={cn("truncate font-mono text-sm font-medium sm:text-2xl", c.tone)}>{c.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Filters({ years, litters }: { years: string[]; litters: { _id: string; name: string }[] }) {
  const { tab, type, litter, year } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <div className="mb-4 flex flex-wrap justify-center gap-2">
      <NativeSelect
        aria-label="An"
        value={year ?? ""}
        onChange={(e) => void navigate({ search: (s) => ({ ...s, year: e.target.value || undefined }), replace: true })}
      >
        <NativeSelectOption value="">Toți anii</NativeSelectOption>
        {years.map((y) => (
          <NativeSelectOption key={y} value={y}>
            {y}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {tab === "registru" ? (
        <>
          <NativeSelect
            aria-label="Tip"
            value={type ?? ""}
            onChange={(e) => void navigate({ search: (s) => ({ ...s, type: typeV.safeParse(e.target.value).data }), replace: true })}
          >
            <NativeSelectOption value="">Încasări și cheltuieli</NativeSelectOption>
            <NativeSelectOption value="incasare">Doar încasări</NativeSelectOption>
            <NativeSelectOption value="cheltuiala">Doar cheltuieli</NativeSelectOption>
          </NativeSelect>
          <NativeSelect
            aria-label="Fătare"
            value={litter ?? ""}
            onChange={(e) => void navigate({ search: (s) => ({ ...s, litter: e.target.value || undefined }), replace: true })}
          >
            <NativeSelectOption value="">Toate fătările</NativeSelectOption>
            <NativeSelectOption value={GENERAL_LITTER}>Doar cheltuieli generale</NativeSelectOption>
            {litters.map((l) => (
              <NativeSelectOption key={l._id} value={l._id}>
                {l.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </>
      ) : null}
    </div>
  );
}

function Page() {
  const { tab = "solduri", type, litter, year } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [draft, setDraft] = useState<EntryDraft | null>(null);

  const options = useQuery(api.admin.finance.formOptions);
  const litterId = options?.litters.find((l) => l._id === litter)?._id;
  const generalOnly = litter === GENERAL_LITTER;
  const ledgerFilters = tab === "registru" ? { type, litter: litterId, generalOnly: generalOnly || undefined } : {};
  const overview = useQuery(api.admin.finance.overview, options ? { year, ...ledgerFilters } : "skip");
  const reservations = useQuery(api.admin.finance.reservations, tab === "solduri" ? {} : "skip");

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Finanțe"
        description="Cât s-a convenit, cât s-a plătit și ce a rămas, plus profitul fiecărei fătări."
        actions={
          <>
            <Button onClick={() => setDraft({ type: "incasare" })}>
              <Plus aria-hidden />
              Încasare
            </Button>
            <Button variant="secondary" onClick={() => setDraft({ type: "cheltuiala" })}>
              <Plus aria-hidden />
              Cheltuială
            </Button>
          </>
        }
      />

      {overview ? <Totals {...overview.totals} /> : <Skeleton className="mb-6 h-20 w-full rounded-2xl" />}

      <Tabs
        value={tab}
        onValueChange={(v: string) => void navigate({ search: (s) => ({ ...s, tab: tabV.safeParse(v).data }), replace: true })}
      >
        <TabsList className="mx-auto">
          <TabsTrigger value="solduri" className="cursor-pointer px-4">
            Solduri
          </TabsTrigger>
          <TabsTrigger value="registru" className="cursor-pointer px-4">
            Registru
          </TabsTrigger>
          <TabsTrigger value="fatari" className="cursor-pointer px-4">
            Pe fătări
          </TabsTrigger>
        </TabsList>

        <div className="pt-4">
          <Filters years={overview?.years ?? []} litters={options?.litters ?? []} />
        </div>

        <TabsContent value="solduri" className="mx-auto w-full min-w-0 max-w-3xl">
          {reservations === undefined ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-52 w-full rounded-2xl" />
              ))}
            </div>
          ) : (
            <ReservationBalances rows={reservations} onPay={setDraft} />
          )}
        </TabsContent>
        <TabsContent value="registru" className="mx-auto w-full min-w-0 max-w-3xl">
          {overview === undefined ? (
            <Skeleton className="h-96 w-full rounded-2xl" />
          ) : (
            <Ledger overview={overview} filtered={Boolean(type || litterId || generalOnly || year)} onEdit={setDraft} />
          )}
        </TabsContent>
        <TabsContent value="fatari" className="w-full min-w-0">
          {overview === undefined ? (
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 w-full rounded-2xl" />
              ))}
            </div>
          ) : (
            <LitterProfit overview={overview} />
          )}
        </TabsContent>
      </Tabs>

      <EntryDialog draft={draft} onClose={() => setDraft(null)} />
    </div>
  );
}

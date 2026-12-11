import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { CalendarDays, Download, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { dayOfLife } from "@/convex/shared/weights.ts";
import ConfirmAction from "@/components/confirm-action.tsx";
import CollarDot from "@/components/dog/collar-dot.tsx";
import { Button } from "@/components/ui/button.tsx";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { errorMessage, formatDate } from "@/lib/format.ts";
import { weightsToCsv } from "@/lib/weight-import.ts";
import CsvImportDialog from "./csv-import-dialog.tsx";
import MoveDayDialog from "./move-day-dialog.tsx";
import type { LitterDetail } from "./types.ts";
import WeighInDialog from "./weigh-in-dialog.tsx";

const FALLBACK_COLORS = ["#2f6fe0", "#d93636", "#2f9e57", "#f2c200", "#8a4fd6", "#f07aae", "#f08a24", "#3a8f8a"];

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function WeightsTab({ litter }: { litter: LitterDetail }) {
  const logs = useQuery(api.admin.weights.litterLogs, { litterId: litter._id });
  const removeLogs = useMutation(api.admin.weights.removeLitterLogs);
  const [weighDate, setWeighDate] = useState<string | "new" | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const table = useMemo(() => {
    if (!logs) return null;
    const dates = [...new Set(logs.map((l) => l.date))].sort();
    const byKey = new Map(logs.map((l) => [`${l.dog}|${l.date}`, l.weightG]));
    return dates.map((date) => ({
      date,
      weights: litter.puppies.map((p) => byKey.get(`${p._id}|${date}`) ?? null),
    }));
  }, [logs, litter.puppies]);

  if (logs === undefined || table === null) return <Skeleton className="h-72 w-full" />;

  const keyOf = (id: Id<"dogs">) => `p${litter.puppies.findIndex((p) => p._id === id)}`;
  const config: ChartConfig = Object.fromEntries(
    litter.puppies.map((p, i) => [
      keyOf(p._id),
      { label: p.callName ?? p.name, color: p.collar?.hex ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length] },
    ]),
  );
  const chartData = table.map((row) => ({
    day: litter.birthDate ? dayOfLife(litter.birthDate, row.date) : Date.parse(`${row.date}T00:00:00Z`),
    ...Object.fromEntries(row.weights.map((w, i) => [`p${i}`, w ?? undefined])),
  }));

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (error) {
      toast.error(errorMessage(error, "Operația nu a reușit."));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-center gap-2 sm:justify-end">
        <Button onClick={() => setWeighDate("new")} disabled={litter.puppies.length === 0}>
          <Plus aria-hidden />
          Cântărire nouă
        </Button>
        <Button variant="secondary" onClick={() => setImporting(true)}>
          <Upload aria-hidden />
          Import CSV
        </Button>
        <Button
          variant="secondary"
          disabled={table.length === 0}
          onClick={() => download(`greutati-${litter.name.replace(/\s+/g, "")}.csv`, weightsToCsv(litter.puppies.map((p) => p.callName ?? p.name), table))}
        >
          <Download aria-hidden />
          Export CSV
        </Button>
        {table.length > 0 ? (
          <ConfirmAction
            trigger={
              <Button variant="ghost" className="text-destructive">
                <Trash2 aria-hidden />
                Șterge toate
              </Button>
            }
            title="Ștergi toate cântăririle fătării?"
            description={`Se șterg ${logs.length} cântăriri din ${table.length} zile, pentru toți puii.`}
            confirmLabel="Șterge toate"
            onConfirm={() => run(() => removeLogs({ litterId: litter._id }))}
          />
        ) : null}
      </div>

      {table.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nicio cântărire. Adaugă una pentru toți puii sau importă un fișier CSV.
        </p>
      ) : (
        <>
          {table.length > 1 ? (
            <div className="rounded-2xl border bg-card p-4">
              <ChartContainer config={config} className="aspect-auto h-72 w-full">
                <LineChart data={chartData} margin={{ left: 4, right: 12, top: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" type="number" scale="linear" domain={["dataMin", "dataMax"]} tickLine={false} axisLine={false} tickFormatter={(d: number) => (litter.birthDate ? `z${d}` : formatDate(new Date(d).toISOString().slice(0, 10)))} />
                  <YAxis tickLine={false} axisLine={false} width={64} tickFormatter={(v: number) => `${v} g`} />
                  <ChartTooltip content={<ChartTooltipContent labelFormatter={(d) => (typeof d === "number" ? `Ziua ${d}` : String(d))} />} />
                  <ChartLegend content={<ChartLegendContent className="flex-wrap" />} />
                  {litter.puppies.map((p) => (
                    <Line key={p._id} dataKey={keyOf(p._id)} type="monotone" stroke={`var(--color-${keyOf(p._id)})`} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
                  ))}
                </LineChart>
              </ChartContainer>
            </div>
          ) : null}

          {/* Desktop: one column per puppy. Mobile: one card per day. */}
          <div className="hidden overflow-hidden rounded-2xl border bg-card md:block">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Data</th>
                  {litter.puppies.map((p) => (
                    <th key={p._id} className="px-2 py-2 text-right font-medium">
                      <span className="inline-flex items-center gap-1">
                        {p.collar ? <CollarDot hex={p.collar.hex} label={p.collar.label} /> : null}
                        {p.callName ?? p.name}
                      </span>
                    </th>
                  ))}
                  <th className="w-24" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {[...table].reverse().map((row) => (
                  <tr key={row.date}>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {formatDate(row.date)}
                      {litter.birthDate ? <span className="block text-xs text-muted-foreground">ziua {dayOfLife(litter.birthDate, row.date)}</span> : null}
                    </td>
                    {row.weights.map((w, i) => (
                      <td key={i} className="px-2 py-2 text-right font-mono">
                        {w ?? <span className="text-muted-foreground">–</span>}
                      </td>
                    ))}
                    <td className="px-2 py-2 text-right">
                      <DayActions date={row.date} onEdit={() => setWeighDate(row.date)} onMove={() => setMoving(row.date)} onDelete={() => run(() => removeLogs({ litterId: litter._id, date: row.date }))} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden">
            {[...table].reverse().map((row) => (
              <li key={row.date} className="rounded-2xl border bg-card p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    {formatDate(row.date)}
                    {litter.birthDate ? <span className="text-muted-foreground"> · ziua {dayOfLife(litter.birthDate, row.date)}</span> : null}
                  </p>
                  <DayActions date={row.date} onEdit={() => setWeighDate(row.date)} onMove={() => setMoving(row.date)} onDelete={() => run(() => removeLogs({ litterId: litter._id, date: row.date }))} />
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  {litter.puppies.map((p, i) => (
                    <div key={p._id} className="flex justify-between gap-2">
                      <dt className="flex min-w-0 items-center gap-1 truncate text-muted-foreground">
                        {p.collar ? <CollarDot hex={p.collar.hex} label={p.collar.label} /> : null}
                        <span className="truncate">{p.callName ?? dogDisplayName(p)}</span>
                      </dt>
                      <dd className="font-mono">{row.weights[i] ?? "–"}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}

      {weighDate !== null ? (
        <WeighInDialog litter={litter} logs={logs} date={weighDate === "new" ? null : weighDate} onClose={() => setWeighDate(null)} />
      ) : null}
      {moving !== null ? <MoveDayDialog litterId={litter._id} from={moving} onClose={() => setMoving(null)} /> : null}
      <CsvImportDialog litter={litter} open={importing} onOpenChange={setImporting} />
    </div>
  );
}

function DayActions({ date, onEdit, onMove, onDelete }: { date: string; onEdit: () => void; onMove: () => void; onDelete: () => Promise<void> }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Button variant="ghost" size="icon-sm" aria-label={`Editează ${formatDate(date)}`} onClick={onEdit}>
        <Pencil />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Mai multe" />}>
          <CalendarDays />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onMove}>Schimbă data zilei</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmAction
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`Șterge ziua ${formatDate(date)}`}>
            <Trash2 />
          </Button>
        }
        title="Ștergi cântăririle din această zi?"
        description={`Toate greutățile din ${formatDate(date)} vor fi șterse.`}
        onConfirm={onDelete}
      />
    </div>
  );
}

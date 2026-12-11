import { useState } from "react";
import { useMutation } from "convex/react";
import { Plus, Trash2 } from "lucide-react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { progesteroneStage } from "@/convex/shared/heat.ts";
import { dayOfLife } from "@/convex/shared/weights.ts";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart.tsx";
import { Input } from "@/components/ui/input.tsx";
import { errorMessage, formatDate, todayIso } from "@/lib/format.ts";

const chartConfig = { value: { label: "Progesteron (ng/ml)", color: "var(--primary)" } } satisfies ChartConfig;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const mucusChartConfig = { value: { label: "Valoare", color: "var(--primary)" } } satisfies ChartConfig;

/** Progesterone values for one cycle, charted against the day of the heat. */
export function ProgesteronePanel({
  cycleId,
  startDate,
  tests,
}: {
  cycleId: Id<"heatCycles">;
  startDate: string;
  tests: Doc<"progesteroneTests">[];
}) {
  const add = useMutation(api.admin.heat.addTest);
  const remove = useMutation(api.admin.heat.removeTest);
  const [date, setDate] = useState(todayIso());
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const numeric = Number(value.replace(",", "."));
  const valid = DAY_RE.test(date) && value.trim() !== "" && Number.isFinite(numeric) && numeric >= 0;

  const sorted = [...tests].sort((a, b) => a.date.localeCompare(b.date));
  const data = sorted.map((t) => ({ day: dayOfLife(startDate, t.date), value: t.value }));

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      await add({ cycleId, date, value: numeric });
      setValue("");
    } catch (error) {
      toast.error(errorMessage(error, "Nu s-a putut salva testul."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold">Progesteron</h4>
      {data.length > 1 ? (
        <ChartContainer config={chartConfig} className="aspect-auto h-40 w-full">
          <LineChart data={data} margin={{ left: 0, right: 8, top: 6 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="day"
              type="number"
              domain={["dataMin", "dataMax"]}
              tickLine={false}
              axisLine={false}
              tickFormatter={(d: number) => `z${d}`}
            />
            <YAxis tickLine={false} axisLine={false} width={40} />
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Ziua ${String(p[0]?.payload?.day ?? "")}`} />} />
            <Line dataKey="value" stroke="var(--color-value)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
          </LineChart>
        </ChartContainer>
      ) : null}
      {sorted.length > 0 ? (
        <ul className="divide-y rounded-xl border text-sm">
          {sorted.map((t) => (
            <li key={t._id} className="flex items-center gap-2 px-3 py-1.5">
              <span className="flex-1">
                {formatDate(t.date)} <span className="text-muted-foreground">· ziua {dayOfLife(startDate, t.date)}</span>
              </span>
              <span className="hidden text-xs text-muted-foreground sm:inline">{progesteroneStage(t.value)}</span>
              <span className="w-16 text-right font-mono">{t.value.toLocaleString("ro-RO")}</span>
              <ConfirmAction
                trigger={
                  <Button variant="ghost" size="icon-xs" aria-label="Șterge testul">
                    <Trash2 />
                  </Button>
                }
                title="Ștergi testul?"
                description={`Valoarea ${t.value} ng/ml din ${formatDate(t.date)} va fi ștearsă.`}
                onConfirm={() => remove({ testId: t._id })}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Niciun test.</p>
      )}
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Input type="date" aria-label="Data testului" className="w-40" value={date} onChange={(e) => setDate(e.target.value)} />
        <Input
          aria-label="Valoare ng/ml"
          inputMode="decimal"
          placeholder="ng/ml"
          className="w-24 font-mono"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" size="sm" variant="secondary" disabled={!valid || busy}>
          <Plus aria-hidden />
          Adaugă
        </Button>
      </form>
    </div>
  );
}

/** Mucus / cytology values for one cycle, charted against the day of the heat. */
export function MucusPanel({
  cycleId,
  startDate,
  readings,
}: {
  cycleId: Id<"heatCycles">;
  startDate: string;
  readings: Doc<"mucusReadings">[];
}) {
  const add = useMutation(api.admin.heat.addReading);
  const remove = useMutation(api.admin.heat.removeReading);
  const [date, setDate] = useState(todayIso());
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const numeric = Number(value.replace(",", "."));
  const valid = DAY_RE.test(date) && value.trim() !== "" && Number.isFinite(numeric) && numeric >= 0;
  const sorted = [...readings].sort((a, b) => a.date.localeCompare(b.date));
  const data = sorted
    .filter((r) => r.value !== undefined)
    .map((r) => ({ day: dayOfLife(startDate, r.date), value: r.value }));

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      await add({
        cycleId,
        date,
        value: numeric,
      });
      setValue("");
    } catch (error) {
      toast.error(errorMessage(error, "Nu s-a putut salva valoarea."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold">Mucus și citologie</h4>
      {data.length > 1 ? (
        <ChartContainer config={mucusChartConfig} className="aspect-auto h-40 w-full">
          <LineChart data={data} margin={{ left: 0, right: 8, top: 6 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="day"
              type="number"
              scale="linear"
              domain={["dataMin", "dataMax"]}
              tickLine={false}
              axisLine={false}
              tickFormatter={(d: number) => `z${d}`}
            />
            <YAxis tickLine={false} axisLine={false} width={40} />
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Ziua ${String(p[0]?.payload?.day ?? "")}`} />} />
            <Line dataKey="value" stroke="var(--color-value)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
          </LineChart>
        </ChartContainer>
      ) : null}
      {sorted.length > 0 ? (
        <ul className="divide-y rounded-xl border text-sm">
          {sorted.map((r) => (
            <li key={r._id} className="flex items-center gap-2 px-3 py-1.5">
              <span className="flex-1">
                {formatDate(r.date)} <span className="text-muted-foreground">· ziua {dayOfLife(startDate, r.date)}</span>
              </span>
              {r.value !== undefined ? <span className="w-16 text-right font-mono">{r.value.toLocaleString("ro-RO")}</span> : null}
              <ConfirmAction
                trigger={
                  <Button variant="ghost" size="icon-xs" aria-label="Șterge valoarea">
                    <Trash2 />
                  </Button>
                }
                title="Ștergi valoarea?"
                description={`Valoarea${r.value !== undefined ? ` ${r.value}` : ""} din ${formatDate(r.date)} va fi ștearsă.`}
                onConfirm={() => remove({ readingId: r._id })}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Nicio valoare.</p>
      )}
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Input type="date" aria-label="Data măsurătorii" className="w-40" value={date} onChange={(e) => setDate(e.target.value)} />
        <Input
          aria-label="Valoare"
          inputMode="decimal"
          placeholder="valoare"
          className="w-24 font-mono"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" size="sm" variant="secondary" disabled={!valid || busy}>
          <Plus aria-hidden />
          Adaugă
        </Button>
      </form>
    </div>
  );
}

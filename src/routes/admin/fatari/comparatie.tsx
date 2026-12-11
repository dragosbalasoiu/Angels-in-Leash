import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { ImageDown, LineChart as LineIcon, RotateCcw } from "lucide-react";
import { Brush, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import AdminHeader, { BackLink } from "@/components/admin/admin-header.tsx";
import { Button } from "@/components/ui/button.tsx";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { formatGrams } from "@/lib/format.ts";

export const Route = createFileRoute("/admin/fatari/comparatie")({
  head: () => ({ meta: [{ title: "Comparație greutăți" }] }),
  component: ComparePage,
});

// One distinct colour per litter, readable in light and dark mode.
const PALETTE = ["#2f7d5b", "#2f6fe0", "#d93636", "#c98a00", "#8a4fd6", "#e0679d", "#1f9fb4", "#7a4b2a"];
const QUICK_DAYS = [21, 42, 63, 90, 120] as const;
const DEFAULT_DAYS = 63;

function ComparePage() {
  const litters = useQuery(api.admin.weights.compare);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [maxDay, setMaxDay] = useState<number | null>(DEFAULT_DAYS);
  const [dayInput, setDayInput] = useState(String(DEFAULT_DAYS));
  const [zoomKey, setZoomKey] = useState(0);
  const exportRef = useRef<HTMLDivElement>(null);

  const withData = useMemo(() => (litters ?? []).filter((l) => l.points.length > 0), [litters]);
  const visible = withData.filter((l) => !hidden.has(l._id));
  const keyOf = (id: string) => `l${withData.findIndex((l) => l._id === id)}`;

  const config: ChartConfig = Object.fromEntries(
    withData.map((l, i) => [keyOf(l._id), { label: l.name, color: PALETTE[i % PALETTE.length] }]),
  );

  const inRange = (day: number) => maxDay === null || day <= maxDay;
  const chartData = useMemo(() => {
    const days = [...new Set(visible.flatMap((l) => l.points.map((p) => p.day)))].filter(inRange).sort((a, b) => a - b);
    return days.map((day) => ({
      day,
      ...Object.fromEntries(visible.map((l) => [keyOf(l._id), l.points.find((p) => p.day === day)?.avg])),
    }));
    // keyOf/inRange depend only on withData and maxDay, listed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, maxDay, withData]);

  // Weekly table: average weight at each completed week (closest weigh-in on or before the day).
  const weeks = useMemo(() => {
    const last = maxDay ?? Math.max(0, ...visible.flatMap((l) => l.points.map((p) => p.day)));
    return Array.from({ length: Math.floor(last / 7) + 1 }, (_, w) => w * 7);
  }, [maxDay, visible]);
  const atDay = (points: Array<{ day: number; avg: number }>, day: number) => {
    const exact = points.find((p) => p.day === day);
    if (exact) return exact.avg;
    const near = points.filter((p) => Math.abs(p.day - day) <= 2).sort((a, b) => Math.abs(a.day - day) - Math.abs(b.day - day))[0];
    return near?.avg ?? null;
  };

  const applyDays = (value: number | null) => {
    setMaxDay(value);
    setDayInput(value === null ? "" : String(value));
    setZoomKey((k) => k + 1);
  };

  const exportPng = async () => {
    if (!exportRef.current) return;
    try {
      const { toPng } = await import("html-to-image");
      const bg = getComputedStyle(document.body).backgroundColor;
      const url = await toPng(exportRef.current, { backgroundColor: bg, pixelRatio: 2 });
      const a = document.createElement("a");
      a.href = url;
      a.download = `comparatie-fatari-${maxDay === null ? "toate" : `z${maxDay}`}.png`;
      a.click();
    } catch {
      toast.error("Imaginea nu a putut fi generată.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Comparație greutăți"
        description="Greutatea medie a puilor, aliniată pe ziua de viață."
        back={<BackLink to="/admin/fatari" label="Fătări" />}
      />

      {litters === undefined ? (
        <Skeleton className="h-96 w-full" />
      ) : withData.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LineIcon />
            </EmptyMedia>
            <EmptyTitle>Nicio cântărire de comparat</EmptyTitle>
            <EmptyDescription>Adaugă cântăriri în fătările născute.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:flex-wrap sm:justify-between">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <label htmlFor="max-day" className="text-sm text-muted-foreground">
                Afișează până la ziua
              </label>
              <Input
                id="max-day"
                inputMode="numeric"
                className="w-20 font-mono"
                value={dayInput}
                placeholder="toate"
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "");
                  setDayInput(v);
                  if (v) applyDays(Math.max(1, Number(v)));
                }}
              />
              <ToggleGroup
                value={[maxDay === null ? "all" : String(maxDay)]}
                onValueChange={(v) => {
                  const next = v[0];
                  if (next) applyDays(next === "all" ? null : Number(next));
                }}
                className="flex-wrap"
              >
                {QUICK_DAYS.map((d) => (
                  <ToggleGroupItem key={d} value={String(d)} size="sm" className="cursor-pointer font-mono">
                    {d}
                  </ToggleGroupItem>
                ))}
                <ToggleGroupItem value="all" size="sm" className="cursor-pointer">
                  Toate
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setZoomKey((k) => k + 1)}>
                <RotateCcw aria-hidden />
                Resetează zoom
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void exportPng()}>
                <ImageDown aria-hidden />
                Export PNG
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            {withData.map((l) => (
              <label key={l._id} className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox
                  checked={!hidden.has(l._id)}
                  onCheckedChange={(checked) =>
                    setHidden((prev) => {
                      const next = new Set(prev);
                      if (checked === true) next.delete(l._id);
                      else next.add(l._id);
                      return next;
                    })
                  }
                />
                <span className="inline-block size-3 rounded-full" style={{ backgroundColor: config[keyOf(l._id)]?.color }} aria-hidden />
                {l.name}
                <span className="text-xs text-muted-foreground">({l.puppyCount} pui)</span>
              </label>
            ))}
          </div>

          <div ref={exportRef} className="space-y-5 bg-background p-1">
            <div className="rounded-2xl border bg-card p-4">
              <ChartContainer config={config} className="aspect-auto h-80 w-full sm:h-96">
                <LineChart key={zoomKey} data={chartData} margin={{ left: 4, right: 12, top: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" type="number" scale="linear" domain={["dataMin", "dataMax"]} tickLine={false} axisLine={false} minTickGap={16} tickFormatter={(d: number) => `z${d}`} />
                  <YAxis tickLine={false} axisLine={false} width={64} tickFormatter={(v: number) => `${v} g`} />
                  <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Ziua ${String(p[0]?.payload?.day ?? "")}`} />} />
                  <ChartLegend content={<ChartLegendContent className="flex-wrap" />} />
                  {visible.map((l) => (
                    <Line key={l._id} dataKey={keyOf(l._id)} type="monotone" stroke={`var(--color-${keyOf(l._id)})`} strokeWidth={2} dot={{ r: 2 }} connectNulls isAnimationActive={false} />
                  ))}
                  {chartData.length > 8 ? <Brush dataKey="day" height={24} travellerWidth={8} tickFormatter={(d: number) => `z${d}`} /> : null}
                </LineChart>
              </ChartContainer>
            </div>

            <div className="overflow-x-auto rounded-2xl border bg-card">
              <table className="w-full text-sm">
                <caption className="sr-only">Greutate medie pe săptămâni</caption>
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Fătare</th>
                    {weeks.map((d) => (
                      <th key={d} className="px-2 py-2 text-right font-medium whitespace-nowrap">
                        {d === 0 ? "Naștere" : `Săpt. ${d / 7}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {visible.map((l) => (
                    <tr key={l._id}>
                      <th scope="row" className="px-3 py-2 text-left font-medium whitespace-nowrap">
                        <span className="mr-1.5 inline-block size-2.5 rounded-full" style={{ backgroundColor: config[keyOf(l._id)]?.color }} aria-hidden />
                        {l.name}
                      </th>
                      {weeks.map((d) => {
                        const v = atDay(l.points, d);
                        return (
                          <td key={d} className="px-2 py-2 text-right font-mono whitespace-nowrap">
                            {v === null ? <span className="text-muted-foreground">–</span> : formatGrams(v)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

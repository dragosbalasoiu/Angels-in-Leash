import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Activity, Eye, EyeOff } from "lucide-react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import MarkdownBody from "@/components/blog/markdown-body.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { errorMessage, formatDate } from "@/lib/format.ts";
import type { Locale } from "@/lib/i18n/locale.ts";

export type RadarPoint = {
  testId: string;
  label: string;
  fullTitle: string;
  score: number;
  reaction?: string | null;
};

const radarConfig = {
  score: { label: "Scor", color: "var(--primary)" },
} satisfies ChartConfig;

function shortAxis(text: string): string {
  const clean = text.trim();
  return clean.length > 22 ? `${clean.slice(0, 20)}…` : clean;
}

function RadarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: RadarPoint & { axis: string } }>;
}) {
  const item = active ? payload?.[0]?.payload : undefined;
  if (!item) return null;
  return (
    <div className="max-w-xs space-y-1 rounded-xl border bg-background/95 p-3 text-xs shadow-md backdrop-blur">
      <p className="font-semibold text-foreground">{item.fullTitle}</p>
      <p className="font-mono text-primary">{item.score} / 5</p>
      {item.reaction ? <p className="text-muted-foreground">{item.reaction}</p> : null}
    </div>
  );
}

/** Radar chart of a puppy's temperament test scores (0–5 scale). */
export function CharacterRadar({
  radar,
  testedOn,
  locale = "ro",
}: {
  radar: RadarPoint[];
  testedOn?: string | null;
  locale?: Locale;
}) {
  const ro = locale === "ro";
  if (radar.length === 0) return null;

  const data = radar.map((r) => ({ ...r, axis: shortAxis(r.label) }));

  return (
    <div className="rounded-2xl border bg-card p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {ro ? "Profil de temperament (scară 1–5)" : "Temperament profile (1–5 scale)"}
        </h3>
        {testedOn ? (
          <span className="text-xs text-muted-foreground">
            {ro ? "Testat pe" : "Tested on"} {formatDate(testedOn)}
          </span>
        ) : null}
      </div>

      {data.length >= 3 ? (
        <ChartContainer config={radarConfig} className="mx-auto aspect-square max-h-80 w-full">
          <RadarChart data={data} outerRadius="72%">
            <PolarGrid />
            <PolarAngleAxis dataKey="axis" tick={{ fontSize: 12 }} />
            <PolarRadiusAxis angle={90} domain={[0, 5]} tickCount={6} tick={{ fontSize: 10 }} />
            <ChartTooltip content={<RadarTooltip />} />
            <Radar
              dataKey="score"
              stroke="var(--color-score)"
              fill="var(--color-score)"
              fillOpacity={0.25}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </RadarChart>
        </ChartContainer>
      ) : (
        <ul className="space-y-2.5">
          {radar.map((item) => (
            <li key={item.testId} className="space-y-1">
              <div className="flex justify-between gap-2 text-sm">
                <span className="font-medium">{item.fullTitle}</span>
                <span className="font-mono text-primary">{item.score}/5</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(item.score / 5) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Admin tab on a puppy's page: temperament radar + Markdown character description + owner visibility toggle. */
export default function CharacterSection({ dogId }: { dogId: Id<"dogs"> }) {
  const data = useQuery(api.admin.temperament.dogCharacter, { dogId });
  const save = useMutation(api.admin.temperament.saveDogCharacter);

  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data) return;
    setDescription(data.characterDescription);
    setIsPublic(data.characterPublic);
    setDirty(false);
  }, [data]);

  if (data === undefined) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }
  if (data === null) return null;

  const submit = async () => {
    setBusy(true);
    try {
      await save({
        dogId,
        characterDescription: description,
        characterPublic: isPublic,
      });
      toast.success("Profilul de caracter a fost salvat.");
      setDirty(false);
    } catch (error) {
      toast.error(errorMessage(error, "Salvarea nu a reușit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {data.radar.length > 0 ? (
        <CharacterRadar radar={data.radar} testedOn={data.testedOn} />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Activity />
            </EmptyMedia>
            <EmptyTitle>Niciun test de temperament încă</EmptyTitle>
            <EmptyDescription>
              Completează testul de temperament pentru acest pui ca să se genereze graficul radar.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="secondary" render={<Link to="/admin/temperament" />} nativeButton={false}>
              Mergi la Temperament
            </Button>
          </EmptyContent>
        </Empty>
      )}

      <div className="space-y-4 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Descrierea caracterului</h3>
            <p className="text-xs text-muted-foreground">
              Textul se traduce automat în engleză pentru proprietarii din afara României.
            </p>
          </div>
          <StatusBadge tone={isPublic ? "ok" : "neutral"}>
            {isPublic ? (
              <span className="inline-flex items-center gap-1">
                <Eye className="size-3" aria-hidden /> Vizibil pentru proprietar
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <EyeOff className="size-3" aria-hidden /> Ciornă (doar admin)
              </span>
            )}
          </StatusBadge>
        </div>

        <Tabs defaultValue="write">
          <TabsList>
            <TabsTrigger value="write">Scrie</TabsTrigger>
            <TabsTrigger value="preview">Previzualizare</TabsTrigger>
          </TabsList>
          <TabsContent value="write" className="pt-3">
            <Field>
              <FieldLabel htmlFor="char-desc" className="sr-only">
                Descrierea caracterului
              </FieldLabel>
              <Textarea
                id="char-desc"
                rows={8}
                value={description}
                placeholder="Ex: Pui echilibrat, curios și sociabil. Suportă bine Markdown (**bold**, liste cu -, titluri cu ##)."
                onChange={(e) => {
                  setDescription(e.target.value);
                  setDirty(true);
                }}
              />
              <FieldDescription>
                Suportă formatare Markdown (ex. <code>**îngroșat**</code>, liste cu <code>-</code>, titluri cu <code>##</code>).
              </FieldDescription>
            </Field>
          </TabsContent>
          <TabsContent value="preview" className="pt-3">
            <div className="min-h-40 rounded-xl border bg-background p-4">
              {description.trim() ? (
                <MarkdownBody markdown={description} />
              ) : (
                <p className="text-sm text-muted-foreground">Nimic scris încă.</p>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={isPublic}
              onCheckedChange={(v) => {
                setIsPublic(v === true);
                setDirty(true);
              }}
            />
            Vizibil pentru proprietar (în portal)
          </label>
          <Button disabled={!dirty || busy} onClick={() => void submit()}>
            {busy ? <Spinner /> : null}
            Salvează
          </Button>
        </div>
      </div>
    </div>
  );
}

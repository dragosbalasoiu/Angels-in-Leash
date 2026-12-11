import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { Activity } from "lucide-react";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel";
import AdminHeader from "@/components/admin/admin-header.tsx";
import CollarDot from "@/components/dog/collar-dot.tsx";
import DogAvatar from "@/components/dog/dog-avatar.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import ScoreDialog, { type ReportRow } from "@/components/temperament/score-dialog.tsx";
import TestsEditor from "@/components/temperament/tests-editor.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { formatDate } from "@/lib/format.ts";
import { LEVEL_LABEL, SEX_LABEL } from "@/lib/labels.ts";

export const Route = createFileRoute("/admin/temperament")({
  validateSearch: z.object({
    litter: z.string().optional().catch(undefined),
    tab: z.enum(["rezultate", "teste"]).optional().catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Temperament" }] }),
  component: Page,
});

type Test = Doc<"temperamentTests">;

function Report({ litterId, tests }: { litterId: string; tests: Test[] }) {
  const filters = useQuery(api.admin.waitlist.filters);
  const id = filters?.litters.find((l) => l._id === litterId)?._id;
  const rows = useQuery(api.admin.temperament.litterReport, id ? { litter: id } : "skip");
  const [scoring, setScoring] = useState<ReportRow | null>(null);

  if (rows === undefined) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Fătarea nu are pui.</p>;
  }
  return (
    <>
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="p-3 font-medium">Pui</th>
              {tests.map((t, i) => (
                <th key={t._id} className="p-3 text-center font-mono font-medium" title={t.title}>
                  T{i + 1}
                </th>
              ))}
              <th className="p-3 font-medium">Nivel</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p._id} className="border-b last:border-0">
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <DogAvatar url={p.photoUrl} name={p.name} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-medium">
                        {p.collar ? <CollarDot hex={p.collar.hex} label={p.collar.label} /> : null}
                        <span className="truncate">{dogDisplayName(p)}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {SEX_LABEL[p.sex]}
                        {p.result?.testedOn ? ` · ${formatDate(p.result.testedOn)}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                {tests.map((t) => (
                  <td key={t._id} className="p-3 text-center font-mono">
                    {p.result?.scores[t._id] ?? "–"}
                  </td>
                ))}
                <td className="p-3 whitespace-nowrap">
                  {p.level ? (
                    <StatusBadge tone={p.level === 3 ? "ok" : p.level === 2 || p.level === 4 ? "wait" : "alert"}>
                      {LEVEL_LABEL[p.level]}
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="neutral">Netestat</StatusBadge>
                  )}
                </td>
                <td className="p-3 text-right">
                  <Button size="sm" variant="secondary" onClick={() => setScoring(p)}>
                    {p.result ? "Editează" : "Testează"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pt-2 text-center text-xs text-muted-foreground">Nivelul este scorul majoritar. Rezultatele sunt vizibile doar ție.</p>
      {scoring ? <ScoreDialog puppy={scoring} tests={tests} onClose={() => setScoring(null)} /> : null}
    </>
  );
}

function Page() {
  const { litter, tab = "rezultate" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const tests = useQuery(api.admin.temperament.tests);
  const filters = useQuery(api.admin.waitlist.filters);
  const withPuppies = filters?.litters.filter((l) => l.status === "nascuta" || l.status === "finalizata") ?? [];
  const selected = litter ?? withPuppies[0]?._id;

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader title="Temperament" description="Testul puilor și raportul pe fătare." />
      <Tabs value={tab} onValueChange={(v: string) => void navigate({ search: (s) => ({ ...s, tab: v === "teste" ? "teste" : undefined }), replace: true })}>
        <TabsList className="mx-auto">
          <TabsTrigger value="rezultate" className="cursor-pointer px-4">Rezultate</TabsTrigger>
          <TabsTrigger value="teste" className="cursor-pointer px-4">Teste</TabsTrigger>
        </TabsList>
        <TabsContent value="rezultate" className="space-y-4 pt-4">
          {tests === undefined || filters === undefined ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : tests.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Activity />
                </EmptyMedia>
                <EmptyTitle>Niciun test definit</EmptyTitle>
                <EmptyDescription>Adaugă testele în tabul „Teste”.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <div className="flex justify-center">
                <NativeSelect
                  aria-label="Fătarea"
                  value={selected ?? ""}
                  onChange={(e) => void navigate({ search: (s) => ({ ...s, litter: e.target.value || undefined }), replace: true })}
                >
                  {filters.litters.map((l) => (
                    <NativeSelectOption key={l._id} value={l._id}>
                      {l.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              {selected ? <Report litterId={selected} tests={tests} /> : null}
            </>
          )}
        </TabsContent>
        <TabsContent value="teste" className="pt-4">
          {tests === undefined ? <Skeleton className="h-64 w-full rounded-2xl" /> : <TestsEditor tests={tests} />}
        </TabsContent>
      </Tabs>
    </div>
  );
}

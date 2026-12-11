import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel";
import AdminHeader from "@/components/admin/admin-header.tsx";
import {
  BuyerQuestionForm,
  CompatQuestionForm,
  VerdictForm,
  WaitlistQuestionForm,
} from "@/components/questionnaire/question-forms.tsx";
import QuestionList from "@/components/questionnaire/question-list.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { QUESTION_KIND_LABEL } from "@/lib/labels.ts";

const TABS = [
  { value: "rezervare", label: "Întrebări rezervare" },
  { value: "cumparator", label: "Compatibilitate rezervare" },
  { value: "public", label: "Chestionar public" },
  { value: "verdicte", label: "Verdicte" },
  { value: "statistici", label: "Statistici" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export const Route = createFileRoute("/admin/compatibilitate")({
  validateSearch: z.object({
    tab: z.enum(["rezervare", "cumparator", "public", "verdicte", "statistici"]).optional().catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Chestionare" }] }),
  component: Page,
});

type Editing =
  | { kind: "waitlist"; row: Doc<"waitlistQuestions"> | null }
  | { kind: "buyer"; row: Doc<"buyerQuestions"> | null }
  | { kind: "compat"; row: Doc<"compatQuestions"> | null }
  | null;

function Stats({ compat }: { compat: Doc<"compatQuestions">[] }) {
  const stats = useQuery(api.admin.questions.compatStats);
  if (stats === undefined) return <Skeleton className="h-64 w-full rounded-2xl" />;
  const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border bg-card p-4 text-center">
          <p className="font-mono text-2xl">{stats.total}{stats.capped ? "+" : ""}</p>
          <p className="text-xs text-muted-foreground">completări</p>
        </div>
        {(["A", "B", "C"] as const).map((l) => (
          <div key={l} className="rounded-2xl border bg-card p-4 text-center">
            <p className="font-mono text-2xl">{pct(stats.verdicts[l], stats.total)}%</p>
            <p className="text-xs text-muted-foreground">
              verdict {l} · {stats.verdicts[l]}
            </p>
          </div>
        ))}
      </div>
      <ol className="space-y-3">
        {compat.map((q, i) => {
          const c = stats.perQuestion[q._id] ?? { A: 0, B: 0, C: 0 };
          const total = c.A + c.B + c.C;
          return (
            <li key={q._id} className="space-y-2 rounded-xl border bg-card p-3">
              <p className="text-sm font-medium">
                <span className="pr-2 font-mono text-primary">{String(i + 1).padStart(2, "0")}</span>
                {q.label}
              </p>
              <div className="flex h-6 overflow-hidden rounded-md font-mono text-[11px]" role="img" aria-label={`A ${pct(c.A, total)}%, B ${pct(c.B, total)}%, C ${pct(c.C, total)}%`}>
                {(["A", "B", "C"] as const).map((l, j) =>
                  c[l] > 0 ? (
                    <div
                      key={l}
                      className={["bg-primary/30", "bg-primary/60 text-primary-foreground", "bg-primary text-primary-foreground"][j] + " flex items-center justify-center"}
                      style={{ width: `${pct(c[l], total)}%` }}
                    >
                      {l} {pct(c[l], total)}%
                    </div>
                  ) : null,
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Page() {
  const { tab = "rezervare" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const data = useQuery(api.admin.questions.all);
  const [editing, setEditing] = useState<Editing>(null);
  const close = () => setEditing(null);

  return (
    <div className="mx-auto max-w-4xl">
      <AdminHeader
        title="Chestionare"
        description="Întrebările din cererea de rezervare, chestionarul de compatibilitate al cumpărătorului și chestionarul public."
      />
      <Tabs
        value={tab}
        onValueChange={(v: string) => {
          const next: Tab | undefined = TABS.find((t) => t.value === v)?.value;
          void navigate({ search: { tab: next }, replace: true });
        }}
      >
        <TabsList className="mx-auto flex h-auto w-full max-w-full flex-wrap justify-center">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="flex-none cursor-pointer px-3">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {data === undefined ? (
          <Skeleton className="mt-4 h-64 w-full rounded-2xl" />
        ) : (
          <>
            <TabsContent value="rezervare" className="pt-4">
              <QuestionList
                table="waitlistQuestions"
                rows={data.waitlist}
                onAdd={() => setEditing({ kind: "waitlist", row: null })}
                onEdit={(row) => setEditing({ kind: "waitlist", row })}
                meta={(r) => (
                  <>
                    <StatusBadge tone="info">{QUESTION_KIND_LABEL[r.kind]}</StatusBadge>
                    {r.required ? <StatusBadge tone="neutral">Obligatorie</StatusBadge> : null}
                  </>
                )}
              />
            </TabsContent>
            <TabsContent value="cumparator" className="pt-4">
              <QuestionList
                table="buyerQuestions"
                rows={data.buyer}
                onAdd={() => setEditing({ kind: "buyer", row: null })}
                onEdit={(row) => setEditing({ kind: "buyer", row })}
              />
            </TabsContent>
            <TabsContent value="public" className="pt-4">
              <QuestionList
                table="compatQuestions"
                rows={data.compat}
                onAdd={() => setEditing({ kind: "compat", row: null })}
                onEdit={(row) => setEditing({ kind: "compat", row })}
              />
            </TabsContent>
            <TabsContent value="verdicte" className="space-y-4 pt-4">
              {(["A", "B", "C"] as const).map((l) => (
                <VerdictForm key={l} letter={l} verdict={data.verdicts.find((v) => v.letter === l)} />
              ))}
            </TabsContent>
            <TabsContent value="statistici" className="pt-4">
              <Stats compat={data.compat} />
            </TabsContent>
          </>
        )}
      </Tabs>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing?.row ? "Editează întrebarea" : "Întrebare nouă"}</DialogTitle>
          </DialogHeader>
          {editing?.kind === "waitlist" ? <WaitlistQuestionForm question={editing.row} onDone={close} /> : null}
          {editing?.kind === "buyer" ? <BuyerQuestionForm question={editing.row} onDone={close} /> : null}
          {editing?.kind === "compat" ? <CompatQuestionForm question={editing.row} onDone={close} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

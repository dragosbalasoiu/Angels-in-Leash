import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Languages, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { TranslatedTable } from "@/convex/shared/validators.ts";
import AdminHeader from "@/components/admin/admin-header.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";
import TranslationCard from "./-components/translation-card.tsx";
import { TABLE_LABEL } from "./-lib/translations.ts";

export const Route = createFileRoute("/admin/traduceri")({
  head: () => ({ meta: [{ title: "Traduceri" }] }),
  component: Page,
});

type Filter = "toate" | "lipsa" | TranslatedTable;

function toFilter(value: string): Filter {
  if (value === "toate" || value === "lipsa") return value;
  return Object.keys(TABLE_LABEL).find((t): t is TranslatedTable => t === value) ?? "toate";
}

function Page() {
  const items = useQuery(api.translations.list);
  const translateMissing = useMutation(api.translations.translateMissing);
  const [filter, setFilter] = useState<Filter>("toate");
  const [busy, setBusy] = useState(false);

  const needsWork = (item: NonNullable<typeof items>[number]) =>
    item.fields.some((f) => f.en === null || f.outdated);
  const pendingCount = items?.filter(needsWork).length ?? 0;
  const visible =
    items?.filter((i) => (filter === "toate" ? true : filter === "lipsa" ? needsWork(i) : i.table === filter)) ?? [];
  const tables = [...new Set(items?.map((i) => i.table) ?? [])];

  const runMissing = async () => {
    setBusy(true);
    try {
      const n = await translateMissing({});
      toast.success(n === 0 ? "Totul este deja tradus." : `Se traduc ${n} elemente. Apar aici pe rând.`);
    } catch (error) {
      toast.error(errorMessage(error, "Traducerea nu a putut fi pornită."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Traduceri"
        description="Textele tale se traduc automat în engleză cu AI la fiecare salvare. Vizitatorii din afara României le văd în engleză. Poți corecta orice traducere aici."
        actions={
          <>
            <NativeSelect aria-label="Filtru" value={filter} onChange={(e) => setFilter(toFilter(e.target.value))}>
              <NativeSelectOption value="toate">Toate textele</NativeSelectOption>
              <NativeSelectOption value="lipsa">De tradus ({pendingCount})</NativeSelectOption>
              {tables.map((t) => (
                <NativeSelectOption key={t} value={t}>
                  {TABLE_LABEL[t]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <Button disabled={busy || pendingCount === 0} onClick={() => void runMissing()}>
              {busy ? <Spinner /> : <Sparkles aria-hidden />}
              Tradu ce lipsește
            </Button>
          </>
        }
      />
      {items === undefined ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Languages />
            </EmptyMedia>
            <EmptyTitle>{filter === "lipsa" ? "Totul este tradus" : "Niciun text de tradus"}</EmptyTitle>
            <EmptyDescription>
              Descrierile fătărilor, recenziile, legendele pozelor și întrebările din chestionare apar aici după ce le salvezi.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-4">
          {visible.map((item) => (
            <TranslationCard key={`${item.table}|${item.docId}`} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { FileSignature, Send } from "lucide-react";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import AdminHeader from "@/components/admin/admin-header.tsx";
import ContractCard from "@/components/contract/contract-card.tsx";
import SendContractDialog from "@/components/contract/send-contract-dialog.tsx";
import TemplateEditor from "@/components/contract/template-editor.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUSES } from "@/lib/labels.ts";

const statusV = z.enum(["trimis", "semnat", "anulat"]);

export const Route = createFileRoute("/admin/contracte")({
  validateSearch: z.object({
    tab: z.enum(["contracte", "sablon"]).optional().catch(undefined),
    status: statusV.optional().catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Contracte" }] }),
  component: Page,
});

function ContractList() {
  const { status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const contracts = useQuery(api.admin.contracts.list, { status });

  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <NativeSelect
          aria-label="Filtru stare"
          value={status ?? ""}
          onChange={(e) => void navigate({ search: (s) => ({ ...s, status: statusV.safeParse(e.target.value).data }), replace: true })}
        >
          <NativeSelectOption value="">Toate contractele</NativeSelectOption>
          {CONTRACT_STATUSES.map((s) => (
            <NativeSelectOption key={s} value={s}>
              {CONTRACT_STATUS_LABEL[s]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {contracts === undefined ? (
        Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-2xl" />)
      ) : contracts.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileSignature />
            </EmptyMedia>
            <EmptyTitle>Niciun contract</EmptyTitle>
            <EmptyDescription>
              {status ? "Nimic pentru filtrul ales." : "Trimite primul contract unei rezervări."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        contracts.map((c) => <ContractCard key={c._id} contract={c} />)
      )}
    </div>
  );
}

function Template() {
  const settings = useQuery(api.admin.contracts.settings);
  if (settings === undefined) return <Skeleton className="h-[60vh] w-full rounded-2xl" />;
  return <TemplateEditor templateBody={settings.templateBody} breederSignature={settings.breederSignature} />;
}

function Page() {
  const { tab = "contracte" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [sending, setSending] = useState(false);

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader
        title="Contracte"
        description="Trimite contractul printr-un link secret. După semnare textul se blochează."
        actions={
          <Button onClick={() => setSending(true)}>
            <Send aria-hidden />
            Trimite un contract
          </Button>
        }
      />
      <Tabs
        value={tab}
        onValueChange={(v: string) => void navigate({ search: (s) => ({ ...s, tab: v === "sablon" ? "sablon" : undefined }), replace: true })}
      >
        <TabsList className="mx-auto">
          <TabsTrigger value="contracte" className="cursor-pointer px-4">
            Contracte
          </TabsTrigger>
          <TabsTrigger value="sablon" className="cursor-pointer px-4">
            Șablon și semnătură
          </TabsTrigger>
        </TabsList>
        <TabsContent value="contracte" className="mx-auto max-w-4xl pt-4">
          <ContractList />
        </TabsContent>
        <TabsContent value="sablon" className="pt-4">
          <Template />
        </TabsContent>
      </Tabs>
      <SendContractDialog open={sending} onOpenChange={setSending} />
    </div>
  );
}

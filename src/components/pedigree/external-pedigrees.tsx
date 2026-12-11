import { useState } from "react";
import { useQuery } from "convex/react";
import { FileText } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import CoiSummary from "./coi-summary.tsx";
import PedigreeEditor from "./pedigree-editor.tsx";

function SubjectTree({ subject }: { subject: string }) {
  const data = useQuery(api.admin.pedigree.forSubject, { subject });
  if (data === undefined) return <Skeleton className="h-96 w-full" />;
  if (data === null) return null;
  return (
    <div className="space-y-4">
      <CoiSummary coi={data.coi} ancestors={data.ancestors} caption={`COI ${data.subjectName}`} />
      <PedigreeEditor target={{ subject }} cells={data.cells} />
    </div>
  );
}

/**
 * Pedigrees of dogs outside the kennel, stored by official name. They feed the
 * COI of any dog or planned mating that names them as a parent.
 */
export default function ExternalPedigrees() {
  const subjects = useQuery(api.admin.pedigree.listSubjects);
  const [selected, setSelected] = useState("");
  const [draft, setDraft] = useState("");

  if (subjects === undefined) return <Skeleton className="h-40 w-full" />;
  const current = selected || subjects[0]?.name || "";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {subjects.length > 0 ? (
          <NativeSelect aria-label="Câine extern" className="w-full sm:w-72" value={current} onChange={(e) => setSelected(e.target.value)}>
            {subjects.map((s) => (
              <NativeSelectOption key={s.name} value={s.name}>
                {s.name} {s.entries ? `(${s.entries})` : "(gol)"}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : null}
        <form
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const name = draft.trim();
            if (!name) return;
            setSelected(name);
            setDraft("");
          }}
        >
          <Input aria-label="Nume oficial câine extern" placeholder="Alt câine extern: nume oficial" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={!draft.trim()}>
            Deschide
          </Button>
        </form>
      </div>
      {current ? (
        <SubjectTree key={current} subject={current} />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileText />
            </EmptyMedia>
            <EmptyTitle>Niciun câine extern</EmptyTitle>
            <EmptyDescription>Scrie numele oficial al unui mascul sau al unei femele din afara canisei.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  );
}

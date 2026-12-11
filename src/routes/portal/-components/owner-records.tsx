import { useQuery } from "convex/react";
import { BookOpen, Download, FileText } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { sharedNames } from "@/convex/shared/pedigree.ts";
import CoiSummary from "@/components/pedigree/coi-summary.tsx";
import PedigreeBracket from "@/components/pedigree/pedigree-bracket.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { DOCUMENT_KIND_LABEL } from "@/lib/labels.ts";

function EmptyBox({ icon: Icon, title, body }: { icon: typeof FileText; title: string; body: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{body}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function OwnerPedigree({ dogId }: { dogId: Id<"dogs"> }) {
  const data = useQuery(api.portal.dogs.pedigree, { dogId });
  if (data === undefined) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (data === null || data.cells.length === 0) {
    return <EmptyBox icon={FileText} title="Pedigree necompletat" body="Crescătorul nu a completat încă arborele genealogic." />;
  }
  return (
    <div className="space-y-4">
      <CoiSummary coi={data.coi} ancestors={data.ancestors} />
      <PedigreeBracket cells={data.cells} shared={sharedNames(data.cells)} linkDogs={false} />
    </div>
  );
}

export function OwnerDocuments({ dogId }: { dogId: Id<"dogs"> }) {
  const docs = useQuery(api.portal.dogs.documents, { dogId });
  if (docs === undefined) return <Skeleton className="h-24 w-full" />;
  if (docs.length === 0) {
    return <EmptyBox icon={FileText} title="Niciun document" body="Pedigree-ul, carnetul de sănătate și certificatele apar aici când crescătorul le încarcă." />;
  }
  return (
    <ul className="divide-y rounded-2xl border bg-card">
      {docs.map((d) => (
        <li key={d._id} className="flex items-center gap-3 px-4 py-3">
          <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{d.title}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <StatusBadge tone="neutral">{DOCUMENT_KIND_LABEL[d.kind]}</StatusBadge>
              {d.fileName ? <span className="truncate">{d.fileName}</span> : null}
            </div>
          </div>
          {d.url ? (
            <Button variant="secondary" size="sm" render={<a href={d.url} target="_blank" rel="noreferrer" />} nativeButton={false}>
              <Download aria-hidden />
              Descarcă
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function OwnerJournal({ dogId }: { dogId: Id<"dogs"> }) {
  const updates = useQuery(api.portal.dogs.updates, { dogId });
  if (updates === undefined) return <Skeleton className="h-32 w-full" />;
  if (updates.length === 0) {
    return <EmptyBox icon={BookOpen} title="Jurnalul e gol" body="Aici apar noutățile și pozele trimise de crescător." />;
  }
  return (
    <ul className="space-y-3">
      {updates.map((u) => (
        <li key={u._id} className="space-y-3 rounded-2xl border bg-card p-4">
          <div>
            <p className="font-medium">{u.title}</p>
            <p className="text-xs text-muted-foreground">
              {new Date(u.postedAt).toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          {u.body ? <p className="text-sm whitespace-pre-line">{u.body}</p> : null}
          {u.photos.length > 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {u.photos.map((url) => (
                <a key={url} href={url} target="_blank" rel="noreferrer" className="cursor-pointer">
                  <img src={url} alt="" className="aspect-square w-full rounded-lg object-cover" loading="lazy" />
                </a>
              ))}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

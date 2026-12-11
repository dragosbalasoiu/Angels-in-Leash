import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, usePaginatedQuery } from "convex/react";
import { format, parseISO } from "date-fns";
import { ro } from "date-fns/locale";
import { Inbox, Mail, MailOpen, Phone, Reply, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel";
import AdminHeader from "@/components/admin/admin-header.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { errorMessage } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

export const Route = createFileRoute("/admin/mesaje")({
  head: () => ({ meta: [{ title: "Mesaje" }] }),
  component: Page,
});

const PAGE = 25;

function sentLabel(iso: string): string {
  return format(parseISO(iso), "d MMM yyyy, HH:mm", { locale: ro });
}

function MessageCard({ message }: { message: Doc<"contactMessages"> }) {
  const setRead = useMutation(api.admin.messages.setRead);
  const remove = useMutation(api.admin.messages.remove);

  const toggle = async () => {
    try {
      await setRead({ id: message._id, read: !message.read });
    } catch (error) {
      toast.error(errorMessage(error, "Mesajul nu a putut fi actualizat."));
    }
  };

  const reply = () => {
    // Opening the reply counts as reading the message.
    if (!message.read) void setRead({ id: message._id, read: true });
  };

  return (
    <article className={cn("space-y-3 rounded-2xl border bg-card p-5", !message.read && "border-primary/40 ring-1 ring-primary/20")}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold">
            {!message.read ? <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="Necitit" /> : null}
            <span className="truncate">{message.name}</span>
          </p>
          <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
            <a href={`mailto:${message.email}`} className="cursor-pointer truncate hover:text-foreground">
              {message.email}
            </a>
            {message.phone ? (
              <a href={`tel:${message.phone}`} className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground">
                <Phone className="size-3" aria-hidden />
                {message.phone}
              </a>
            ) : null}
          </p>
        </div>
        <time dateTime={message.sentAt} className="shrink-0 font-mono text-xs text-muted-foreground">
          {sentLabel(message.sentAt)}
        </time>
      </header>
      <p className="text-sm whitespace-pre-wrap text-pretty">{message.message}</p>
      <footer className="flex flex-wrap gap-2">
        <Button
          size="sm"
          render={<a href={`mailto:${message.email}?subject=${encodeURIComponent("Re: mesajul tău")}`} onClick={reply} />}
          nativeButton={false}
        >
          <Reply aria-hidden />
          Răspunde
        </Button>
        <Button size="sm" variant="secondary" onClick={() => void toggle()}>
          {message.read ? <Mail aria-hidden /> : <MailOpen aria-hidden />}
          {message.read ? "Marchează necitit" : "Marchează citit"}
        </Button>
        <ConfirmAction
          trigger={
            <Button size="sm" variant="ghost" className="text-destructive">
              <Trash2 aria-hidden />
              Șterge
            </Button>
          }
          title="Ștergi mesajul?"
          description={`Mesajul de la ${message.name} se șterge definitiv.`}
          onConfirm={async () => {
            try {
              await remove({ id: message._id });
            } catch (error) {
              toast.error(errorMessage(error, "Mesajul nu a putut fi șters."));
            }
          }}
        />
      </footer>
    </article>
  );
}

function Page() {
  const [filter, setFilter] = useState<"necitite" | "toate">("necitite");
  const unreadOnly = filter === "necitite";
  const { results, status, loadMore } = usePaginatedQuery(api.admin.messages.list, { unreadOnly }, { initialNumItems: PAGE });

  return (
    <div className="mx-auto max-w-3xl">
      <AdminHeader title="Mesaje" description="Ce au trimis vizitatorii prin formularul de contact." />
      <Tabs value={filter} onValueChange={(v: string) => setFilter(v === "toate" ? "toate" : "necitite")}>
        <TabsList className="mx-auto mb-6">
          <TabsTrigger value="necitite" className="cursor-pointer px-4">
            Necitite
          </TabsTrigger>
          <TabsTrigger value="toate" className="cursor-pointer px-4">
            Toate
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {status === "LoadingFirstPage" ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : status === "Exhausted" && results.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox />
            </EmptyMedia>
            <EmptyTitle>{unreadOnly ? "Niciun mesaj necitit" : "Niciun mesaj încă"}</EmptyTitle>
            <EmptyDescription>
              {unreadOnly ? "Ai citit tot. Mesajele vechi sunt la Toate." : "Mesajele trimise din pagina de contact apar aici."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-4">
          {results.map((m) => (
            <MessageCard key={m._id} message={m} />
          ))}
          {status === "CanLoadMore" || status === "LoadingMore" ? (
            <div className="flex justify-center">
              <Button variant="secondary" disabled={status === "LoadingMore"} onClick={() => loadMore(PAGE)}>
                Mai multe mesaje
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

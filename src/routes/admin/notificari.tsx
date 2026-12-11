import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useAction, useMutation, useQuery } from "convex/react";
import { format, parseISO } from "date-fns";
import { ro } from "date-fns/locale";
import { BellRing, FileText, Pencil, Plus, Send, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { EVENT_INFO, RECIPIENT_LABELS, type NotificationEvent } from "@/convex/shared/notifications.ts";
import AdminHeader from "@/components/admin/admin-header.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { errorMessage } from "@/lib/format.ts";
import RuleDialog from "./-components/rule-dialog.tsx";
import TemplateDialog from "./-components/template-dialog.tsx";

export const Route = createFileRoute("/admin/notificari")({
  head: () => ({ meta: [{ title: "Notificări" }] }),
  component: Page,
});

const STATUS = {
  trimis: { label: "Trimis", variant: "default" },
  sarit: { label: "Sărit", variant: "secondary" },
  esuat: { label: "Eșuat", variant: "destructive" },
} as const;

function eventLabel(event: string): string {
  return event in EVENT_INFO ? EVENT_INFO[event as NotificationEvent].label : event;
}

function ruleSummary(rule: Doc<"notificationRules">): string {
  const info = event_info(rule.event);
  const when = info?.scheduled ? (rule.daysBefore === 0 ? "în ziua evenimentului" : `cu ${rule.daysBefore} zile înainte`) : "imediat";
  return `${when} · ${RECIPIENT_LABELS[rule.recipient]}`;
}

function event_info(event: string) {
  return event in EVENT_INFO ? EVENT_INFO[event as NotificationEvent] : undefined;
}

function Page() {
  const data = useQuery(api.admin.notifications.overview);
  const createDefaults = useMutation(api.admin.notifications.createDefaults);
  const removeTemplate = useMutation(api.admin.notifications.removeTemplate);
  const removeRule = useMutation(api.admin.notifications.removeRule);
  const setEnabled = useMutation(api.admin.notifications.setRuleEnabled);
  const log = useQuery(api.notifications.collect.recentLog);
  const sendTest = useAction(api.notifications.send.sendTest);
  const [testing, setTesting] = useState<string | null>(null);
  const [template, setTemplate] = useState<{ open: boolean; value: Doc<"notificationTemplates"> | null }>({ open: false, value: null });
  const [rule, setRule] = useState<{ open: boolean; value: Doc<"notificationRules"> | null }>({ open: false, value: null });

  const run = async (action: () => Promise<unknown>, fallback: string) => {
    try {
      await action();
    } catch (error) {
      toast.error(errorMessage(error, fallback));
    }
  };

  const sendTestEmail = async (id: Id<"notificationRules">) => {
    setTesting(id);
    try {
      await sendTest({ rule: id });
      toast.success("Emailul de test a fost trimis.");
    } catch (error) {
      toast.error(errorMessage(error, "Emailul de test nu a putut fi trimis."));
    } finally {
      setTesting(null);
    }
  };

  if (data === undefined) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  const { templates, rules } = data;
  const templateName = (id: string) => templates.find((t) => t._id === id)?.name ?? "—";

  if (templates.length === 0 && rules.length === 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <AdminHeader title="Notificări" description="Emailuri automate pentru tratamente, monte, fătări și rezervări." />
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BellRing />
            </EmptyMedia>
            <EmptyTitle>Nicio notificare configurată</EmptyTitle>
            <EmptyDescription>Pornește de la șabloane gata făcute. Regulile vin oprite, le pornești tu când ești gata.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => void run(() => createDefaults({}), "Șabloanele nu au putut fi create.")}>
              <Sparkles aria-hidden />
              Creează șabloanele de pornire
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <AdminHeader title="Notificări" description="Emailuri automate pentru tratamente, monte, fătări și rezervări." />

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Reguli</h2>
          <Button size="sm" disabled={templates.length === 0} onClick={() => setRule({ open: true, value: null })}>
            <Plus aria-hidden />
            Regulă nouă
          </Button>
        </div>
        {rules.length === 0 ? <p className="text-sm text-muted-foreground">Nicio regulă încă.</p> : null}
        <ul className="space-y-3">
          {rules.map((r) => (
            <li key={r._id} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
              <Switch
                checked={r.enabled}
                aria-label={`Pornește regula ${eventLabel(r.event)}`}
                onCheckedChange={(checked) => void run(() => setEnabled({ id: r._id, enabled: checked }), "Regula nu a putut fi schimbată.")}
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{eventLabel(r.event)}</p>
                <p className="text-sm text-muted-foreground">
                  {ruleSummary(r)} · Șablon: {templateName(r.template)}
                </p>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="secondary" disabled={testing === r._id} onClick={() => void sendTestEmail(r._id)}>
                  {testing === r._id ? <Spinner /> : <Send aria-hidden />}
                  Trimite test către mine
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setRule({ open: true, value: r })}>
                  <Pencil aria-hidden />
                  Editează
                </Button>
                <ConfirmAction
                  trigger={
                    <Button size="icon-sm" variant="ghost" className="text-destructive" aria-label="Șterge regula">
                      <Trash2 aria-hidden />
                    </Button>
                  }
                  title="Ștergi regula?"
                  description="Emailurile acestei reguli nu se mai trimit."
                  onConfirm={() => run(() => removeRule({ id: r._id }), "Regula nu a putut fi ștearsă.")}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Șabloane</h2>
          <Button size="sm" variant="secondary" onClick={() => setTemplate({ open: true, value: null })}>
            <Plus aria-hidden />
            Șablon nou
          </Button>
        </div>
        <ul className="space-y-3">
          {templates.map((t) => (
            <li key={t._id} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
              <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{t.name}</p>
                <p className="truncate text-sm text-muted-foreground">{t.subject}</p>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setTemplate({ open: true, value: t })}>
                  <Pencil aria-hidden />
                  Editează
                </Button>
                <ConfirmAction
                  trigger={
                    <Button size="icon-sm" variant="ghost" className="text-destructive" aria-label="Șterge șablonul">
                      <Trash2 aria-hidden />
                    </Button>
                  }
                  title="Ștergi șablonul?"
                  description={`Șablonul „${t.name}” se șterge definitiv.`}
                  onConfirm={() => run(() => removeTemplate({ id: t._id }), "Șablonul nu a putut fi șters.")}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Jurnal de trimiteri</h2>
        {log === undefined ? (
          <Skeleton className="h-24 w-full rounded-2xl" />
        ) : log.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nimic trimis încă. Verificarea rulează zilnic.</p>
        ) : (
          <ul className="divide-y rounded-2xl border bg-card">
            {log.map((entry) => (
              <li key={entry._id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm">
                <Badge variant={STATUS[entry.status].variant}>{STATUS[entry.status].label}</Badge>
                <span className="min-w-0 flex-1 truncate">
                  {entry.subject ?? eventLabel(entry.event)}
                  {entry.to ? <span className="text-muted-foreground"> · {entry.to}</span> : null}
                  {entry.test ? <span className="text-muted-foreground"> · test</span> : null}
                  {entry.reason ? <span className="block text-xs text-muted-foreground">{entry.reason}</span> : null}
                </span>
                <time dateTime={entry.sentAt} className="font-mono text-xs text-muted-foreground">
                  {format(parseISO(entry.sentAt), "d MMM, HH:mm", { locale: ro })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>

      <TemplateDialog open={template.open} onOpenChange={(open) => setTemplate((s) => ({ ...s, open }))} template={template.value} />
      <RuleDialog open={rule.open} onOpenChange={(open) => setRule((s) => ({ ...s, open }))} rule={rule.value} templates={templates} />
    </div>
  );
}

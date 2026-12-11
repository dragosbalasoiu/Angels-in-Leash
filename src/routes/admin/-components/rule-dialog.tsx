import { useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel";
import {
  EVENT_INFO,
  NOTIFICATION_EVENTS,
  NOTIFICATION_RECIPIENTS,
  RECIPIENT_LABELS,
  type NotificationEvent,
  type NotificationRecipient,
} from "@/convex/shared/notifications.ts";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";

function isEvent(value: string): value is NotificationEvent {
  return NOTIFICATION_EVENTS.some((e) => e === value);
}

function isRecipient(value: string): value is NotificationRecipient {
  return NOTIFICATION_RECIPIENTS.some((r) => r === value);
}

export default function RuleDialog({
  open,
  onOpenChange,
  rule,
  templates,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule: Doc<"notificationRules"> | null;
  templates: Doc<"notificationTemplates">[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <RuleForm key={rule?._id ?? "new"} rule={rule} templates={templates} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function RuleForm({ rule, templates, onDone }: { rule: Doc<"notificationRules"> | null; templates: Doc<"notificationTemplates">[]; onDone: () => void }) {
  const save = useMutation(api.admin.notifications.saveRule);
  const [event, setEvent] = useState<NotificationEvent>(rule && isEvent(rule.event) ? rule.event : "vaccin");
  const [days, setDays] = useState(String(rule?.daysBefore ?? 7));
  const [recipient, setRecipient] = useState<NotificationRecipient>(rule?.recipient ?? "proprietar");
  const [template, setTemplate] = useState<string>(rule?.template ?? templates[0]?._id ?? "");
  const [busy, setBusy] = useState(false);
  const scheduled = EVENT_INFO[event].scheduled;

  const submit = async () => {
    const chosen = templates.find((t) => t._id === template);
    if (!chosen) {
      toast.error("Alege un șablon.");
      return;
    }
    setBusy(true);
    try {
      await save({
        id: rule?._id,
        event,
        daysBefore: scheduled ? Number(days) : 0,
        recipient,
        template: chosen._id,
        enabled: rule?.enabled ?? false,
      });
      toast.success("Regula a fost salvată.");
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Regula nu a putut fi salvată."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{rule ? "Editează regula" : "Regulă nouă"}</DialogTitle>
        <DialogDescription>Alege când se trimite emailul, cui și cu ce text.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="rule-event">Eveniment</FieldLabel>
          <NativeSelect
            id="rule-event"
            className="w-full"
            value={event}
            onChange={(e) => {
              if (isEvent(e.target.value)) setEvent(e.target.value);
            }}
          >
            {NOTIFICATION_EVENTS.map((e) => (
              <NativeSelectOption key={e} value={e}>
                {EVENT_INFO[e].label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        {scheduled ? (
          <Field>
            <FieldLabel htmlFor="rule-days">Zile de avans</FieldLabel>
            <Input id="rule-days" type="number" inputMode="numeric" min={0} max={365} value={days} onChange={(e) => setDays(e.target.value)} />
            <FieldDescription>Cu câte zile înainte de dată se trimite emailul.</FieldDescription>
          </Field>
        ) : (
          <p className="text-sm text-muted-foreground">Acest email se trimite imediat ce are loc evenimentul.</p>
        )}
        <Field>
          <FieldLabel htmlFor="rule-recipient">Destinatar</FieldLabel>
          <NativeSelect
            id="rule-recipient"
            className="w-full"
            value={recipient}
            onChange={(e) => {
              if (isRecipient(e.target.value)) setRecipient(e.target.value);
            }}
          >
            {NOTIFICATION_RECIPIENTS.map((r) => (
              <NativeSelectOption key={r} value={r}>
                {RECIPIENT_LABELS[r]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="rule-template">Șablon</FieldLabel>
          <NativeSelect id="rule-template" className="w-full" value={template} onChange={(e) => setTemplate(e.target.value)}>
            {templates.map((t) => (
              <NativeSelectOption key={t._id} value={t._id}>
                {t.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldDescription>Câmpuri disponibile: {EVENT_INFO[event].fields.map((f) => `{${f}}`).join(", ")}</FieldDescription>
        </Field>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onDone}>
          Anulează
        </Button>
        <Button disabled={busy} onClick={() => void submit()}>
          {busy ? <Spinner /> : null}
          Salvează
        </Button>
      </DialogFooter>
    </>
  );
}

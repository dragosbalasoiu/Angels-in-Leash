import { useState } from "react";
import { Link } from "@tanstack/react-router";
import type { FunctionReturnType } from "convex/server";
import { useMutation } from "convex/react";
import { Archive, ChevronDown, FileSignature, Mail, MapPin, Phone, Puzzle, Trash2, Undo2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import type { Sex, WaitlistStatus } from "@/convex/shared/validators.ts";
import ConfirmAction from "@/components/confirm-action.tsx";
import SendContractDialog from "@/components/contract/send-contract-dialog.tsx";
import CollarDot from "@/components/dog/collar-dot.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { errorMessage } from "@/lib/format.ts";
import { CONTRACT_STATUS_LABEL, SEX_LABEL, SEX_PREF_LABEL, WAITLIST_STATUS_LABEL, WAITLIST_STATUS_TONE } from "@/lib/labels.ts";
import AllocateDialog from "./allocate-dialog.tsx";

export type WaitlistRow = FunctionReturnType<typeof api.admin.waitlist.list>[number];
export type LitterOption = { _id: Id<"litters">; name: string };

const MANUAL: WaitlistStatus[] = ["in_asteptare", "confirmat", "anulat"];

function formatInstant(iso: string) {
  return new Date(iso).toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric" });
}

export default function EntryCard({ entry, litters }: { entry: WaitlistRow; litters: LitterOption[] }) {
  const kennel = useKennel();
  const setStatus = useMutation(api.admin.waitlist.setStatus);
  const update = useMutation(api.admin.waitlist.update);
  const unallocate = useMutation(api.admin.waitlist.unallocate);
  const archive = useMutation(api.admin.waitlist.archive);
  const convertToOwner = useMutation(api.admin.waitlist.convertToOwner);
  const remove = useMutation(api.admin.waitlist.remove);
  const [allocating, setAllocating] = useState(false);
  const [sendingContract, setSendingContract] = useState(false);
  const [note, setNote] = useState(entry.breederNote ?? "");
  const archived = entry.status === "arhivat";

  const run = async (fn: () => Promise<unknown>, ok: string, fail: string) => {
    try {
      await fn();
      toast.success(ok);
    } catch (error) {
      toast.error(errorMessage(error, fail));
    }
  };

  const contact = [
    entry.email ? { icon: Mail, label: entry.email, href: `mailto:${entry.email}` } : null,
    entry.phone ? { icon: Phone, label: entry.phone, href: `tel:${entry.phone}` } : null,
    entry.city ? { icon: MapPin, label: entry.city, href: null } : null,
  ].filter((c) => c !== null);

  return (
    <article className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{entry.name}</h3>
            <StatusBadge tone={WAITLIST_STATUS_TONE[entry.status]}>{WAITLIST_STATUS_LABEL[entry.status]}</StatusBadge>
            {entry.profile ? <StatusBadge tone="info">Profil {entry.profile}</StatusBadge> : null}
            {entry.depositPaid ? <StatusBadge tone="ok">Avans plătit</StatusBadge> : null}
            {entry.contractStatus ? <StatusBadge tone="neutral">Contract {CONTRACT_STATUS_LABEL[entry.contractStatus]}</StatusBadge> : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {entry.litter?.name ?? "Fără fătare"} · {SEX_PREF_LABEL[entry.sexPref]} · cerut pe {formatInstant(entry.requestedAt)}
          </p>
        </div>
        {!archived ? (
          <NativeSelect
            aria-label="Starea rezervării"
            value={MANUAL.includes(entry.status) ? entry.status : ""}
            onChange={(e) => {
              const next = MANUAL.find((s) => s === e.target.value);
              if (next) void run(() => setStatus({ id: entry._id, status: next }), "Starea a fost schimbată.", "Starea nu a putut fi schimbată.");
            }}
          >
            {!MANUAL.includes(entry.status) ? <NativeSelectOption value="">{WAITLIST_STATUS_LABEL[entry.status]}</NativeSelectOption> : null}
            {MANUAL.map((s) => (
              <NativeSelectOption key={s} value={s}>
                {WAITLIST_STATUS_LABEL[s]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : null}
      </header>

      {contact.length > 0 ? (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {contact.map((c) => (
            <li key={c.label} className="flex items-center gap-1.5">
              <c.icon className="size-3.5 text-primary" aria-hidden />
              {c.href ? (
                <a href={c.href} className="cursor-pointer hover:underline">
                  {c.label}
                </a>
              ) : (
                c.label
              )}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-muted/60 p-3">
        {entry.puppy ? (
          <Link
            to="/admin/caini/$dogId"
            params={{ dogId: entry.puppy._id }}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm font-medium hover:underline"
          >
            {entry.puppy.collar ? <CollarDot hex={entry.puppy.collar.hex} label={entry.puppy.collar.label} /> : null}
            <span className="truncate">Pui: {dogDisplayName(entry.puppy)}</span>
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm">
            <NativeSelect
              size="sm"
              aria-label="Fătarea"
              disabled={archived}
              value={entry.litter?._id ?? ""}
              onChange={(e) => {
                const litter = litters.find((l) => l._id === e.target.value)?._id ?? null;
                void run(() => update({ id: entry._id, litter }), "Fătarea a fost schimbată.", "Nu s-a putut salva.");
              }}
            >
              <NativeSelectOption value="">Fără fătare</NativeSelectOption>
              {litters.map((l) => (
                <NativeSelectOption key={l._id} value={l._id}>
                  {l.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <span className="text-muted-foreground">Sex pui:</span>
            <NativeSelect
              size="sm"
              aria-label="Sexul puiului"
              disabled={archived}
              value={entry.puppySex ?? ""}
              onChange={(e) => {
                const v = e.target.value;
                const sex: Sex | null = v === "mascul" || v === "femela" ? v : null;
                void run(() => update({ id: entry._id, puppySex: sex }), "Salvat.", "Nu s-a putut salva.");
              }}
            >
              <NativeSelectOption value="">Nestabilit</NativeSelectOption>
              <NativeSelectOption value="mascul">{SEX_LABEL.mascul}</NativeSelectOption>
              <NativeSelectOption value="femela">{SEX_LABEL.femela}</NativeSelectOption>
            </NativeSelect>
          </div>
        )}
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox
            checked={entry.depositPaid}
            disabled={archived}
            onCheckedChange={(checked) =>
              void run(() => update({ id: entry._id, depositPaid: checked === true }), "Salvat.", "Nu s-a putut salva.")
            }
          />
          Avans plătit
        </label>
      </div>

      {!archived ? (
        <div className="flex flex-wrap gap-2">
          {entry.status !== "anulat" ? (
            <Button size="sm" onClick={() => setAllocating(true)} disabled={!entry.litter}>
              <Puzzle aria-hidden />
              {entry.puppy ? "Schimbă puiul" : "Sugestii și alocare"}
            </Button>
          ) : null}
          {entry.puppy ? (
            <>
              <Button size="sm" variant="secondary" onClick={() => void run(() => unallocate({ id: entry._id }), "Puiul a fost scos din rezervare.", "Nu s-a putut.")}>
                <Undo2 aria-hidden />
                Scoate puiul
              </Button>
              <ConfirmAction
                trigger={
                  <Button size="sm" variant="secondary">
                    <Archive aria-hidden />
                    Arhivează (predat)
                  </Button>
                }
                title="Arhivezi rezervarea?"
                description={`Puiul trece la „La proprietar” și e legat de contul lui ${entry.name}${entry.hasAccount ? "" : " (contul se activează când intră cu emailul din rezervare)"}. Acțiunea nu poate fi anulată.`}
                confirmLabel="Arhivează"
                onConfirm={() => run(() => archive({ id: entry._id }), "Rezervarea a fost arhivată.", "Arhivarea nu a reușit.")}
              />
            </>
          ) : entry.contractStatus ? null : (
            <ConfirmAction
              trigger={
                <Button size="sm" variant="ghost" className="text-destructive">
                  <Trash2 aria-hidden />
                  Șterge
                </Button>
              }
              title="Ștergi cererea?"
              description="Folosește pentru spam sau dubluri. Pentru o rezervare reală, schimbă starea în „Anulat”."
              onConfirm={() => run(() => remove({ id: entry._id }), "Cererea a fost ștearsă.", "Ștergerea nu a reușit.")}
            />
          )}
          {(entry.status === "confirmat" || entry.status === "alocat") && !entry.hasOwnerUser ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void run(
                  () => convertToOwner({ id: entry._id }),
                  "Contul de proprietar a fost creat și asociat rezervării.",
                  "Contul nu a putut fi creat.",
                )
              }
            >
              <UserPlus aria-hidden />
              Creează cont proprietar
            </Button>
          ) : null}
          {kennel.features.contracts && entry.status !== "anulat" && entry.litter && (!entry.contractStatus || entry.contractStatus === "anulat") ? (
            <Button size="sm" variant="outline" onClick={() => setSendingContract(true)}>
              <FileSignature aria-hidden />
              Generează contract
            </Button>
          ) : null}
          {!entry.litter && entry.status !== "anulat" ? (
            <p className="self-center text-xs text-muted-foreground">Alege o fătare ca să poți aloca un pui.</p>
          ) : null}
        </div>
      ) : null}

      <Collapsible>
        <CollapsibleTrigger className="group flex cursor-pointer items-center gap-1 text-sm font-medium text-primary">
          <ChevronDown className="size-4 transition-transform group-data-[panel-open]:rotate-180" aria-hidden />
          Răspunsuri și notițe
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 pt-3">
          {entry.message ? (
            <p className="rounded-xl border-l-2 border-primary/50 bg-muted/40 p-3 text-sm whitespace-pre-line">{entry.message}</p>
          ) : null}
          {entry.buyerAnswers.length > 0 ? (
            <div className="space-y-2">
              <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
                Compatibilitate · A {entry.profileCounts.A} · B {entry.profileCounts.B} · C {entry.profileCounts.C}
              </p>
              <dl className="space-y-2 text-sm">
                {entry.buyerAnswers.map((a) => (
                  <div key={a._id} className="rounded-lg border p-2.5">
                    <dt className="font-medium">{a.label}</dt>
                    <dd className="flex gap-2 pt-1 text-muted-foreground">
                      <span className="font-mono text-primary">{a.letter}</span>
                      {a.text}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
          {entry.answers.filter((a) => !/^[ABC][.)]/.test(a.answer)).length > 0 ? (
            <dl className="space-y-2 text-sm">
              {entry.answers
                .filter((a) => !/^[ABC][.)]/.test(a.answer))
                .map((a, i) => (
                  <div key={i} className="rounded-lg border p-2.5">
                    <dt className="font-medium">{a.question}</dt>
                    <dd className="pt-1 whitespace-pre-line text-muted-foreground">{a.answer || "–"}</dd>
                  </div>
                ))}
            </dl>
          ) : null}
          <div className="space-y-2">
            <label htmlFor={`note-${entry._id}`} className="text-sm font-medium">
              Notițele crescătorului
            </label>
            <Textarea
              id={`note-${entry._id}`}
              rows={3}
              value={note}
              disabled={archived}
              onChange={(e) => setNote(e.target.value)}
            />
            {note !== (entry.breederNote ?? "") ? (
              <Button size="sm" onClick={() => void run(() => update({ id: entry._id, breederNote: note }), "Notița a fost salvată.", "Nu s-a putut salva.")}>
                Salvează notița
              </Button>
            ) : null}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {allocating ? (
        <AllocateDialog entryId={entry._id} buyerName={entry.name} open={allocating} onOpenChange={setAllocating} />
      ) : null}
      {sendingContract ? (
        <SendContractDialog open={sendingContract} onOpenChange={setSendingContract} initialWaitlistId={entry._id} />
      ) : null}
    </article>
  );
}

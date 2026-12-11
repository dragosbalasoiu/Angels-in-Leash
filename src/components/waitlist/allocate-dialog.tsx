import { useMutation, useQuery } from "convex/react";
import { Ban, Check, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import CollarDot from "@/components/dog/collar-dot.tsx";
import DogAvatar from "@/components/dog/dog-avatar.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { errorMessage } from "@/lib/format.ts";
import { LEVEL_LABEL, SEX_LABEL } from "@/lib/labels.ts";
import { cn } from "@/lib/utils.ts";
import type { Tone } from "@/lib/labels.ts";

function percentTone(p: number): Tone {
  if (p >= 80) return "ok";
  if (p >= 55) return "wait";
  return "alert";
}

/** Puppy suggestions ranked by compatibility, with one-click allocation. */
export default function AllocateDialog({
  entryId,
  buyerName,
  open,
  onOpenChange,
}: {
  entryId: Id<"waitlist">;
  buyerName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const data = useQuery(api.admin.waitlist.suggestions, open ? { id: entryId } : "skip");
  const allocate = useMutation(api.admin.waitlist.allocate);

  const pick = async (puppy: Id<"dogs">) => {
    try {
      await allocate({ id: entryId, puppy });
      toast.success("Puiul a fost alocat.");
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, "Alocarea nu a reușit."));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Alocă un pui pentru {buyerName}</DialogTitle>
          <DialogDescription>
            Sugestii din fătarea cerută, după temperamentul puiului și profilul cumpărătorului.
          </DialogDescription>
        </DialogHeader>
        {data === undefined ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <StatusBadge tone="info">Profil {data.profile ?? "necunoscut"}</StatusBadge>
              <StatusBadge tone="neutral">Familie {data.family ?? "–"}</StatusBadge>
              <StatusBadge tone="neutral">Mediu {data.environment ?? "–"}</StatusBadge>
              <span className="font-mono text-muted-foreground">
                A {data.counts.A} · B {data.counts.B} · C {data.counts.C}
              </span>
            </div>
            {data.rows.length === 0 ? (
              <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                Niciun pui disponibil care să corespundă fătării și sexului cerut.
              </p>
            ) : (
              <ul className="space-y-2">
                {data.rows.map((r) => (
                  <li
                    key={r.puppy._id}
                    className={cn(
                      "flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3",
                      r.match?.excluded && "opacity-70",
                    )}
                  >
                    <DogAvatar url={r.puppy.photoUrl} name={r.puppy.name} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="flex items-center gap-1.5 truncate font-medium">
                        {r.puppy.collar ? <CollarDot hex={r.puppy.collar.hex} label={r.puppy.collar.label} /> : null}
                        <span className="truncate">{dogDisplayName(r.puppy)}</span>
                      </p>
                      <div className="flex flex-wrap gap-1">
                        <StatusBadge tone="neutral">{SEX_LABEL[r.puppy.sex]}</StatusBadge>
                        <StatusBadge tone="neutral">{r.level ? `Nivel ${LEVEL_LABEL[r.level]}` : "Netestat"}</StatusBadge>
                      </div>
                      {r.match?.excluded ? (
                        <p className="flex items-center gap-1 text-xs text-destructive">
                          <Ban className="size-3" aria-hidden />
                          Exclus: {r.match.reason}
                        </p>
                      ) : null}
                    </div>
                    {r.match && !r.match.excluded ? (
                      <StatusBadge tone={percentTone(r.match.percent)} className="font-mono text-sm">
                        {r.match.percent}%
                      </StatusBadge>
                    ) : null}
                    {r.allocatedHere ? (
                      <StatusBadge tone="info">
                        <Check className="size-3" aria-hidden />
                        Alocat
                      </StatusBadge>
                    ) : (
                      <Button size="sm" variant={r.match?.excluded ? "ghost" : "default"} onClick={() => void pick(r.puppy._id)}>
                        Alocă
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="mt-0.5 size-3 shrink-0" aria-hidden />
              Procentul e orientativ. Puii fără test de temperament apar fără procent; îi poți testa din pagina Temperament.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

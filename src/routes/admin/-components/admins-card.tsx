import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ShieldCheck, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import SettingsCard from "@/components/account/settings-card.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/lib/format.ts";

/** Lists breeder admins and allows promoting/pre-authorizing or demoting them. */
export default function AdminsCard({
  title = "Administratori",
  description = "Utilizatorii cu rol de administrator au acces complet la panoul de administrare.",
}: {
  title?: string;
  description?: string;
}) {
  const admins = useQuery(api.admin.settings.listAdmins);
  const promote = useMutation(api.admin.settings.promoteToAdmin);
  const demote = useMutation(api.admin.settings.demoteAdmin);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (!email.trim()) return;
    setBusy(true);
    try {
      await promote({ email: email.trim(), name: name.trim() || undefined });
      toast.success("Administrator adăugat.");
      setEmail("");
      setName("");
    } catch (error) {
      toast.error(errorMessage(error, "Nu am putut adăuga administratorul."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsCard title={title} description={description}>
      <div className="space-y-4">
        {admins === undefined ? (
          <Skeleton className="h-16 w-full" />
        ) : (
          <ul className="divide-y rounded-xl border">
            {admins.map((a) => (
              <li key={a._id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <ShieldCheck className="size-4 text-primary" aria-hidden />
                    <span>{a.name ?? a.email ?? "Administrator"}</span>
                    {a.isSelf ? <StatusBadge tone="ok">Tu</StatusBadge> : null}
                    {!a.hasAccount ? <StatusBadge tone="neutral">Nu s-a autentificat încă</StatusBadge> : null}
                  </p>
                  {a.email && a.name ? <p className="text-xs text-muted-foreground">{a.email}</p> : null}
                </div>
                {!a.isSelf ? (
                  <ConfirmAction
                    trigger={
                      <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive">
                        <UserMinus aria-hidden />
                        Retrage admin
                      </Button>
                    }
                    title="Retragi rolul de administrator?"
                    description={`„${a.name ?? a.email ?? "Utilizatorul"}” va deveni utilizator obișnuit (proprietar).`}
                    confirmLabel="Retrage rolul"
                    onConfirm={async () => {
                      try {
                        await demote({ userId: a._id });
                        toast.success("Rolul de admin a fost retras.");
                      } catch (error) {
                        toast.error(errorMessage(error, "Rolul nu a putut fi retras."));
                      }
                    }}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <Input
            type="email"
            placeholder="Email utilizator (existent sau nou)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            placeholder="Nume (opțional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sm:max-w-48"
          />
          <Button type="submit" variant="secondary" disabled={!email.trim() || busy}>
            {busy ? <Spinner /> : null}
            Adaugă admin
          </Button>
        </form>
      </div>
    </SettingsCard>
  );
}

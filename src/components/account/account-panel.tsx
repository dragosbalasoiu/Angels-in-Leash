import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Authenticated, AuthLoading, useConvex, useMutation, useQuery } from "convex/react";
import { Download, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import { TextField } from "@/components/admin/form-fields.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useAuth } from "@/hooks/use-auth.ts";
import { errorMessage } from "@/lib/format.ts";
import SettingsCard from "./settings-card.tsx";

const schema = z.object({
  name: z.string().trim().min(2, "Scrie numele complet.").max(120),
  phone: z.string().trim().max(40),
  city: z.string().trim().max(80),
});
type Values = z.infer<typeof schema>;

function ProfileForm({ initial, email, description }: { initial: Values; email: string | null; description: string }) {
  const save = useMutation(api.portal.account.updateProfile);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: initial });
  return (
    <SettingsCard title="Date de contact" description={description}>
      <form
        noValidate
        onSubmit={form.handleSubmit(async (values) => {
          try {
            await save({ name: values.name, phone: values.phone || undefined, city: values.city || undefined });
            form.reset(values);
            toast.success("Datele au fost salvate.");
          } catch (error) {
            toast.error(errorMessage(error, "Salvarea nu a reușit."));
          }
        })}
      >
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="acc-email">Email</FieldLabel>
            <Input id="acc-email" value={email ?? ""} disabled readOnly />
          </Field>
          <TextField control={form.control} name="name" label="Nume complet" placeholder="Ion Popescu" />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField control={form.control} name="phone" label="Telefon" type="tel" placeholder="0722 123 456" />
            <TextField control={form.control} name="city" label="Localitate" placeholder="Brașov" />
          </div>
          <Button type="submit" className="sm:w-fit sm:px-6" disabled={form.formState.isSubmitting || !form.formState.isDirty}>
            {form.formState.isSubmitting ? <Spinner /> : null}
            Salvează
          </Button>
        </FieldGroup>
      </form>
    </SettingsCard>
  );
}

function ExportCard() {
  const convex = useConvex();
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const data = await convex.query(api.portal.account.exportData, {});
      if (!data) return;
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `datele-mele-${data.exportedAt.slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(errorMessage(error, "Exportul nu a reușit."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <SettingsCard title="Datele mele" description="Descarcă tot ce avem salvat despre tine și câinii tăi, într-un fișier.">
      <Button variant="secondary" className="sm:w-fit" disabled={busy} onClick={() => void download()}>
        {busy ? <Spinner /> : <Download aria-hidden />}
        Descarcă datele
      </Button>
    </SettingsCard>
  );
}

function DeleteCard() {
  const remove = useMutation(api.portal.account.deleteAccount);
  const { signOut } = useAuth();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await remove({ confirm: "STERGE" });
      toast.success("Contul a fost șters.");
      await signOut({ returnTo: "/" });
    } catch (error) {
      toast.error(errorMessage(error, "Ștergerea nu a reușit."));
      setBusy(false);
    }
  };
  return (
    <SettingsCard
      title="Șterge contul"
      description="Datele tale de contact și cererile deschise se șterg. Câinii și contractele semnate rămân în registrul crescătorului, cum cere legea."
    >
      <Dialog onOpenChange={() => setTyped("")}>
        <DialogTrigger
          render={
            <Button variant="ghost" className="text-destructive sm:w-fit">
              <Trash2 aria-hidden />
              Șterge contul
            </Button>
          }
        />
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ștergi definitiv contul?</DialogTitle>
            <DialogDescription>Acțiunea nu poate fi anulată. Scrie STERGE ca să confirmi.</DialogDescription>
          </DialogHeader>
          <Input aria-label="Confirmare" placeholder="STERGE" value={typed} onChange={(e) => setTyped(e.target.value)} />
          <DialogFooter>
            <Button variant="destructive" disabled={typed.trim().toUpperCase() !== "STERGE" || busy} onClick={() => void run()}>
              {busy ? <Spinner /> : null}
              Șterge contul
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  );
}

function PanelSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-80 w-full rounded-2xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
    </div>
  );
}

function Panel() {
  const profile = useQuery(api.portal.account.profile);
  if (profile === undefined) return <PanelSkeleton />;
  if (profile === null) return null;
  const breeder = profile.role === "breeder";
  return (
    <div className="space-y-4">
      <ProfileForm
        email={profile.email}
        description={
          breeder
            ? "Numele și datele tale de contact ca administrator."
            : "Crescătorul le folosește ca să te contacteze despre pui."
        }
        initial={{ name: profile.name ?? "", phone: profile.phone ?? "", city: profile.city ?? "" }}
      />
      <ExportCard />
      {breeder ? null : <DeleteCard />}
    </div>
  );
}

/** Profile, data export and (owners only) account deletion. */
export default function AccountPanel() {
  return (
    <>
      <AuthLoading>
        <PanelSkeleton />
      </AuthLoading>
      <Authenticated>
        <Panel />
      </Authenticated>
    </>
  );
}

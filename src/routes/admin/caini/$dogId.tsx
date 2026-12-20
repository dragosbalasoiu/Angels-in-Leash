import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Dog, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import AdminHeader, { BackLink } from "@/components/admin/admin-header.tsx";
import DocumentsSection from "@/components/admin/documents-section.tsx";
import DogForm from "@/components/admin/dog-form.tsx";
import DogPhoto, { DogGallery } from "@/components/admin/dog-photo.tsx";
import HealthSection from "@/components/admin/health-section.tsx";
import UpdatesSection from "@/components/admin/updates-section.tsx";
import WeightSection from "@/components/admin/weight-section.tsx";
import HeatSection from "@/components/heat/heat-section.tsx";
import DogPedigree from "@/components/pedigree/dog-pedigree.tsx";
import CharacterSection from "@/components/temperament/character-view.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import CollarDot from "@/components/dog/collar-dot.tsx";
import StatusBadge from "@/components/status-badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { ageLabel, errorMessage, formatDate, formatLei } from "@/lib/format.ts";
import { DOG_STATUS_LABEL, DOG_STATUS_TONE, SEX_LABEL } from "@/lib/labels.ts";

export const Route = createFileRoute("/admin/caini/$dogId")({
  validateSearch: z.object({
    tab: z
      .enum(["profil", "sanatate", "greutati", "documente", "jurnal", "pedigree", "calduri", "caracter"])
      .optional()
      .catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Fișa câinelui" }] }),
  component: DogPage,
});

const TABS = [
  { value: "profil", label: "Profil" },
  { value: "sanatate", label: "Sănătate" },
  { value: "greutati", label: "Cântăriri" },
  { value: "pedigree", label: "Pedigree" },
  { value: "caracter", label: "Caracter" },
  { value: "calduri", label: "Călduri" },
  { value: "documente", label: "Documente" },
  { value: "jurnal", label: "Jurnal" },
] as const;

function DogPage() {
  const { dogId } = Route.useParams();
  const { tab = "profil" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { features } = useKennel();
  const dog = useQuery(api.admin.dogs.get, { dogId });
  const collars = useQuery(
    api.admin.litters.get,
    dog?.litter ? { litterId: dog.litter._id } : "skip",
  )?.collars;
  const remove = useMutation(api.admin.dogs.remove);
  const [editing, setEditing] = useState(false);

  if (dog === undefined) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="mx-auto h-9 w-72" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (dog === null) {
    return (
      <Empty className="mx-auto max-w-lg border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Dog />
          </EmptyMedia>
          <EmptyTitle>Câinele nu există</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link to="/admin/caini" />} nativeButton={false}>
            Înapoi la reproducători
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  const back = dog.litter ? (
    <BackLink to="/admin/fatari/$litterId" params={{ litterId: dog.litter._id }} label={`Fătarea ${dog.litter.name}`} />
  ) : (
    <BackLink to="/admin/caini" label="Reproducători" />
  );
  const afterDelete = () =>
    dog.litter
      ? navigate({ to: "/admin/fatari/$litterId", params: { litterId: dog.litter._id } })
      : navigate({ to: "/admin/caini" });

  // Heat register: every female (breeding females and female puppies).
  const showHeat = dog.sex === "femela";
  const showCharacter = dog.kind === "pui" && features.temperament;
  const tabs = TABS.filter(
    (t) => (t.value !== "calduri" || showHeat) && (t.value !== "caracter" || showCharacter),
  );
  const activeTab = tabs.some((t) => t.value === tab) ? tab : "profil";

  const facts: Array<[string, string | null, boolean?]> = [
    ["Sex", SEX_LABEL[dog.sex]],
    ["Născut", dog.birthDate ? `${formatDate(dog.birthDate)} (${ageLabel(dog.birthDate)})` : null],
    ["Tată", dog.sireLabel],
    ["Mamă", dog.damLabel],
    ["Culoare", dog.color],
    ["Nr. înregistrare", dog.registrationNo, true],
    ["Microcip", dog.microchip, true],
    ["Titluri", dog.titles],
    ["Teste de sănătate", dog.healthTests],
    ["Preț", dog.price ? formatLei(dog.price) : null, true],
    ["Proprietar", dog.ownerInfo ? (dog.ownerInfo.name ?? dog.ownerInfo.email) : null],
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <AdminHeader title={dogDisplayName(dog)} back={back} />

      {dog.siblings.length > 1 ? (
        <div className="mx-auto -mt-4 mb-6 flex max-w-xs flex-col items-center gap-1">
          <label htmlFor="sibling" className="text-xs text-muted-foreground">
            Alt pui din fătare
          </label>
          <NativeSelect
            id="sibling"
            className="w-full"
            value={dog._id}
            onChange={(e) => void navigate({ to: "/admin/caini/$dogId", params: { dogId: e.target.value } })}
          >
            {dog.siblings.map((s) => (
              <NativeSelectOption key={s._id} value={s._id}>
                {s.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      ) : null}

      <section className="mb-8 flex flex-col items-center gap-6 rounded-2xl border bg-card p-5 sm:flex-row sm:items-start">
        <DogPhoto dogId={dog._id} url={dog.photoUrl} name={dog.name} />
        <div className="w-full min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <StatusBadge tone={DOG_STATUS_TONE[dog.status]}>{DOG_STATUS_LABEL[dog.status]}</StatusBadge>
            <StatusBadge tone={dog.isPublic ? "ok" : "neutral"}>{dog.isPublic ? "Public" : "Ascuns pe site"}</StatusBadge>
            {dog.collar ? <CollarDot hex={dog.collar.hex} label={dog.collar.label} showLabel /> : null}
          </div>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {facts
              .filter(([, value]) => value)
              .map(([label, value, mono]) => (
                <div key={label} className="flex justify-between gap-3 border-b border-dashed pb-1.5">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className={mono ? "text-right font-mono" : "text-right"}>{value}</dd>
                </div>
              ))}
          </dl>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Editează
            </Button>
            <ConfirmAction
              trigger={
                <Button variant="ghost" size="sm" className="text-destructive">
                  <Trash2 aria-hidden />
                  Șterge
                </Button>
              }
              title={`Ștergi ${dogDisplayName(dog)}?`}
              description="Se șterg și sănătatea, greutățile, documentele, jurnalul și căldurile câinelui. Acțiunea nu poate fi anulată."
              onConfirm={async () => {
                try {
                  await remove({ dogId: dog._id });
                  toast.success("Câinele a fost șters.");
                  void afterDelete();
                } catch (error) {
                  toast.error(errorMessage(error, "Ștergerea nu a reușit."));
                }
              }}
            />
          </div>
        </div>
      </section>

      <Tabs
        value={activeTab}
        onValueChange={(value: string) => {
          const next = TABS.find((t) => t.value === value)?.value;
          void navigate({ search: { tab: next }, replace: true });
        }}
      >
        <TabsList className="mx-auto flex h-auto w-full max-w-full flex-wrap justify-center">
          {tabs.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="flex-none cursor-pointer px-3">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="profil" className="space-y-4 pt-4">
          <div className="rounded-2xl border bg-card p-5">
            <h2 className="mb-2 text-sm font-semibold">Descriere</h2>
            <p className="text-sm whitespace-pre-line text-muted-foreground">
              {dog.bio ?? "Fără descriere. Apasă „Editează” pentru a adăuga una."}
            </p>
          </div>
          <DogGallery dogId={dog._id} photos={dog.galleryPhotos} />
        </TabsContent>
        <TabsContent value="sanatate" className="pt-4">
          <HealthSection dogId={dog._id} />
        </TabsContent>
        <TabsContent value="greutati" className="pt-4">
          <WeightSection dogId={dog._id} birthDate={dog.birthDate} />
        </TabsContent>
        <TabsContent value="pedigree" className="pt-4">
          <DogPedigree dogId={dog._id} sex={dog.sex} isBreeder={dog.kind === "reproducator"} />
        </TabsContent>
        {showCharacter ? (
          <TabsContent value="caracter" className="pt-4">
            <CharacterSection dogId={dog._id} />
          </TabsContent>
        ) : null}
        {showHeat ? (
          <TabsContent value="calduri" className="pt-4">
            <HeatSection dogId={dog._id} />
          </TabsContent>
        ) : null}
        <TabsContent value="documente" className="pt-4">
          <DocumentsSection dogId={dog._id} />
        </TabsContent>
        <TabsContent value="jurnal" className="pt-4">
          <UpdatesSection dogId={dog._id} />
        </TabsContent>
      </Tabs>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editează {dogDisplayName(dog)}</DialogTitle>
          </DialogHeader>
          <DogForm
            kind={dog.kind}
            dogId={dog._id}
            initial={dog}
            collars={collars}
            onDone={() => setEditing(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

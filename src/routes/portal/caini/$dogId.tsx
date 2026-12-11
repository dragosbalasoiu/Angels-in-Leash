import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Authenticated, AuthLoading, useMutation, useQuery } from "convex/react";
import { Dog, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { api } from "@/convex/_generated/api.js";
import { BackLink } from "@/components/admin/admin-header.tsx";
import ConfirmAction from "@/components/confirm-action.tsx";
import DogAvatar from "@/components/dog/dog-avatar.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { useLocale } from "@/hooks/use-locale.ts";
import { dogDisplayName } from "@/lib/dog-name.ts";
import { ageLabel, errorMessage, formatDate } from "@/lib/format.ts";
import { SEX_LABEL } from "@/lib/labels.ts";
import ExternalPetDialog from "../-components/external-pet-dialog.tsx";
import OwnerCharacter from "../-components/owner-character.tsx";
import OwnerHealth from "../-components/owner-health.tsx";
import OwnerHeat from "../-components/owner-heat.tsx";
import { OwnerDocuments, OwnerJournal, OwnerPedigree } from "../-components/owner-records.tsx";
import OwnerWeights from "../-components/owner-weights.tsx";

const TAB_VALUES = ["jurnal", "greutati", "sanatate", "pedigree", "caracter", "calduri", "documente"] as const;
type TabValue = (typeof TAB_VALUES)[number];

export const Route = createFileRoute("/portal/caini/$dogId")({
  validateSearch: z.object({ tab: z.enum(TAB_VALUES).optional().catch(undefined) }),
  head: () => ({ meta: [{ title: "Câinele meu" }] }),
  component: Page,
});

const TABS: Array<{ value: TabValue; label: string }> = [
  { value: "jurnal", label: "Jurnal" },
  { value: "greutati", label: "Cântăriri" },
  { value: "sanatate", label: "Sănătate" },
  { value: "pedigree", label: "Pedigree" },
  { value: "caracter", label: "Caracter" },
  { value: "calduri", label: "Călduri" },
  { value: "documente", label: "Documente" },
];

function DogSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="mx-auto h-9 w-96 max-w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function DogProfile() {
  const { dogId } = Route.useParams();
  const { tab = "jurnal" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const locale = useLocale();
  const dog = useQuery(api.portal.dogs.get, { dogId });
  const removeExternal = useMutation(api.portal.dogs.removeExternal);
  const [editing, setEditing] = useState(false);
  const character = useQuery(
    api.portal.records.character,
    dog && dog.kind === "pui" ? { dogId: dog._id, locale } : "skip",
  );

  if (dog === undefined) return <DogSkeleton />;
  if (dog === null) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Dog />
          </EmptyMedia>
          <EmptyTitle>Câinele nu este în contul tău</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link to="/portal" />} nativeButton={false}>
            Înapoi la câinii mei
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  const isExternal = dog.kind === "extern";
  const showHeat = dog.sex === "femela" && (!isExternal || dog.trackHeat);
  const showCharacter = dog.kind === "pui" && Boolean(character);
  const tabs = TABS.filter(
    (t) =>
      (t.value !== "calduri" || showHeat) &&
      (t.value !== "caracter" || showCharacter) &&
      (!isExternal || (t.value !== "jurnal" && t.value !== "pedigree" && t.value !== "documente")),
  );
  const activeTab = tabs.some((t) => t.value === tab) ? tab : (tabs[0]?.value ?? "sanatate");
  const facts: Array<[string, string | null, boolean?]> = [
    ["Specie / Rasă", dog.speciesBreed],
    ["Sex", SEX_LABEL[dog.sex]],
    ["Născut", dog.birthDate ? `${formatDate(dog.birthDate)} (${ageLabel(dog.birthDate)})` : null],
    ["Tată", dog.sireLabel],
    ["Mamă", dog.damLabel],
    ["Fătarea", dog.litterName],
    ["Culoare", dog.color],
    ["Nr. înregistrare", dog.registrationNo, true],
    ["Microcip", dog.microchip, true],
    ["Titluri", dog.titles],
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-col items-center gap-6 rounded-2xl border bg-card p-5 sm:flex-row sm:items-start">
        <DogAvatar url={dog.photoUrl} name={dog.name} className="size-32 rounded-2xl sm:size-36" />
        <div className="w-full min-w-0 flex-1 space-y-4">
          <h1 className="text-center text-2xl font-semibold tracking-tight sm:text-left sm:text-3xl">{dogDisplayName(dog)}</h1>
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
          {dog.bio ? <p className="text-sm whitespace-pre-line text-muted-foreground">{dog.bio}</p> : null}
          {isExternal ? (
            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                <Pencil aria-hidden />
                Editează
              </Button>
              <ConfirmAction
                trigger={
                  <Button size="sm" variant="ghost" className="text-destructive">
                    <Trash2 aria-hidden />
                    Șterge
                  </Button>
                }
                title={`Ștergi ${dog.name}?`}
                description="Animalul și toate înregistrările lui (cântăriri, sănătate, călduri) vor fi șterse definitiv."
                confirmLabel="Șterge"
                onConfirm={async () => {
                  try {
                    await removeExternal({ dogId: dog._id });
                    toast.success("Animalul a fost șters.");
                    void navigate({ to: "/portal" });
                  } catch (error) {
                    toast.error(errorMessage(error, "Ștergerea nu a reușit."));
                  }
                }}
              />
            </div>
          ) : null}
        </div>
      </section>
      {isExternal && editing ? (
        <ExternalPetDialog
          open={editing}
          onOpenChange={setEditing}
          initial={{
            _id: dog._id,
            name: dog.name,
            speciesBreed: dog.speciesBreed,
            sex: dog.sex,
            birthDate: dog.birthDate,
            microchip: dog.microchip,
            trackHeat: dog.trackHeat,
          }}
        />
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={(value: string) => {
          const next = TAB_VALUES.find((t) => t === value);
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
        <TabsContent value="jurnal" className="pt-4">
          <OwnerJournal dogId={dog._id} />
        </TabsContent>
        <TabsContent value="greutati" className="pt-4">
          <OwnerWeights dogId={dog._id} birthDate={dog.birthDate} />
        </TabsContent>
        <TabsContent value="sanatate" className="pt-4">
          <OwnerHealth dogId={dog._id} />
        </TabsContent>
        <TabsContent value="pedigree" className="pt-4">
          <OwnerPedigree dogId={dog._id} />
        </TabsContent>
        {showCharacter ? (
          <TabsContent value="caracter" className="pt-4">
            <OwnerCharacter dogId={dog._id} />
          </TabsContent>
        ) : null}
        {showHeat ? (
          <TabsContent value="calduri" className="pt-4">
            <OwnerHeat dogId={dog._id} />
          </TabsContent>
        ) : null}
        <TabsContent value="documente" className="pt-4">
          <OwnerDocuments dogId={dog._id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Page() {
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <BackLink to="/portal" label="Câinii mei" />
      <AuthLoading>
        <DogSkeleton />
      </AuthLoading>
      <Authenticated>
        <DogProfile />
      </Authenticated>
    </div>
  );
}

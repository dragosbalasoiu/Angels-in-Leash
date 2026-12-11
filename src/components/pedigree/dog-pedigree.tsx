import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import type { Sex } from "@/convex/shared/validators.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import CoiSummary from "./coi-summary.tsx";
import MatingPlanner from "./mating-planner.tsx";
import PedigreeEditor from "./pedigree-editor.tsx";

/** Pedigree tab of the admin dog page: editable tree, COI and, for breeders, the planner. */
export default function DogPedigree({
  dogId,
  sex,
  isBreeder,
}: {
  dogId: Id<"dogs">;
  sex: Sex;
  isBreeder: boolean;
}) {
  const data = useQuery(api.admin.pedigree.forDog, { dogId });

  if (data === undefined) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (data === null) return null;

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <p className="text-center text-sm text-muted-foreground sm:text-left">
          Apasă pe o căsuță ca să scrii numele oficial. Părinții legați în fișă completează automat arborele; numele comune ambelor linii
          sunt evidențiate.
        </p>
        <CoiSummary coi={data.coi} ancestors={data.ancestors} />
        <PedigreeEditor target={{ dog: dogId }} cells={data.cells} conflicts={data.conflicts} />
      </section>

      {isBreeder ? (
        <section className="space-y-4 border-t pt-6">
          <div>
            <h3 className="font-semibold">Planificator de montă</h3>
            <p className="text-sm text-muted-foreground">Calculează COI-ul puilor pentru o împerechere, inclusiv cu un partener extern.</p>
          </div>
          <MatingPlanner sire={sex === "mascul" ? dogId : undefined} dam={sex === "femela" ? dogId : undefined} />
        </section>
      ) : null}
    </div>
  );
}

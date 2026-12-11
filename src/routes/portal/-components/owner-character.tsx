import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import MarkdownBody from "@/components/blog/markdown-body.tsx";
import { CharacterRadar } from "@/components/temperament/character-view.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useLocale } from "@/hooks/use-locale.ts";

/** Read-only character profile (radar chart + description) for the puppy's owner. */
export default function OwnerCharacter({ dogId }: { dogId: Id<"dogs"> }) {
  const locale = useLocale();
  const data = useQuery(api.portal.records.character, { dogId, locale });

  if (data === undefined) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }
  if (data === null) return null;

  return (
    <div className="space-y-5">
      {data.radar.length > 0 ? <CharacterRadar radar={data.radar} testedOn={data.testedOn} locale={locale} /> : null}
      {data.description ? (
        <div className="rounded-2xl border bg-card p-5">
          <h3 className="mb-3 text-sm font-semibold">
            {locale === "en" ? "Character description" : "Descrierea caracterului"}
          </h3>
          <MarkdownBody markdown={data.description} />
        </div>
      ) : null}
    </div>
  );
}

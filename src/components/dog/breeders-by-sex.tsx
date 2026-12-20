import BreederCard, { type PublicBreeder } from "@/components/dog/breeder-card.tsx";
import { useLocale } from "@/hooks/use-locale.ts";
import { cn } from "@/lib/utils.ts";

/** Renders breeding dogs grouped by sex (males first, then females) with editorial spacing. */
export default function BreedersBySex({
  dogs,
  headingAs: Heading = "h4",
  gridClassName = "grid gap-x-12 gap-y-14 md:grid-cols-2 lg:grid-cols-3",
}: {
  dogs: PublicBreeder[];
  headingAs?: "h3" | "h4";
  gridClassName?: string;
}) {
  const locale = useLocale();
  const groups = [
    {
      key: "mascul" as const,
      label: locale === "en" ? "Males" : "Masculi",
      items: dogs.filter((d) => d.sex === "mascul"),
    },
    {
      key: "femela" as const,
      label: locale === "en" ? "Females" : "Femele",
      items: dogs.filter((d) => d.sex === "femela"),
    },
  ].filter((g) => g.items.length > 0);

  if (groups.length === 0) return null;

  return (
    <div className="space-y-10">
      {groups.map((group) => (
        <div key={group.key} className="space-y-6">
          <div className="flex items-center gap-4">
            <Heading className="shrink-0 font-serif text-base font-medium tracking-[0.22em] uppercase text-[var(--luxury-gold,#c69b47)] sm:text-lg">
              {group.label}
            </Heading>
            <div className="h-px flex-1 bg-[var(--luxury-gold,#c69b47)]/25" aria-hidden />
          </div>
          <div className={cn(gridClassName)}>
            {group.items.map((d) => (
              <BreederCard key={d._id} dog={d} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

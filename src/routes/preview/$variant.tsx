import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  VariantFive,
  VariantFour,
  VariantOne,
  VariantSwitcher,
  VariantThree,
  VariantTwo,
  type PreviewData,
} from "@/components/preview/luxury-variants.tsx";
import { useKennel } from "@/hooks/use-kennel.ts";
import { liveQueries } from "@/lib/page-queries.ts";

export const Route = createFileRoute("/preview/$variant")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(liveQueries.breeders()),
      context.queryClient.ensureQueryData(liveQueries.photos(context.locale)),
    ]);
  },
  head: () => ({
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap",
      },
    ],
  }),
  component: PreviewVariantPage,
});

function PreviewVariantPage() {
  const { variant } = Route.useParams();
  const kennel = useKennel();
  const { data: dogs } = useSuspenseQuery(liveQueries.breeders());
  const { data: photos } = useSuspenseQuery(liveQueries.photos("ro"));

  const data: PreviewData = {
    kennelName: kennel.name,
    logoUrl: kennel.logoUrl,
    coverUrl: kennel.coverUrl ?? photos[0]?.url ?? null,
    breeds: kennel.breeds,
    dogs,
    photos,
  };

  const renderVariant = () => {
    switch (variant) {
      case "2":
        return <VariantTwo data={data} />;
      case "3":
        return <VariantThree data={data} />;
      case "4":
        return <VariantFour data={data} />;
      case "5":
        return <VariantFive data={data} />;
      case "1":
      default:
        return <VariantOne data={data} />;
    }
  };

  return (
    <>
      {renderVariant()}
      <VariantSwitcher active={variant} />
    </>
  );
}

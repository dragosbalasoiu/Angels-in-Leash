import { useSuspenseQuery } from "@tanstack/react-query";
import { mainHeadingId } from "@/convex/shared/seo.ts";
import type { SystemPageKey } from "@/convex/shared/systemPages.ts";
import PageBlocks from "@/components/pages/page-blocks.tsx";
import { useLocale } from "@/hooks/use-locale.ts";
import { systemPageQuery } from "@/lib/page-queries.ts";

/** A built-in page (home, about, contact, policies) as edited in the visual editor. */
export default function SystemPageView({ pageKey }: { pageKey: SystemPageKey }) {
  const { data: page } = useSuspenseQuery(systemPageQuery(pageKey, useLocale()));
  return <PageBlocks className="pb-10" title={page.title} blocks={page.blocks} images={page.images} mainId={mainHeadingId(page.blocks)} />;
}

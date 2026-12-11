import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import LiveBlockView from "@/components/pages/live-blocks.tsx";
import SystemPageView from "@/components/pages/system-page.tsx";
import { useLocale } from "@/hooks/use-locale.ts";
import { liveQueries, loadSystemPage, systemPageQuery } from "@/lib/page-queries.ts";
import { pageHead, seoSiteQuery } from "@/lib/seo-head.ts";
import { kennelLd } from "@/lib/structured-data.ts";

// Content is edited in Admin → Pagini; the Google title and description in its SEO panel.
export const Route = createFileRoute("/_public/")({
  loader: async ({ context }) => {
    const [head, site] = await Promise.all([
      loadSystemPage(context, "home"),
      context.queryClient.ensureQueryData(seoSiteQuery(context.locale)),
      context.queryClient.ensureQueryData(liveQueries.media(context.locale)),
    ]);
    return {
      head,
      ld: [
        ...kennelLd(context.origin, context.locale, site, head.description),
        ...(head.faqLd ? [head.faqLd] : []),
      ],
    };
  },
  head: ({ loaderData, match }) =>
    pageHead(match.context.locale, loaderData?.head, "/", match.context.origin, { ld: loaderData?.ld }),
  component: HomePage,
});

function HomePage() {
  const locale = useLocale();
  const { data: page } = useSuspenseQuery(systemPageQuery("home", locale));
  const hasMediaBlock = page.blocks.some((b) => b.type === "media");
  return (
    <>
      <SystemPageView pageKey="home" />
      {!hasMediaBlock ? (
        <div className="@container">
          <LiveBlockView
            block={{
              id: "home-media-highlights",
              type: "media",
              bg: "paper",
              align: "left",
              eyebrow: locale === "en" ? "Press & Media" : "Presă & Media",
              title: locale === "en" ? "Media highlights" : "Apariții media",
            }}
            editing={false}
          />
        </div>
      ) : null}
    </>
  );
}

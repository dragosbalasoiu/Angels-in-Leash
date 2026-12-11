import { createFileRoute } from "@tanstack/react-router";
import SystemPageView from "@/components/pages/system-page.tsx";
import { pageHead } from "@/lib/seo-head.ts";
import { loadSystemPage } from "@/lib/page-queries.ts";

// Content is edited in Admin → Pagini; texts come from the page itself.
export const Route = createFileRoute("/_public/politica-confidentialitate")({
  loader: ({ context }) => loadSystemPage(context, "privacy"),
  head: ({ loaderData, match }) => pageHead(match.context.locale, loaderData, "/politica-confidentialitate", match.context.origin),
  component: Page,
});

function Page() {
  return <SystemPageView pageKey="privacy" />;
}

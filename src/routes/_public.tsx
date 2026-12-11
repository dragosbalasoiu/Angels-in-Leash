import { Outlet, createFileRoute } from "@tanstack/react-router";
import CookieBanner from "@/components/legal/cookie-banner.tsx";
import PublicFooter from "@/components/layout/public-footer.tsx";
import PublicHeader from "@/components/layout/public-header.tsx";
import { useLocale } from "@/hooks/use-locale.ts";
import { pageNavQuery } from "@/hooks/use-page-nav.ts";

export const Route = createFileRoute("/_public")({
  loader: ({ context }) => context.queryClient.ensureQueryData(pageNavQuery(context.locale)),
  component: PublicLayout,
});

function PublicLayout() {
  const locale = useLocale();
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#continut"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        {locale === "en" ? "Skip to content" : "Sari la conținut"}
      </a>
      <PublicHeader />
      <main id="continut" className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
      <CookieBanner />
    </div>
  );
}

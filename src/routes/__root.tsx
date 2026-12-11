import { useEffect } from "react";
import type { QueryClient } from "@tanstack/react-query";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useLocation,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import type { ConvexQueryClient } from "@convex-dev/react-query";
import type { ConvexReactClient } from "convex/react";
import ConvexAppProvider from "@/components/providers/convex.tsx";
import RouteError from "@/components/route-error.tsx";
import { buttonVariants } from "@/components/ui/button.tsx";
import { Toaster } from "@/components/ui/sonner.tsx";
import { TooltipProvider } from "@/components/ui/tooltip.tsx";
import { useAuth } from "@/hooks/use-auth.ts";
import { useAuthErrorToast } from "@/hooks/use-auth-error-toast.ts";
import { kennelQuery } from "@/hooks/use-kennel.ts";
import { useLocale } from "@/hooks/use-locale.ts";
import { useServiceWorker } from "@/hooks/use-service-worker.ts";
import { googleFontsHref, resolveTheme, themeStyleText } from "@/convex/shared/theme.ts";
import { resolveLocale } from "@/lib/i18n/locale.ts";
import { resolveOrigin } from "@/lib/origin.ts";
import { seoSiteQuery } from "@/lib/seo-head.ts";
import { site } from "@/lib/site.ts";
import appCss from "@/index.css?url";

const NOT_FOUND_TEXT = {
  ro: {
    title: "Pagina nu există",
    body: "Poate a fost mutată sau adresa conține o greșeală.",
    home: "Înapoi acasă",
  },
  en: {
    title: "Page not found",
    body: "It may have moved, or the address has a typo.",
    home: "Back home",
  },
};

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  convexClient: ConvexReactClient;
  convexQueryClient: ConvexQueryClient;
}>()({
  beforeLoad: async () => {
    const locale = resolveLocale();
    const origin = await resolveOrigin();
    return { locale, origin };
  },
  // Kennel identity drives the title, favicon, header and footer on every page.
  loader: async ({ context }) => {
    const [kennel, seo] = await Promise.all([
      context.queryClient.ensureQueryData(kennelQuery(context.locale)),
      context.queryClient.ensureQueryData(seoSiteQuery(context.locale)),
    ]);
    return {
      name: kennel?.name ?? site.name,
      tagline: seo.defaultDescription ?? kennel?.tagline ?? site.tagline,
      faviconUrl: kennel?.faviconUrl ?? null,
      coverUrl: seo.shareImageUrl ?? kennel?.coverUrl ?? null,
      googleVerification: seo.googleVerification,
      theme: resolveTheme(kennel?.theme),
    };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.name ?? site.name;
    const tagline = loaderData?.tagline ?? site.tagline;
    const theme = loaderData?.theme ?? resolveTheme(null);
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1.0" },
        { title: name },
        { name: "description", content: tagline },
        { property: "og:title", content: name },
        { property: "og:description", content: tagline },
        { property: "og:type", content: "website" },
        { property: "og:locale", content: "ro_RO" },
        { name: "theme-color", content: theme.primary },
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-status-bar-style", content: "black" },
        { name: "apple-mobile-web-app-title", content: name },
        ...(loaderData?.coverUrl
          ? [{ property: "og:image", content: loaderData.coverUrl }]
          : []),
        ...(loaderData?.googleVerification
          ? [
              {
                name: "google-site-verification",
                content: loaderData.googleVerification,
              },
            ]
          : []),
      ],
      links: [
        ...(loaderData?.faviconUrl
          ? [{ rel: "icon", href: loaderData.faviconUrl }]
          : [{ rel: "icon", href: "/icon/icon-192.png" }]),
        { rel: "manifest", href: "/site.webmanifest" },
        { rel: "apple-touch-icon", href: "/icon/icon-192.png" },
        { rel: "stylesheet", href: googleFontsHref(theme) },
        { rel: "stylesheet", href: appCss },
      ],
    };
  },
  errorComponent: RootRouteError,
  notFoundComponent: NotFound,
  component: RootComponent,
  shellComponent: RootDocument,
});

function RootEffects() {
  const { user } = useAuth();
  useAuthErrorToast(user !== null);
  useServiceWorker();
  return null;
}

function RootComponent() {
  const { convexClient } = Route.useRouteContext();
  return (
    <ConvexAppProvider client={convexClient}>
      <RootEffects />
      <Outlet />
    </ConvexAppProvider>
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const loaderData = Route.useLoaderData();
  const theme = loaderData?.theme ?? resolveTheme(null);
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <HeadContent />
        <style dangerouslySetInnerHTML={{ __html: themeStyleText(theme) }} />
      </head>
      <body>
        <TooltipProvider>
          <Toaster />
          {children}
        </TooltipProvider>
        <Scripts />
      </body>
    </html>
  );
}

function RootRouteError(props: ErrorComponentProps) {
  return (
    <div className="flex min-h-screen bg-background">
      <RouteError {...props} />
    </div>
  );
}

function NotFound() {
  const location = useLocation();
  const t = NOT_FOUND_TEXT[useLocale()];

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <meta name="robots" content="noindex" />
      <div className="space-y-6 text-center">
        <div className="space-y-2">
          <p className="font-mono text-6xl font-medium text-primary">404</p>
          <h1 className="text-2xl font-semibold">{t.title}</h1>
        </div>
        <p className="mx-auto max-w-md text-lg text-muted-foreground">
          {t.body}
        </p>
        <div className="pt-2">
          <Link to="/" className={buttonVariants()}>
            {t.home}
          </Link>
        </div>
      </div>
    </div>
  );
}

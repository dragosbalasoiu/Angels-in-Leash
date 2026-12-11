import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexQueryClient } from "@convex-dev/react-query";
import { ConvexProviderWithAuth, type ConvexReactClient } from "convex/react";
import {
  QueryClient,
  hashKey,
  type QueryFunctionContext,
} from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { api } from "@/convex/_generated/api.js";
import {
  isEnglishPath,
  isTranslatablePublicPath,
  toEnglishPath,
  toRomanianPath,
} from "@/convex/shared/i18nPaths.ts";
import RouteError from "@/components/route-error.tsx";
import { getDemoConvexClient } from "@/lib/demo/demo-client.ts";
import { routeTree, type FileRouteTypes } from "./routeTree.gen.ts";

const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

function useDemoAuth() {
  return {
    isLoading: false,
    isAuthenticated: true,
    fetchAccessToken: async () => "demo-token",
  };
}

function missingQueryFn({ queryKey }: QueryFunctionContext): never {
  throw new Error(
    `Query ${hashKey(queryKey)} has no queryFn. Pass a queryFn to useQuery() or queryOptions() for data from outside Convex, and use convexQuery() from @convex-dev/react-query for Convex queries.`,
  );
}

export function getRouter() {
  const CONVEX_URL = import.meta.env.VITE_CONVEX_URL;
  if (!IS_DEMO_MODE && !CONVEX_URL) {
    if (import.meta.env.PROD) {
      throw new Error(
        "VITE_CONVEX_URL is not set — the Convex client cannot connect.",
      );
    }
    console.warn(
      "VITE_CONVEX_URL is not set; Convex queries will fail until it is configured.",
    );
  }

  const demoClient = IS_DEMO_MODE ? getDemoConvexClient() : null;
  const convexQueryClient = demoClient
    ? new ConvexQueryClient(demoClient as unknown as ConvexReactClient, { expectAuth: false })
    : new ConvexQueryClient(CONVEX_URL ?? "http://localhost:3000", { expectAuth: false });
  if (demoClient && typeof window === "undefined") {
    (convexQueryClient as unknown as { serverHttpClient: unknown }).serverHttpClient = demoClient;
  }
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        queryKeyHashFn: convexQueryClient.hashFn(),
        queryFn: convexQueryClient.queryFn(missingQueryFn),
      },
    },
  });
  convexQueryClient.connect(queryClient);

  let currentUrlLocale: "ro" | "en" = "ro";

  const router = createTanStackRouter({
    routeTree,
    rewrite: {
      input: ({ url }) => {
        if (isEnglishPath(url.pathname)) {
          currentUrlLocale = "en";
          const next = new URL(url.href);
          next.pathname = toRomanianPath(url.pathname);
          return next;
        }
        currentUrlLocale = "ro";
        return undefined;
      },
      output: ({ url }) => {
        const isEn =
          typeof window !== "undefined"
            ? isEnglishPath(window.location.pathname)
            : currentUrlLocale === "en";
        if (isEn && !isEnglishPath(url.pathname) && isTranslatablePublicPath(url.pathname)) {
          const next = new URL(url.href);
          next.pathname = toEnglishPath(url.pathname);
          return next;
        }
        return undefined;
      },
    },
    context: {
      queryClient,
      convexClient: convexQueryClient.convexClient,
      convexQueryClient,
    },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: RouteError,
    Wrap: ({ children }) =>
      IS_DEMO_MODE ? (
        <ConvexProviderWithAuth client={convexQueryClient.convexClient} useAuth={useDemoAuth}>
          {children}
        </ConvexProviderWithAuth>
      ) : (
        <ConvexAuthProvider
          client={convexQueryClient.convexClient}
          api={{
            refreshSession: api.auth.refreshSession,
            signOut: api.auth.signOut,
            isAuthenticated: api.auth.isAuthenticated,
          }}
        >
          {children}
        </ConvexAuthProvider>
      ),
  });

  setupRouterSsrQueryIntegration({ router, queryClient });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}

/** Any route path without `$params`, for typing a `<Link to>` prop. */
export type RoutePath = Exclude<FileRouteTypes["to"], `${string}$${string}`>;

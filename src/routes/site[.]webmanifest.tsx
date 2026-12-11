import { createFileRoute } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api.js";
import { resolveTheme } from "@/convex/shared/theme.ts";
import { publicConvexClient } from "@/lib/convex-server.ts";

export const Route = createFileRoute("/site.webmanifest")({
  server: {
    handlers: {
      GET: async () => {
        const convex = publicConvexClient();
        const kennel = await convex.query(api.kennel.get, { locale: "ro" });
        const theme = resolveTheme(kennel?.theme);
        const name = kennel?.name ?? "Canisă";
        const manifest = {
          id: "/",
          name,
          short_name: name.slice(0, 18),
          description: kennel?.tagline ?? "Câini crescuți responsabil în familie",
          start_url: "/",
          scope: "/",
          display: "standalone",
          background_color: theme.background,
          theme_color: theme.primary,
          orientation: "portrait-primary",
          icons: [
            { src: "/icon/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "/icon/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
            { src: "/icon/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
            { src: "/icon/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        };
        return new Response(JSON.stringify(manifest, null, 2), {
          headers: {
            "Content-Type": "application/manifest+json; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=3600",
          },
        });
      },
    },
  },
});

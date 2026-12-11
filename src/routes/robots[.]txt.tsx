import { createFileRoute } from "@tanstack/react-router";
import { getRequestUrl } from "@tanstack/react-start/server";

// Private areas stay out of search results (they also carry noindex; this is not access control).
const PRIVATE_PATHS = ["/admin", "/portal", "/auth/", "/contract/"];

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () => {
        const origin = getRequestUrl().origin;
        const body = [
          "User-agent: *",
          "Allow: /",
          ...PRIVATE_PATHS.map((p) => `Disallow: ${p}`),
          "",
          `Sitemap: ${origin}/sitemap.xml`,
          "",
        ].join("\n");
        return new Response(body, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600, s-maxage=86400",
          },
        });
      },
    },
  },
});

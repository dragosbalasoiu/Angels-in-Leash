import { createFileRoute } from "@tanstack/react-router";
import { getRequestUrl } from "@tanstack/react-start/server";
import { api } from "@/convex/_generated/api.js";
import { publicConvexClient } from "@/lib/convex-server.ts";

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

/** Always up to date: built from the published pages and articles on each (cached) request. */
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const origin = getRequestUrl().origin;
        const entries = await publicConvexClient().query(api.sitemap.entries, {});
        const urls = entries
          .flatMap((e) => {
            const lastmod = e.lastmod ? `<lastmod>${escapeXml(e.lastmod.slice(0, 10))}</lastmod>` : "";
            const roLoc = escapeXml(`${origin}${e.path}`);
            if (!e.enPath) {
              return [`  <url><loc>${roLoc}</loc>${lastmod}</url>`];
            }
            const enLoc = escapeXml(`${origin}${e.enPath}`);
            const alternates =
              `<xhtml:link rel="alternate" hreflang="ro" href="${roLoc}"/>` +
              `<xhtml:link rel="alternate" hreflang="en" href="${enLoc}"/>` +
              `<xhtml:link rel="alternate" hreflang="x-default" href="${roLoc}"/>`;
            return [
              `  <url><loc>${roLoc}</loc>${lastmod}${alternates}</url>`,
              `  <url><loc>${enLoc}</loc>${lastmod}${alternates}</url>`,
            ];
          })
          .join("\n");
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
          },
        });
      },
    },
  },
});

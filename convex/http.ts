import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

const http = httpRouter();

http.route({
  path: "/eb/telemetry",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const secret = process.env.EB_TELEMETRY_SECRET;
    if (!secret) {
      return new Response(
        JSON.stringify({ ok: false, error: "EB_TELEMETRY_SECRET is not configured" }),
        { status: 503, headers: { "Content-Type": "application/json" } },
      );
    }

    const authHeader = request.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token || !constantTimeEquals(token, secret)) {
      return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const snapshot = await ctx.runQuery(internal.telemetry.getSnapshot, {});
    return new Response(JSON.stringify(snapshot), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

export default http;

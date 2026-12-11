import { createServerFn } from "@tanstack/react-start";
import { getRequestUrl } from "@tanstack/react-start/server";

const getServerOrigin = createServerFn({ method: "GET" }).handler(() => getRequestUrl().origin);

/** Absolute origin of the current request (canonical and og:url must be absolute). */
export async function resolveOrigin(): Promise<string> {
  if (typeof window !== "undefined") return window.location.origin;
  return await getServerOrigin();
}

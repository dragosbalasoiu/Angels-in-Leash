import { ConvexHttpClient } from "convex/browser";

function convexUrl(): string {
  const url = import.meta.env.VITE_CONVEX_URL;
  if (!url) {
    throw new Error("VITE_CONVEX_URL is not set.");
  }
  return url;
}

/** Fresh unauthenticated Convex client for server functions and server route handlers. */
export function publicConvexClient(): ConvexHttpClient {
  return new ConvexHttpClient(convexUrl());
}

/** Server Convex client helper. */
export async function authenticatedConvexClient(): Promise<ConvexHttpClient> {
  return publicConvexClient();
}

const CACHE_NAME = "app-assets-v1";
// public/offline.html is served at /offline: the asset server redirects
// /offline.html there, and a browser will not show a redirected response that
// a service worker returns for a page.
const OFFLINE_URL = "/offline";
const urlsToCache = [
  OFFLINE_URL,
  "/icon/icon-192.png",
  "/icon/icon-512.png",
  "/icon/icon-maskable-192.png",
  "/icon/icon-maskable-512.png",
];
const matchCached = (request) => caches.match(request, { cacheName: CACHE_NAME });
const isHtml = (response) => (response.headers.get("content-type") ?? "").includes("text/html");

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(urlsToCache.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  let url;
  try {
    url = new URL(event.request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) {
    return;
  }

  // Sign-in callbacks and server functions always reach the network.
  if (url.pathname.startsWith("/auth") || url.pathname.startsWith("/_serverFn")) {
    return;
  }

  // Pages: always from the network, never stored.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() =>
        matchCached(OFFLINE_URL).then(
          (cached) => cached ?? new Response("Offline", { status: 503 }),
        ),
      ),
    );
    return;
  }

  if (!url.pathname.startsWith("/assets/") && !urlsToCache.includes(url.pathname)) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (!response.ok || isHtml(response)) {
          return matchCached(event.request).then((cached) => cached ?? response);
        }
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseToCache));
        return response;
      })
      .catch(() =>
        matchCached(event.request).then(
          (cached) => cached ?? new Response("Offline", { status: 503 }),
        ),
      ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName.startsWith("app-assets-") && cacheName !== CACHE_NAME) {
              return caches.delete(cacheName);
            }
          }),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Every push must show a notification; Safari revokes the subscription after silent pushes
self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};

  event.waitUntil(self.registration.showNotification(data.title, data.options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    clients.matchAll({ type: "window" }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow("/");
    }),
  );
});

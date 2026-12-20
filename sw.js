
const CACHE_NAME = "shirvan-atlas-offline-v7";
const APP_SHELL = ["./", "./index.html", "./manifest.webmanifest", "./schools-v3.json", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(k => k.startsWith("shirvan-atlas-") && k !== CACHE_NAME)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== "GET") return;
  if (url.hostname.includes("tile.openstreetmap.org")) return;
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          (await caches.open(CACHE_NAME)).put("./index.html", fresh.clone());
        }
        return fresh;
      } catch (_) {
        return (await caches.match("./index.html")) || (await caches.match("./"));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;

    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) {
        (await caches.open(CACHE_NAME)).put(req, fresh.clone());
      }
      return fresh;
    } catch (_) {
      if (url.pathname.endsWith("schools-v3.json")) {
        return (await caches.match("./schools-v3.json")) || Response.error();
      }
      return Response.error();
    }
  })());
});

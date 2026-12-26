const CACHE_NAME = "fc28-ultimate-v2.0.1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./app.js",
  "./real-engine.js",
  "./style.css",
  "./pwa.js",
  "./manifest.webmanifest",
  "./icons/fc28.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./textures/stadium-grass.jpg",
  "./textures/kit-knit.jpg",
  "./textures/skin-microdetail.jpg",
  "./textures/stadium-seats.jpg",
  "./textures/football-leather.jpg",
];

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
    await Promise.all(keys.filter(key => key.startsWith("fc28-ultimate-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const externalAssetHost = url.hostname === "cdn.jsdelivr.net" || url.hostname === "models.codelove.in" || url.hostname === "upload.wikimedia.org";
  if (url.origin !== self.location.origin && !externalAssetHost) return;

  // For page navigation, prefer fresh HTML but keep the last working version offline.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) cache.put("./index.html", response.clone());
        return response;
      } catch {
        return (await cache.match(request)) || (await cache.match("./index.html")) || Response.error();
      }
    })());
    return;
  }

  // Keep assets available offline, while fetching fresh code whenever a connection exists.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && (response.ok || response.type === "opaque")) await cache.put(request, response.clone());
      return response;
    } catch {
      return (await cache.match(request)) || Response.error();
    }
  })());
});

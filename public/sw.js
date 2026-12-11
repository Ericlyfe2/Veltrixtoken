// Changing the name makes the activate step delete older caches.
const CACHE = "veltrixtoken-v3";
const OFFLINE_URL = "/offline";
const PRECACHE = ["/", "/offline", "/manifest.webmanifest", "/icons/icon-192.svg", "/icons/icon-512.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // API responses hold private member and admin data. Never intercept or cache them.
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }).catch(async () => (await caches.match(req)) || (await caches.match(OFFLINE_URL))));
    return;
  }

  if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/icons") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(caches.match(req).then((cached) => cached || fetch(req).then((res) => { save(req, res); return res; })));
    return;
  }

  event.respondWith(fetch(req).then((res) => {
    save(req, res);
    return res;
  }).catch(() => caches.match(req)));
});

// Clone before the response is handed to the page: once the page reads the body it cannot be copied.
function save(req, res) {
  if (!res.ok) return;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copy));
}

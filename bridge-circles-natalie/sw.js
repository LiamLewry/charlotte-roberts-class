// Offline: keep BOTH pages (BEFORE at "/", AFTER at "/after") on the phone. Bump VERSION when files change.
const VERSION = "bridge-circles-v11-round2";
const FILES = [
  "./", "index.html", "style.css", "app.js",
  "after", "after.html", "after.css", "after.js", "after-v2.css", "after-v2.js",
  "manifest.json", "after-manifest.json", "after-icon-192.png", "after-icon-512.png", "after-icon-maskable-512.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png",
];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// A cached copy that came through a redirect (clean URLs) can't be used for a page load as-is, so re-wrap it.
const clean = (r) => (r && r.redirected ? r.blob().then((b) => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : r);
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // live map data (OpenStreetMap, postcodes.io): never cache
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => (hit ? clean(hit) : fetch(e.request))));
});

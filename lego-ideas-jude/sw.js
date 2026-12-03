// Offline: keep both pages (BEFORE and AFTER) on the phone. Bump VERSION when files change.
const VERSION = "lego-ideas-v8-round2-home";
const FILES = [
  "./", "index.html", "style.css", "app.js",
  "after", "after.html", "after.css", "after.js", "after-v2.css", "after-v2.js",
  "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png"
];
// Add files one by one, so one missing file does not stop the rest.
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// A cached redirect cannot be used for a page load, so copy it into a plain response.
const clean = (r) => (r && r.redirected ? r.blob().then((b) => new Response(b, { status: r.status, headers: r.headers })) : r);
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true })
      .then((hit) => hit || (new URL(e.request.url).pathname === "/after" ? caches.match("after.html") : null))
      .then((hit) => (hit ? clean(hit) : fetch(e.request)))
  );
});

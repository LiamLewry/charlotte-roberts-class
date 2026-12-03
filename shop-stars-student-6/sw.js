// Offline: keep BOTH pages (BEFORE at "/" and AFTER at "/after") on the phone. Bump VERSION when files change.
const VERSION = "cheap-shop-v8-round2-home";
const FILES = [
  "./", "index.html", "style.css", "app.js",
  "after.html", "after.css", "after-v2.css", "after.js",
  "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png",
];
// "after" is the clean link (Vercel cleanUrls). Cached too, but a plain local server may not know it, so it is optional.
const OPTIONAL = ["after"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES).then(() => Promise.all(OPTIONAL.map((f) => c.add(f).catch(() => {}))))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// A cached copy that came through a redirect cannot be used for a page load: copy it into a plain response.
const plain = (r) => (r && r.redirected ? r.blob().then((b) => new Response(b, { status: 200, headers: r.headers })) : r);
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // Live data (OpenStreetMap shops, postcodes) is never cached: always ask the network.
  if (url.origin !== location.origin) return;
  const isAfter = url.origin === location.origin && /\/after\/?$/.test(url.pathname);
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true })
      .then((hit) => hit || (isAfter ? caches.match("after.html") : null))
      .then((hit) => (hit ? plain(hit) : fetch(e.request)))
  );
});

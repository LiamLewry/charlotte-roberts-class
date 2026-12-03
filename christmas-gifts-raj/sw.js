// Offline: keep BOTH pages (BEFORE "/" and AFTER "/after") on the phone. Bump VERSION when files change.
const VERSION = "christmas-gifts-v11-round2-home";
const FILES = [
  "./", "index.html", "style.css", "app.js", "copy-prompt.js",
  "after", "after.html", "after.css", "after-v2.css", "after.js", "after-ideas.js", "retailers.js", "hobbies.js", "blocked-links.js",
  "ideas.js", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png"
];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// Clean URLs on the host redirect "index.html" -> "/" and "after.html" -> "/after".
// A redirected response can't answer a page visit, so copy it into a fresh one.
const unredirect = (r) => (r && r.redirected ? r.blob().then((b) => new Response(b, { status: 200, headers: r.headers })) : r);
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true })
      .then((hit) => hit || fetch(e.request))
      .then(unredirect)
      .catch(() => (e.request.mode === "navigate" ? caches.match("./") : Response.error()))
  );
});

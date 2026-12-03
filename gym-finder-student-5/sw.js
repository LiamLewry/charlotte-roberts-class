// Offline: keep BOTH pages (BEFORE at "/" and AFTER at "/after") on the phone.
// Bump VERSION when files change.
const VERSION = "gym-finder-v6-nom-home";
const FILES = [
  "./", "index.html", "style.css", "app.js",
  "after", "after.html", "after.css", "after.js",
  "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png",
];
// Store each file as a clean copy. On Vercel, "index.html" and "after.html" redirect to "/" and "/after";
// a redirected response can't be used for a page load, so we copy the body into a fresh response.
function grab(cache, file) {
  return fetch(file, { cache: "reload" }).then((r) => {
    if (!r.ok) throw new Error("Could not cache " + file);
    const clean = r.redirected ? r.blob().then((b) => new Response(b, { status: 200, headers: r.headers })) : Promise.resolve(r);
    return clean.then((res) => cache.put(file, res));
  });
}
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(FILES.map((f) => grab(c, f)))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});

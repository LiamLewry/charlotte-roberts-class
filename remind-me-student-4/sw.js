// Remind me (chocolate reminder) service worker.
// 1. Keeps the app on the phone so it works offline. Bump VERSION when files change.
// 2. Handles taps on notifications (Snooze / Done / open).
// 3. If the browser allows Periodic Background Sync, wakes up now and then and shows
//    anything that became due while the app was closed. (No server = no real web push.)
// Three pages: BEFORE ("./" = index.html), AFTER ("after" = after.html) and SIMPLE ("simple" = simple.html).
const VERSION = "remind-me-v9-round2-home";
const FILES = ["./", "index.html", "style.css", "app.js", "choc-art.js", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png",
  "after", "after.html", "after.css", "after.js", "after-art.js",
  ...["choc", "bag", "moon", "water", "pill", "book", "dog", "phone", "sun", "heart", "star", "cake"].map((a) => "art/" + a + ".png"),   // sticker pictures for pop-ups
  "simple", "simple.html", "simple.css", "simple.js"];
const DATA = "remind-me-data";
// Which page is a URL? "after", "simple" or "" (the BEFORE page).
const pageOf = (url) => { const p = new URL(url).pathname; return /\/after(\.html)?$/.test(p) ? "after" : /\/simple(\.html)?$/.test(p) ? "simple" : ""; };
const shellFor = (page) => (page === "after" ? "after.html" : page === "simple" ? "simple.html" : "index.html");

// Vercel "cleanUrls" redirects index.html -> / and after.html -> /after. A redirected response
// cannot be used for a page load, so store a clean copy of each file.
async function precache() {
  const c = await caches.open(VERSION);
  await Promise.all(FILES.map(async (f) => {
    const r = await fetch(f, { cache: "reload" });
    if (!r.ok) throw new Error("precache failed: " + f);
    await c.put(f, r.redirected ? new Response(await r.blob(), { status: 200, headers: { "Content-Type": r.headers.get("Content-Type") || "text/html" } }) : r);
  }));
}
self.addEventListener("install", (e) => { e.waitUntil(precache()); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== DATA).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const shell = shellFor(pageOf(e.request.url));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => caches.match(shell))));
});

// Tapping a notification or one of its buttons.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  const action = e.action || "open";
  e.waitUntil((async () => {
    const page = d.page === "after" || d.page === "simple" ? d.page : "";
    const all = (await self.clients.matchAll({ type: "window", includeUncontrolled: true }))
      .filter((c) => pageOf(c.url) === page);   // send it to the right page
    if (all.length) {
      const c = all[0];
      c.postMessage({ type: "notif", action, id: d.id, kind: d.kind, page: d.page });
      if (c.focus) try { await c.focus(); } catch (err) { /* focus not allowed */ }
      return;
    }
    const q = d.id ? "?action=" + encodeURIComponent(action) + "&id=" + encodeURIComponent(d.id) + "&kind=" + encodeURIComponent(d.kind || "") : "";
    await self.clients.openWindow((page || "./") + q);
  })());
});

// Show anything due that the page could not show (because it was closed).
async function showDue() {
  const c = await caches.open(DATA);
  const list = [];
  for (const name of ["schedule.json", "schedule-after.json", "schedule-simple.json"]) {   // BEFORE + AFTER + SIMPLE pages
    const res = await c.match(name);
    if (res) list.push(...((await res.json()).list || []));
  }
  if (!list.length) return;
  const seenRes = await c.match("shown.json");
  const shown = seenRes ? await seenRes.json() : {};
  const now = Date.now();
  for (const it of list) {
    const key = it.tag + "@" + it.at;
    if (it.at <= now && now - it.at < 6 * 3600e3 && !shown[key]) {
      await self.registration.showNotification(it.title, {
        body: it.body + " (late check)", tag: it.tag, data: it.data, icon: it.icon || "icon-192.png", image: it.image, badge: "icon-192.png",
        requireInteraction: true, renotify: true, vibrate: [400, 150, 400],
        actions: it.actions || [{ action: "snooze", title: "Snooze 5 min" }, { action: "done", title: "Done" }],
      });
      shown[key] = now;
    }
  }
  for (const k of Object.keys(shown)) if (now - shown[k] > 2 * 864e5) delete shown[k];
  await c.put("shown.json", new Response(JSON.stringify(shown), { headers: { "Content-Type": "application/json" } }));
}
self.addEventListener("periodicsync", (e) => { if (e.tag === "remind-me-check") e.waitUntil(showDue()); });
self.addEventListener("message", (e) => { if (e.data && e.data.type === "check") e.waitUntil(showDue()); });

// Gym Finder AFTER version — all the code. No accounts, no keys, no AI. Saved on this phone only.
// Gyms come live from OpenStreetMap (Overpass API, free, no key). Postcodes/towns -> map spot via postcodes.io (free, no key).
// Everything that comes back from the web is DATA only: it is shown with textContent, never run or read as HTML.
// We never invent prices: each gym links to its own website (or a clearly labelled web search).
"use strict";

// ---------- Easy things to change ----------
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]; // tried all at once
const POSTCODES = "https://api.postcodes.io";
const WAIT_MS = 30000;   // give each map server up to 30 seconds (they can be busy)
const PAGE = 20;         // gyms shown at a time
const RADII = [2, 5, 10]; // km

const KEY = "gym-finder-after-v2";
const $ = (s) => document.querySelector(s);

// ---------- Saved data (this phone only) ----------
// We save: the hello was seen, your distance choice, the last postcode/town YOU typed, your saved gyms, timer settings.
// We do NOT save your location.
const DEFAULTS = { welcomed: false, km: 5, pc: "", saved: [], work: 45, rest: 30, rounds: 3, beep: true };
function load() {
  try {
    const s = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || "{}"));
    if (!RADII.includes(s.km)) s.km = 5;
    if (!Array.isArray(s.saved)) s.saved = [];
    return s;
  } catch { return Object.assign({}, DEFAULTS); }
}
const state = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked: app still works */ } }

// ---------- Small "done" message ----------
let toastT = 0;
function toast(text) {
  const t = $("#toast"); t.textContent = text; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
}

// ---------- Tabs ----------
const VIEWS = ["near", "saved", "timer"];
function show(view, focus) {
  if (!VIEWS.includes(view)) view = "near";
  for (const v of VIEWS) $("#view-" + v).hidden = v !== view;
  document.querySelectorAll(".tab").forEach((t) => t.dataset.view === view ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current"));
  history.replaceState(null, "", "#" + view);
  if (view === "saved") renderSaved();
  if (focus) { const h = $("#view-" + view + " h2"); h.tabIndex = -1; h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => show(t.dataset.view, true)));

// ---------- First-run hello ----------
$("#hello").hidden = state.welcomed;
$("#helloOk").addEventListener("click", () => {
  state.welcomed = true; save(); $("#hello").hidden = true;
  const h = $("#nearTitle"); h.tabIndex = -1; h.focus();
});

// ---------- Small helpers ----------
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = String(text); // always text, never HTML
  return e;
}
function svgIcon(id) {
  const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), u = document.createElementNS(ns, "use");
  s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#" + id); s.appendChild(u); return s;
}
function linkOut(href, text, cls) {
  const a = el("a", cls, text);
  a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
  return a;
}
// Distance between two map spots, in km (haversine).
function kmBetween(a, b) {
  const R = 6371, rad = (d) => d * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function sayDistance(km) {
  const miles = km * 0.621371;
  const m = miles < 0.1 ? "under 0.1 miles" : miles.toFixed(1) + (miles.toFixed(1) === "1.0" ? " mile" : " miles");
  return m + " away (" + (km < 1 ? Math.round(km * 1000) + " m" : km.toFixed(1) + " km") + ")";
}
// Only allow real web links from the map data (http / https). Anything else is dropped.
function safeWeb(raw) {
  if (!raw) return "";
  let s = String(raw).split(";")[0].trim();
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try { const u = new URL(s); return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") ? u.href : ""; }
  catch { return ""; }
}
function safePhone(raw) {
  if (!raw) return null;
  const shown = String(raw).split(";")[0].trim().slice(0, 30);
  const dial = shown.replace(/[^\d+]/g, "");
  return dial.length >= 6 ? { shown, dial } : null;
}
const mapsLink = (g) => "https://www.google.com/maps/search/?api=1&query=" + g.lat.toFixed(6) + "," + g.lon.toFixed(6);
const searchLink = (q) => "https://www.google.com/search?q=" + encodeURIComponent(q);

// ---------- Turn OpenStreetMap data into simple gym objects ----------
const NOT_GYMS = ["fitness_station", "pitch", "park", "playground", "track", "stadium"]; // outdoor kit, fields, etc.
function toGym(e) {
  const t = e.tags || {};
  const lat = e.lat != null ? e.lat : e.center && e.center.lat;
  const lon = e.lon != null ? e.lon : e.center && e.center.lon;
  if (typeof lat !== "number" || typeof lon !== "number") return null;
  if (NOT_GYMS.includes(t.leisure)) return null;
  const name = (t.name || t.brand || "").trim().slice(0, 80);
  const addr = [[t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "), t["addr:city"] || t["addr:place"] || t["addr:suburb"], t["addr:postcode"]]
    .filter(Boolean).join(", ").slice(0, 140);
  const phone = safePhone(t.phone || t["contact:phone"]);
  return {
    id: e.type + "/" + e.id, lat, lon, name, addr,
    kind: t.leisure === "sports_centre" ? "Sports or leisure centre" : "Gym",
    web: safeWeb(t.website || t["contact:website"] || t.url),
    phone: phone ? phone.shown : "", dial: phone ? phone.dial : "",
    hours: (t.opening_hours || "").slice(0, 80),
  };
}
function tidyGyms(elements, here) {
  const out = [];
  for (const e of elements || []) {
    const g = toGym(e); if (!g) continue;
    g.km = kmBetween(here, g);
    // Same gym drawn twice on the map (a point and a building)? Keep one.
    if (out.some((o) => o.name && o.name.toLowerCase() === g.name.toLowerCase() && kmBetween(o, g) < 0.15)) continue;
    out.push(g);
  }
  return out.sort((a, b) => a.km - b.km);
}

// ---------- Ask the free map (Overpass) for gyms ----------
function overpassQuery(here, km) {
  const a = "(around:" + Math.round(km * 1000) + "," + here.lat.toFixed(5) + "," + here.lon.toFixed(5) + ")";
  return "[out:json][timeout:25];(" +
    'nwr["leisure"="fitness_centre"]' + a + ";" +
    'nwr["leisure"="sports_centre"]' + a + ";" +
    'nwr["sport"="fitness"]' + a + ";" +
    ");out center tags;";
}
async function fetchWithTimeout(url, opts, ms) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, Object.assign({}, opts, { signal: ctl.signal })); }
  finally { clearTimeout(t); }
}
// ---------- First source: OpenStreetMap Nominatim (one quick request, answers in a second or two) ----------
async function askNominatim(lat, lon) {
  const ck = "llab-nom:" + lat.toFixed(3) + "," + lon.toFixed(3) + ":gym";
  try { const c = JSON.parse(localStorage.getItem(ck) || "null"); if (c && Date.now() - c.t < 1800000 && Array.isArray(c.e) && c.e.length) return c.e; } catch (e) { /* no cache */ }
  const vb = [lon - 0.06, lat + 0.03, lon + 0.06, lat - 0.03].map((n) => n.toFixed(5)).join(",");
  const url = "https://nominatim.openstreetmap.org/search?q=" + encodeURIComponent("[gym]") + "&format=json&limit=15&viewbox=" + vb + "&bounded=1";
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
  let list;
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error("nominatim " + r.status); list = await r.json(); }
  finally { clearTimeout(t); }
  if (!Array.isArray(list)) throw new Error("odd reply");
  const els = list.map((p) => {
    const parts = String(p.display_name || "").split(",").map((s) => s.trim());
    return { type: "node", id: p.osm_id, lat: Number(p.lat), lon: Number(p.lon),
      tags: Object.assign({ name: String(p.name || parts[0] || "").slice(0, 80), "addr:street": parts.slice(1, 3).join(", ").slice(0, 100) }, { leisure: "fitness_centre" }) };
  });
  if (els.length) try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), e: els })); } catch (e) { /* storage full or blocked */ }
  return els;
}
async function askOverpass(query) {
  // Try every mirror at once (8 s each); first good answer wins. Answers are kept in localStorage for 30 min.
  const ck = "llab-ovp:" + query;
  try { const c = JSON.parse(localStorage.getItem(ck) || "null"); if (c && Date.now() - c.t < 1800000 && Array.isArray(c.e)) return c.e; } catch (e) { /* no cache */ }
  const ask = async (url, post) => {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await (post
        ? fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(query), signal: ctl.signal })
        : fetch(url + "?data=" + encodeURIComponent(query), { signal: ctl.signal }));
      if (!r.ok) throw new Error("busy " + r.status);
      const j = await r.json();
      if (!j || !Array.isArray(j.elements)) throw new Error("odd reply");
      return j.elements;
    } finally { clearTimeout(t); }
  };
  const els = await Promise.any(OVERPASS.flatMap((u) => [ask(u, false), ask(u, true)]));
  try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), e: els })); } catch (e) { /* storage full or blocked */ }
  return els;
}
// Every mirror failed: never leave an empty page. Show a big Google Maps button instead.
function mapFallback(afterEl, what, lat, lon) {
  const old = document.getElementById("mapFallback"); if (old) old.remove();
  const box = document.createElement("div"); box.id = "mapFallback"; box.setAttribute("role", "status");
  box.style.cssText = "margin:12px 0;padding:14px;border:2px solid #0a7;border-radius:12px;background:#f3fffb;color:#111;text-align:center";
  const p = document.createElement("p"); p.textContent = "Live map is busy — tap to see them on Google Maps"; p.style.cssText = "font-size:1.15em;font-weight:700;margin:0 0 10px";
  const a = document.createElement("a"); a.target = "_blank"; a.rel = "noopener";
  a.href = "https://www.google.com/maps/search/" + encodeURIComponent(what) + (isFinite(lat) && isFinite(lon) ? "/@" + (+lat).toFixed(5) + "," + (+lon).toFixed(5) + ",14z" : "");
  a.textContent = "Open " + what + " on Google Maps"; a.style.cssText = "display:block;padding:16px;border-radius:10px;background:#0a7;color:#fff;font-size:1.2em;font-weight:700;text-decoration:none";
  box.append(p, a); afterEl.after(box);
}
function clearMapFallback() { const o = document.getElementById("mapFallback"); if (o) o.remove(); }

// ---------- Postcode or town -> map spot (postcodes.io) ----------
const FULL_PC = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
const OUT_PC = /^[A-Z]{1,2}\d[A-Z\d]?$/i;
async function placeToSpot(text) {
  const q = text.trim();
  let url, pick;
  if (FULL_PC.test(q)) { url = POSTCODES + "/postcodes/" + encodeURIComponent(q); pick = (j) => j.result; }
  else if (OUT_PC.test(q)) { url = POSTCODES + "/outcodes/" + encodeURIComponent(q); pick = (j) => j.result; }
  else { url = POSTCODES + "/places?limit=1&q=" + encodeURIComponent(q); pick = (j) => j.result && j.result[0]; }
  let r;
  try { r = await fetchWithTimeout(url, {}, 15000); }
  catch { throw new Error("net"); }
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("net");
  const res = pick(await r.json());
  if (!res || typeof res.latitude !== "number" || typeof res.longitude !== "number") return null;
  return { lat: res.latitude, lon: res.longitude };
}

// ---------- Status box (loading, errors) ----------
let lastSearch = null; // so "Try again" can repeat it
let slowT = 0;
function setStatus(text, kind, retry) {
  clearTimeout(slowT);
  const box = $("#status");
  box.hidden = !text; box.className = "status" + (kind ? " " + kind : "");
  $("#statusText").textContent = text || "";
  $("#retryBtn").hidden = !retry;
}
$("#retryBtn").addEventListener("click", () => { if (lastSearch) lastSearch(); });

// ---------- Search ----------
let found = [], showing = 0, busy = false;
async function searchAt(here, where) {
  if (busy) return;
  lastSearch = () => searchAt(here, where);
  if (!navigator.onLine) { clearResults(); setStatus("You're offline. Finding gyms needs the internet. Your saved gyms still work.", "warn", true); return; }
  busy = true; clearResults(); clearMapFallback();
  setStatus("Looking for gyms " + where + "...", "loading", false);
  slowT = setTimeout(() => { $("#statusText").textContent = "Still looking. The free map can be slow when it's busy. Thanks for waiting..."; }, 8000);
  try {
    let els;
    try { els = await askNominatim(here.lat, here.lon); if (!els.length) throw new Error("none"); }
    catch (e) { els = await askOverpass(overpassQuery(here, state.km)); }
    found = tidyGyms(els, here);
    if (!found.length) {
      setStatus("No gyms found within " + state.km + " km " + where + ". Try a bigger distance, or search the map below.", "warn", false);
      showMapsMore(here);
      return;
    }
    setStatus("", "", false);
    showing = 0; renderMore();
    const t = $("#resultsTitle");
    t.textContent = found.length + (found.length === 1 ? " gym" : " gyms") + " within " + state.km + " km, nearest first";
    t.hidden = false; t.focus({ preventScroll: true }); t.scrollIntoView({ block: "start", behavior: "smooth" });
    showMapsMore(here);
  } catch (err) {
    if (navigator.onLine) mapFallback($("#statusText"), "gyms", here.lat, here.lon);
    setStatus(navigator.onLine
      ? "The free gym map is busy right now. Please wait a moment, then try again."
      : "You're offline. Finding gyms needs the internet. Your saved gyms still work.", "warn", true);
  } finally { busy = false; }
}
function clearResults() { found = []; showing = 0; $("#results").replaceChildren(); $("#resultsTitle").hidden = true; $("#moreBtn").hidden = true; $("#mapsMore").hidden = true; }
function renderMore() {
  const list = $("#results");
  for (const g of found.slice(showing, showing + PAGE)) list.appendChild(gymCard(g, true));
  showing = Math.min(found.length, showing + PAGE);
  $("#moreBtn").hidden = showing >= found.length;
}
$("#moreBtn").addEventListener("click", () => {
  const first = showing; renderMore();
  const next = $("#results").children[first]; if (next) { const h = next.querySelector("h3"); h.tabIndex = -1; h.focus(); }
});
function showMapsMore(here) {
  const p = $("#mapsMore"); p.replaceChildren();
  p.append("Can't see your gym? Some aren't on the free map yet. ");
  p.appendChild(linkOut("https://www.google.com/maps/search/gyms/@" + here.lat.toFixed(4) + "," + here.lon.toFixed(4) + ",14z", "Search gyms on Google Maps"));
  p.hidden = false;
}

// ---------- One gym card (built with textContent: map text can never run as code) ----------
function gymCard(g, withDistance) {
  const li = el("li", "card");
  const head = el("div", "card-head");
  head.appendChild(svgIcon(g.kind === "Gym" ? "i-dumbbells" : "i-bench"));
  const info = el("div");
  info.appendChild(el("h3", null, g.name || "Gym (no name on map)"));
  info.appendChild(el("p", "what", g.kind));
  if (withDistance && typeof g.km === "number") info.appendChild(el("p", "dist", sayDistance(g.km)));
  head.appendChild(info); li.appendChild(head);

  const facts = el("dl", "facts");
  const fact = (k, v) => { if (!v) return; facts.appendChild(el("dt", null, k)); const dd = el("dd"); if (typeof v === "string") dd.textContent = v; else dd.appendChild(v); facts.appendChild(dd); };
  fact("Address", g.addr);
  if (g.dial) { const a = el("a", null, g.phone); a.href = "tel:" + g.dial; fact("Phone", a); }
  if (g.hours) fact("Opening times (from the map)", g.hours);
  if (facts.children.length) li.appendChild(facts);

  const btns = el("div", "card-btns");
  // Price: their own website if the map has one, otherwise a clearly labelled web search.
  if (g.web) {
    btns.appendChild(linkOut(g.web, "Check price on their website", "btn"));
  } else {
    const q = g.name ? g.name + " gym prices" : ("gym prices " + (g.addr || "")).trim();
    if (g.name || g.addr) {
      const a = linkOut(searchLink(q), "Search the web for their prices", "btn");
      btns.appendChild(a);
      btns.appendChild(el("p", "quiet small", "No website on the map, so this is a Google search, not the gym's own site."));
    } else {
      btns.appendChild(el("p", "quiet small", "No name or website on the map. Open it in maps to see what it is."));
    }
  }
  const row = el("div", "row");
  const m = linkOut(mapsLink(g), "Open in maps", "btn ghost");
  m.prepend(svgIcon("i-pin"));
  row.appendChild(m);
  const saved = state.saved.some((s) => s.id === g.id);
  const sv = el("button", "btn ghost save", saved ? "Saved" : "Save");
  sv.type = "button"; sv.setAttribute("aria-pressed", String(saved));
  sv.setAttribute("aria-label", (saved ? "Saved: " : "Save ") + (g.name || "this gym"));
  sv.prepend(svgIcon("i-star"));
  sv.addEventListener("click", () => toggleSave(g, sv));
  row.appendChild(sv);
  btns.appendChild(row);
  li.appendChild(btns);
  return li;
}

// ---------- Save gyms (this phone only) ----------
function toggleSave(g, btn) {
  const was = state.saved.some((s) => s.id === g.id);
  if (was) state.saved = state.saved.filter((s) => s.id !== g.id);
  else state.saved = [...state.saved, { id: g.id, lat: g.lat, lon: g.lon, name: g.name, addr: g.addr, kind: g.kind, web: g.web, phone: g.phone, dial: g.dial, hours: g.hours }];
  save();
  toast(was ? "Taken off your list" : "Saved: " + (g.name || "gym"));
  if (btn && document.body.contains(btn)) {
    const now = !was;
    btn.lastChild.textContent = now ? "Saved" : "Save";
    btn.setAttribute("aria-pressed", String(now));
    btn.setAttribute("aria-label", (now ? "Saved: " : "Save ") + (g.name || "this gym"));
  }
  if (!$("#view-saved").hidden) renderSaved();
}
function renderSaved() {
  const list = $("#savedList");
  list.replaceChildren();
  // Saved gyms are re-checked as data, never trusted as code.
  for (const s of state.saved) {
    if (typeof s.lat !== "number" || typeof s.lon !== "number") continue;
    const g = { id: String(s.id), lat: s.lat, lon: s.lon, name: String(s.name || ""), addr: String(s.addr || ""), kind: s.kind === "Gym" ? "Gym" : "Sports or leisure centre",
      web: safeWeb(s.web), phone: String(s.phone || ""), dial: String(s.dial || "").replace(/[^\d+]/g, ""), hours: String(s.hours || "") };
    list.appendChild(gymCard(g, false));
  }
  $("#savedEmpty").hidden = list.children.length > 0;
}
$("#savedList").addEventListener("click", (e) => {
  // After un-saving on the Saved screen the card goes; move focus somewhere sensible.
  if (e.target.closest(".save")) setTimeout(() => { if (!$("#savedList").children.length) $("#goFind").focus(); else $("#savedTitle").focus(); }, 0);
});
$("#goFind").addEventListener("click", () => show("near", true));

// ---------- Distance chips ----------
function renderRadius() { document.querySelectorAll("[data-km]").forEach((c) => c.setAttribute("aria-pressed", String(+c.dataset.km === state.km))); }
$("#radius").addEventListener("click", (e) => {
  const c = e.target.closest("[data-km]"); if (!c) return;
  state.km = +c.dataset.km; save(); renderRadius();
  if (lastSearch && !busy) lastSearch(); // search again with the new distance
});

// ---------- Use my location ----------
$("#useLoc").addEventListener("click", () => {
  if (busy) return;
  if (!("geolocation" in navigator)) { setStatus("This phone can't share its location here. That's OK: type your postcode or town below.", "warn", false); $("#pc").focus(); return; }
  setStatus("Asking your phone where you are...", "loading", false);
  navigator.geolocation.getCurrentPosition(
    (pos) => searchAt({ lat: pos.coords.latitude, lon: pos.coords.longitude }, "near you"),
    (err) => {
      setStatus(err.code === 1
        ? "Location is turned off for this app. That's OK: type your postcode or town below."
        : "Couldn't find your location just now. Please type your postcode or town below.", "warn", false);
      $("#pc").focus();
    },
    { timeout: 15000, maximumAge: 60000, enableHighAccuracy: false }
  );
});

// ---------- Postcode or town ----------
$("#pcForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (busy) return;
  const msg = $("#pcMsg"), text = $("#pc").value.replace(/\s+/g, " ").trim();
  msg.className = "msg"; msg.textContent = "";
  if (text.length < 2) { msg.textContent = "Please type your postcode or town first."; $("#pc").focus(); return; }
  if (!/^[A-Za-z0-9 ,.'\-]+$/.test(text)) { msg.textContent = "Please use only letters and numbers, like LS1 4AP or Leeds."; $("#pc").focus(); return; }
  state.pc = text; save();
  if (!navigator.onLine) { setStatus("You're offline. Finding gyms needs the internet. Your saved gyms still work.", "warn", false); return; }
  setStatus("Finding " + text + " on the map...", "loading", false);
  let spot;
  try { spot = await placeToSpot(text); }
  catch { setStatus("Couldn't look up that place just now. Please check your internet and try again.", "warn", false); return; }
  if (!spot) { setStatus("", "", false); msg.textContent = "We couldn't find \"" + text + "\". Check the spelling, or try a full postcode like LS1 4AP."; $("#pc").focus(); return; }
  searchAt(spot, "near " + text);
});

// ---------- 3. Timer with rounds and rest ----------
const RING = 553; // circle length (2 x pi x 88)
const fmt = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const T = { parts: [], i: 0, left: 0, total: 0, endAt: 0, running: false, tick: 0, done: false };
let audio = null;
function buildParts() {
  const parts = [];
  for (let r = 1; r <= state.rounds; r++) {
    parts.push({ kind: "work", sec: state.work, round: r });
    if (state.rest && r < state.rounds) parts.push({ kind: "rest", sec: state.rest, round: r });
  }
  return parts;
}
function resetTimer() {
  clearInterval(T.tick);
  Object.assign(T, { parts: buildParts(), i: 0, running: false, done: false });
  T.total = T.left = T.parts[0].sec;
  drawTimer();
}
function drawTimer() {
  const shown = Math.ceil(T.left), part = T.parts[T.i];
  const started = T.running || T.left < T.total || T.i > 0;
  const phase = T.done ? "done" : started ? part.kind : "ready";
  $("#clockCard").dataset.phase = phase;
  $("#phase").textContent = { ready: "Ready", work: "Work", rest: "Rest", done: "Done" }[phase];
  $("#clock").textContent = fmt(shown);
  $("#clock").setAttribute("aria-label", shown + " seconds left");
  $("#ringFg").style.strokeDashoffset = String(RING * (1 - T.left / T.total));
  $("#roundSay").textContent = T.done ? "All " + state.rounds + " rounds done. Well done!"
    : started ? "Round " + part.round + " of " + state.rounds
    : state.rounds + (state.rounds === 1 ? " round" : " rounds");
  $("#startBtn").textContent = T.running ? "Pause" : T.done ? "Start again" : started ? "Carry on" : "Start";
}
function renderTimerSettings() {
  document.querySelectorAll("[data-work]").forEach((c) => c.setAttribute("aria-pressed", String(+c.dataset.work === state.work)));
  document.querySelectorAll("[data-rest]").forEach((c) => c.setAttribute("aria-pressed", String(+c.dataset.rest === state.rest)));
  $("#roundsOut").textContent = state.rounds + (state.rounds === 1 ? " round" : " rounds");
  $("#roundsDown").disabled = state.rounds <= 1; $("#roundsUp").disabled = state.rounds >= 10;
  $("#beepOn").checked = state.beep;
  const total = state.work * state.rounds + state.rest * (state.rounds - 1);
  $("#totalSay").textContent = "Total time: " + fmt(total) + " (" + state.rounds + " x " + fmt(state.work) + " work" + (state.rest && state.rounds > 1 ? ", " + fmt(state.rest) + " rest" : "") + ").";
}
function beep(long) {
  if (!state.beep) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    (long ? [0, 0.35, 0.7] : [0]).forEach((t) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = long ? 880 : 660; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t + 0.3);
      o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.3);
    });
  } catch { /* no sound on this device */ }
  if (navigator.vibrate) navigator.vibrate(long ? [300, 150, 300] : 200);
}
function tick() {
  T.left = Math.max(0, (T.endAt - Date.now()) / 1000);
  if (T.left <= 0) {
    if (T.i < T.parts.length - 1) {
      T.i++; const p = T.parts[T.i];
      T.total = T.left = p.sec; T.endAt = Date.now() + p.sec * 1000;
      $("#timerSay").textContent = (p.kind === "rest" ? "Rest" : "Work") + ". Round " + p.round + " of " + state.rounds;
      beep(false);
    } else {
      clearInterval(T.tick); T.running = false; T.done = true;
      $("#timerSay").textContent = "Time is up. All rounds done. Well done!";
      beep(true);
    }
  }
  drawTimer();
}
$("#startBtn").addEventListener("click", () => {
  if (T.running) { clearInterval(T.tick); T.running = false; $("#timerSay").textContent = "Paused"; drawTimer(); return; }
  if (T.done) resetTimer();
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* ignore */ }
  T.running = true; T.endAt = Date.now() + T.left * 1000;
  $("#timerSay").textContent = "Started. Work. Round " + T.parts[T.i].round + " of " + state.rounds;
  T.tick = setInterval(tick, 200);
  drawTimer();
});
$("#resetBtn").addEventListener("click", () => { resetTimer(); $("#timerSay").textContent = "Reset"; });
function changeSetting(fn) { fn(); save(); renderTimerSettings(); resetTimer(); }
document.querySelectorAll("[data-work]").forEach((c) => c.addEventListener("click", () => changeSetting(() => { state.work = +c.dataset.work; })));
document.querySelectorAll("[data-rest]").forEach((c) => c.addEventListener("click", () => changeSetting(() => { state.rest = +c.dataset.rest; })));
$("#roundsDown").addEventListener("click", () => changeSetting(() => { state.rounds = Math.max(1, state.rounds - 1); }));
$("#roundsUp").addEventListener("click", () => changeSetting(() => { state.rounds = Math.min(10, state.rounds + 1); }));
$("#beepOn").addEventListener("change", () => { state.beep = $("#beepOn").checked; save(); });

// ---------- Start ----------
$("#pc").value = state.pc;
renderRadius(); renderTimerSettings(); resetTimer();
show(location.hash.slice(1) || "near", false);
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

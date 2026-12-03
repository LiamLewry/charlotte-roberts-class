// Journey Planner — plain JS, no build step. Data lives in localStorage only.
// Free keyless services used (all send CORS headers, tested 16 Oct 2026):
//   postcodes.io                 UK postcode + place lookup
//   nominatim.openstreetmap.org  place + station search (max 1 request a second, results cached)
//   routing.openstreetmap.de     walking + driving routes (FOSSGIS OSRM)
// There is NO free keyless live train/bus timetable, so the app never makes up departure times.
"use strict";

const KEY = "journey-planner-v1";
const $ = (id) => document.getElementById(id);
const store = load();
function load() {
  try { return Object.assign({ profile: null, lastPlan: null, geo: {} }, JSON.parse(localStorage.getItem(KEY) || "{}")); }
  catch { return { profile: null, lastPlan: null, geo: {} }; }
}
function save() {
  const keys = Object.keys(store.geo); // keep the place cache small
  if (keys.length > 80) keys.slice(0, keys.length - 80).forEach((k) => delete store.geo[k]);
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* storage full: app still works */ }
}

/* ---------- questionnaire ---------- */
const QUESTIONS = [
  { id: "mode", title: "How do you like to travel?", hint: "Pick the one you use most. You can change it for each trip.",
    opts: [["train", "🚆", "Train"], ["bus", "🚌", "Bus"], ["car", "🚗", "Car"], ["walk", "🚶", "Walk"]] },
  { id: "stepFree", title: "Do you need step-free access?", hint: "Step-free means no stairs. Lifts and ramps are OK.",
    opts: [["yes", "♿", "Yes, I need step-free"], ["no", "👍", "No, stairs are OK"]] },
  { id: "comfort", title: "Do you need a seat or a quiet space?",
    opts: [["seat", "💺", "A seat"], ["quiet", "🤫", "A quiet space"], ["both", "✨", "Both"], ["none", "👌", "No, I'm fine"]] },
  { id: "speed", title: "How fast do you walk?",
    opts: [["slow", "🐢", "Slow — I take my time"], ["normal", "🚶", "Normal"]] },
  { id: "extra", title: "How much extra time do you want?", hint: "Spare time so you never have to rush.",
    opts: [["0", "⏱", "None"], ["10", "⏱", "10 minutes"], ["15", "⏱", "15 minutes"], ["20", "⏱", "20 minutes"], ["30", "⏱", "30 minutes"]] },
  { id: "crowds", title: "Do you want to avoid crowds?",
    opts: [["yes", "🙅", "Yes, avoid busy times"], ["no", "🙂", "No, crowds are OK"]] },
];
const MODES = { train: ["🚆", "Train"], bus: ["🚌", "Bus"], car: ["🚗", "Car"], walk: ["🚶", "Walk"] };
let qi = 0, answers = {};

function show(id) {
  document.querySelectorAll(".screen").forEach((s) => (s.hidden = s.id !== id));
  const h = $(id).querySelector("h2, legend[tabindex], [tabindex='-1']");
  if (h) h.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function optButton(value, ico, text, pressed) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "opt"; b.dataset.v = value; b.setAttribute("aria-pressed", String(!!pressed));
  b.innerHTML = `<span class="ico" aria-hidden="true">${ico}</span><span>${text}</span>`;
  return b;
}
function renderQ() {
  const q = QUESTIONS[qi];
  $("qProgress").textContent = `Question ${qi + 1} of ${QUESTIONS.length}`;
  $("qBar").style.width = ((qi + 1) / QUESTIONS.length) * 100 + "%";
  $("qTitle").textContent = q.title;
  $("qHint").textContent = q.hint || ""; $("qHint").hidden = !q.hint;
  const box = $("qOpts"); box.innerHTML = "";
  q.opts.forEach(([v, ico, t]) => {
    const b = optButton(v, ico, t, answers[q.id] === v);
    b.onclick = () => { answers[q.id] = v; box.querySelectorAll(".opt").forEach((o) => o.setAttribute("aria-pressed", String(o === b))); $("qNext").disabled = false; };
    box.appendChild(b);
  });
  $("qNext").disabled = answers[q.id] == null;
  $("qNext").textContent = qi === QUESTIONS.length - 1 ? "Save my answers" : "Next";
  $("qBack").textContent = qi === 0 ? "Cancel" : "Back";
  $("qTitle").focus({ preventScroll: true });
}
function startQuiz() { qi = 0; answers = Object.assign({}, store.profile || {}); show("scrQuiz"); renderQ(); }
$("startQuiz").onclick = startQuiz;
$("redoQuiz").onclick = startQuiz;
$("qBack").onclick = () => { if (qi === 0) return show(store.profile ? "scrProfile" : "scrWelcome"); qi--; renderQ(); };
$("qNext").onclick = () => {
  if (qi < QUESTIONS.length - 1) { qi++; return renderQ(); }
  store.profile = answers; save(); renderProfile(); show("scrProfile");
};
function answerText(id, v) { const q = QUESTIONS.find((x) => x.id === id); const o = q.opts.find((x) => x[0] === v); return o ? o[2] : "—"; }
function renderProfile() {
  const p = store.profile; const L = $("profileList"); L.innerHTML = "";
  [["mode", "Travel by"], ["stepFree", "Step-free"], ["comfort", "Seat / quiet"], ["speed", "Walking"], ["extra", "Extra time"], ["crowds", "Avoid crowds"]]
    .forEach(([id, label]) => { const li = document.createElement("li"); li.innerHTML = `<span>${label}</span><b></b>`; li.querySelector("b").textContent = answerText(id, p[id]); L.appendChild(li); });
}
$("toPlan").onclick = () => openPlan();
$("seeProfile").onclick = () => { renderProfile(); show("scrProfile"); };
$("seeLast").onclick = () => { current = store.lastPlan; renderResult(); show("scrResult"); };

/* ---------- plan form ---------- */
let mode = "train", timeMode = "leave", current = null;
const pad = (n) => String(n).padStart(2, "0");
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

function openPlan() {
  mode = (store.profile && store.profile.mode) || "train";
  const chips = $("modeChips"); chips.innerHTML = "";
  Object.entries(MODES).forEach(([v, [ico, t]]) => {
    const b = optButton(v, ico, t, v === mode);
    b.onclick = () => { mode = v; chips.querySelectorAll(".opt").forEach((o) => o.setAttribute("aria-pressed", String(o === b))); syncTimeBox(); };
    chips.appendChild(b);
  });
  if (!$("date").value) $("date").value = todayStr();
  fillStations();
  if (!$("time").value) { const m = Math.ceil((nowMin() + 5) / 5) * 5 % 1440; $("time").value = hhmm(m); }
  $("seeLast").hidden = !store.lastPlan;
  syncTimeBox(); show("scrPlan");
}
function syncTimeBox() {
  const pt = mode === "train" || mode === "bus", train = mode === "train";
  $("timeBox").hidden = mode === "bus"; $("timeChips").hidden = pt; $("ptHint").hidden = mode !== "bus";
  $("timeLabel").textContent = train ? "Look for trains around" : timeMode === "leave" ? "Leave at" : "Arrive by";
  $("stnBox").hidden = !train;
  ["from", "to"].forEach((id) => train ? $(id).setAttribute("list", "stnList") : $(id).removeAttribute("list"));
}

/* ---------- stations (for the picker and Realtime Trains links) ---------- */
const stnObj = (s) => ({ name: s[0], crs: s[1], lat: s[2], lon: s[3] });
const stnLabel = (s) => `${s[0]} (${s[1]})`;
// "Worthing (WRH)" or just "Worthing" or "WRH" -> station, else null
function pickedStation(txt) {
  const t = txt.trim().toLowerCase(); if (!t) return null;
  const m = t.match(/\(([a-z]{3})\)\s*$/);
  if (m) return STATIONS.find((s) => s[1].toLowerCase() === m[1]) || null;
  return STATIONS.find((s) => s[0].toLowerCase() === t || s[0].toLowerCase() === t.replace(/\s+(rail )?station$/, "")) || null;
}
// A station found from the map: give it a CRS code if one is within 600 m
function crsFor(st) {
  if (st.crs) return st.crs;
  let best = null;
  STATIONS.forEach((s) => { const d = km(st, { lat: s[2], lon: s[3] }); if (d < 0.6 && (!best || d < best.d)) best = { d, crs: s[1] }; });
  return best ? best.crs : null;
}
const COMMON = ["WRH", "BTN", "GBS", "DUR", "LIT", "CCH", "VIC", "LBG", "GTW"];
function fillStations() {
  const dl = $("stnList"); if (!dl.children.length) STATIONS.forEach((s) => { const o = document.createElement("option"); o.value = stnLabel(s); dl.appendChild(o); });
  const box = $("stnChips"); if (box.children.length) return;
  COMMON.forEach((c) => {
    const s = STATIONS.find((x) => x[1] === c); if (!s) return;
    const b = el("button", null, s[0] + " "); b.type = "button"; b.appendChild(el("b", null, s[1]));
    b.onclick = () => { const f = $("from"), t = $("to"); (f.value.trim() && !t.value.trim() ? t : f.value.trim() && t.value.trim() ? t : f).value = stnLabel(s); };
    box.appendChild(b);
  });
}
// Realtime Trains link (checked in a real browser: station-to-station works). Falls back to one station's board.
function rttUrl(p) {
  const a = p.stA && p.stA.crs, b = p.stB && p.stB.crs, base = "https://www.realtimetrains.co.uk/search/simple/gb-nr:";
  const t = p.known ? p.known.dep : p.time;
  const hhmmStr = t ? t.replace(":", "") : "";
  if (a && b) return base + a + "/to/gb-nr:" + b + "/" + p.date + (hhmmStr ? "/" + hhmmStr : "");
  if (a) return base + a;
  return "https://www.realtimetrains.co.uk/";
}
const rttBoth = (p) => !!(p.stA && p.stA.crs && p.stB && p.stB.crs);
document.querySelectorAll("[data-tm]").forEach((b) => (b.onclick = () => {
  timeMode = b.dataset.tm;
  document.querySelectorAll("[data-tm]").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
  $("timeLabel").textContent = timeMode === "leave" ? "Leave at" : "Arrive by";
}));
$("swap").onclick = () => { const a = $("from").value; $("from").value = $("to").value; $("to").value = a; };

class UserErr extends Error {}
let busy = false;
$("planForm").onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return; // one plan at a time (also stops double taps)
  const from = $("from").value.trim(), to = $("to").value.trim();
  $("planErr").textContent = "";
  if (!from || !to) { $("planErr").textContent = "Please type where you start (From) and where you are going (To)."; ($("from").value.trim() ? $("to") : $("from")).focus(); return; }
  if (mode !== "bus" && !$("time").value) { $("planErr").textContent = "Please pick a time."; $("time").focus(); return; }
  busy = true; $("planBtn").disabled = true;
  try {
    current = await makePlan(from, to);
    store.lastPlan = current; save();
    renderResult(); show("scrResult");
  } catch (err) {
    $("planErr").textContent = err instanceof UserErr ? err.message : "Something went wrong. Please try again.";
    if (!(err instanceof UserErr)) console.warn(err);
  } finally { busy = false; $("planBtn").disabled = false; $("planWait").textContent = ""; }
};
const wait = (t) => $("planWait").textContent = t;

/* ---------- network helpers ---------- */
async function getJSON(url, ms = 12000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal, headers: { Accept: "application/json" } });
    if (r.status === 404) return { __404: true };
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
// Nominatim usage policy: max 1 request per second, cache results, no autocomplete.
let nomiChain = Promise.resolve(), nomiLast = 0;
function nominatim(params) {
  const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=gb&" + new URLSearchParams(params);
  const run = async () => {
    const gap = nomiLast + 1100 - Date.now(); if (gap > 0) await new Promise((r) => setTimeout(r, gap));
    nomiLast = Date.now();
    try { return await getJSON(url); } finally { nomiLast = Date.now(); }
  };
  const p = nomiChain.then(run, run); nomiChain = p.catch(() => {}); return p;
}
const offlineMsg = "You are offline. Finding places needs the internet. Your last plan still works — tap 'Last plan'.";
const downMsg = "The map service is not answering right now. Please try again in a minute, or type a postcode.";

const PC_FULL = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i, PC_OUT = /^[A-Z]{1,2}\d[A-Z\d]?$/i;
async function geocode(q) {
  const key = "p:" + q.toLowerCase().replace(/\s+/g, " ");
  if (store.geo[key]) return store.geo[key];
  let place = null;
  try {
    if (PC_FULL.test(q)) {
      const pc = q.replace(/\s+/g, "").toUpperCase();
      const r = await getJSON("https://api.postcodes.io/postcodes/" + encodeURIComponent(pc));
      if (r.__404 || !r.result || r.result.latitude == null) throw new UserErr(`We can't find the postcode "${q.toUpperCase()}". Check it and try again.`);
      place = { label: r.result.postcode + (r.result.admin_district ? ", " + r.result.admin_district : ""), lat: r.result.latitude, lon: r.result.longitude };
    } else if (PC_OUT.test(q)) {
      const r = await getJSON("https://api.postcodes.io/outcodes/" + encodeURIComponent(q.toUpperCase()));
      if (r.__404 || !r.result || r.result.latitude == null) throw new UserErr(`We can't find "${q.toUpperCase()}". Try the full postcode or a place name.`);
      place = { label: r.result.outcode + (r.result.admin_district && r.result.admin_district[0] ? ", " + r.result.admin_district[0] : ""), lat: r.result.latitude, lon: r.result.longitude };
    } else {
      let r = null;
      try { r = await nominatim({ q, limit: 1 }); } catch { r = null; }
      if (Array.isArray(r) && r.length) place = { label: shortName(r[0]), lat: +r[0].lat, lon: +r[0].lon, cat: r[0].category, type: r[0].type };
      else { // back-up: postcodes.io place names (OS Open Names)
        const p = await getJSON("https://api.postcodes.io/places?limit=1&q=" + encodeURIComponent(q));
        const x = p && p.result && p.result[0];
        if (x) place = { label: x.name_1 + (x.county_unitary ? ", " + x.county_unitary : x.district_borough ? ", " + x.district_borough : ""), lat: x.latitude, lon: x.longitude };
        else if (r === null) throw new Error("both down");
      }
      if (!place) throw new UserErr(`We can't find "${q}". Try a postcode, or a bigger place name like a town.`);
    }
  } catch (e) {
    if (e instanceof UserErr) throw e;
    throw new UserErr(navigator.onLine === false ? offlineMsg : downMsg);
  }
  store.geo[key] = place; return place;
}
function shortName(r) {
  const parts = (r.display_name || r.name || "").split(",").map((s) => s.trim());
  return parts.slice(0, 2).join(", ");
}
async function findStation(pt) {
  const key = `s:${pt.lat.toFixed(3)},${pt.lon.toFixed(3)}`;
  if (store.geo[key]) return store.geo[key];
  if ((pt.cat === "railway" && /station|halt/.test(pt.type || "")) || pt.type === "train_station") return (store.geo[key] = { name: pt.label.split(",")[0], lat: pt.lat, lon: pt.lon });
  let best = null;
  for (const [dx, dy] of [[0.12, 0.08], [0.35, 0.22]]) {
    let r;
    try { r = await nominatim({ q: "railway station", limit: 15, bounded: 1, viewbox: [pt.lon - dx, pt.lat + dy, pt.lon + dx, pt.lat - dy].join(",") }); }
    catch { throw new UserErr(navigator.onLine === false ? offlineMsg : downMsg); }
    (Array.isArray(r) ? r : []).filter((x) => x.category === "railway" && /station|halt/.test(x.type)).forEach((x) => {
      const d = km(pt, { lat: +x.lat, lon: +x.lon });
      if (!best || d < best.d) best = { d, name: x.name || shortName(x), lat: +x.lat, lon: +x.lon };
    });
    if (best) break;
  }
  if (!best) return null;
  delete best.d; return (store.geo[key] = best);
}
function km(a, b) {
  const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Walking or driving time from a real map route. If the route service fails we fall back to a rough distance guess.
async function route(kind, a, b) {
  const crow = km(a, b);
  if (crow < 0.03) return { min: 0, km: 0, src: "route" };
  const c = `${a.lon},${a.lat};${b.lon},${b.lat}`;
  const urls = kind === "foot"
    ? ["https://routing.openstreetmap.de/routed-foot/route/v1/foot/" + c + "?overview=false"]
    : ["https://routing.openstreetmap.de/routed-car/route/v1/driving/" + c + "?overview=false",
       "https://router.project-osrm.org/route/v1/driving/" + c + "?overview=false"];
  for (const u of urls) {
    try {
      const r = await getJSON(u, 10000);
      if (r && r.code === "Ok" && r.routes && r.routes[0]) return { min: Math.max(1, Math.round(r.routes[0].duration / 60)), km: r.routes[0].distance / 1000, src: "route" };
    } catch { /* try next */ }
  }
  const dist = crow * 1.3;
  return { min: Math.max(1, Math.round(kind === "foot" ? dist / 4.8 * 60 : dist / 45 * 60 + 5)), km: dist, src: "rough" };
}

/* ---------- making a plan ---------- */
async function makePlan(fromQ, toQ) {
  if (!navigator.onLine) throw new UserErr(offlineMsg);
  const prof = store.profile;
  const pickA = mode === "train" ? pickedStation(fromQ) : null, pickB = mode === "train" ? pickedStation(toQ) : null;
  const asPlace = (s) => ({ label: s[0] + " station", lat: s[2], lon: s[3] });
  wait("Finding your start…"); const from = pickA ? asPlace(pickA) : await geocode(fromQ);
  wait("Finding where you are going…"); const to = pickB ? asPlace(pickB) : await geocode(toQ);
  if (km(from, to) < 0.05) throw new UserErr("From and To are the same place. Please change one of them.");
  const plan = { made: new Date().toISOString(), mode, date: $("date").value || todayStr(), timeMode, time: $("time").value,
    from, to, prof: Object.assign({}, prof), known: null, needBy: null };
  const slow = prof.speed === "slow" ? 1.4 : 1;
  if (mode === "train") {
    wait("Finding the nearest train stations…");
    const stA = pickA ? stnObj(pickA) : await findStation(from), stB = pickB ? stnObj(pickB) : await findStation(to);
    if (!stA) throw new UserErr(`We can't find a train station near "${from.label}". Try typing the station name in From, like "Leeds station".`);
    if (!stB) throw new UserErr(`We can't find a train station near "${to.label}". Try typing the station name in To, like "York station".`);
    plan.stA = Object.assign({}, stA, { crs: crsFor(stA) }); plan.stB = Object.assign({}, stB, { crs: crsFor(stB) });
    wait("Working out the walks…");
    plan.walk1 = await route("foot", from, stA); plan.walk2 = await route("foot", stB, to);
    const d = km(stA, stB);
    plan.ride = { min: Math.round(5 + (d * 1.25) / 75 * 60), km: d, src: "guess" };
    plan.sameStation = d < 0.2;
  } else if (mode === "bus") {
    const d = km(from, to);
    plan.walk1 = { min: 5, src: "guess" }; plan.walk2 = { min: 5, src: "guess" };
    plan.ride = { min: Math.round(3 + (d * 1.4) / 20 * 60), km: d, src: "guess" };
  } else if (mode === "car") {
    wait("Working out the drive…");
    plan.drive = await route("car", from, to);
  } else {
    wait("Working out the walk…");
    plan.walk = await route("foot", from, to);
  }
  [plan.walk1, plan.walk2, plan.walk].forEach((w) => { if (w) w.min = Math.round(w.min * slow); });
  return plan;
}

/* ---------- building the timeline ---------- */
const hhmm = (m) => { m = Math.round(m); const d = ((m % 1440) + 1440) % 1440; return pad(Math.floor(d / 60)) + ":" + pad(d % 60); };
const clock = (m) => hhmm(m) + (m >= 1440 ? " (next day)" : m < 0 ? " (day before)" : "");
const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const dur = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? " " + (m % 60) + " min" : ""}`);
const SRC = { route: "estimate from a map route", rough: "rough estimate — the route service did not answer", guess: "estimate from distance — not a timetable" };

function build(p) {
  const pr = p.prof, extra = +pr.extra || 0, pt = p.mode === "train" || p.mode === "bus";
  const legs = [], warn = [];
  let leave = null, arrive = null, total;
  const L = (o) => legs.push(o);
  if (pt) {
    const isT = p.mode === "train", stopA = isT ? p.stA.name + " station" : "your bus stop", stopB = isT ? p.stB.name + " station" : "the bus stop near the end";
    const base = isT ? (pr.stepFree === "yes" ? 20 : 10) : 5, waitMin = base + extra;
    let D = null, A = null, rideReal = false;
    if (p.known) {
      D = toMin(p.known.dep);
      if (p.known.arr) { A = toMin(p.known.arr); if (A < D) A += 1440; rideReal = true; } else A = D + p.ride.min;
      leave = D - waitMin - p.walk1.min; arrive = A + p.walk2.min;
    }
    const rideMin = rideReal ? A - D : p.ride.min;
    total = p.walk1.min + waitMin + rideMin + p.walk2.min;
    L({ ico: "🏠", title: "Leave " + p.from.label, at: leave, end: true });
    if (p.walk1.min) L({ ico: "🚶", title: "Walk to " + stopA, at: leave, min: p.walk1.min, tag: "estimate", note: (isT ? SRC[p.walk1.src] : "about 5 min — " + SRC.guess) + (pr.speed === "slow" ? ". Worked out for a slow pace." : "") });
    L({ ico: "⏳", title: "Wait at " + stopA, at: leave == null ? null : leave + p.walk1.min, min: waitMin,
      note: `${base} min to find your ${isT ? "platform" : "stop"}${isT && pr.stepFree === "yes" ? " and meet staff for help" : ""}` + (extra ? ` + your ${extra} min extra time.` : ".") });
    L({ ico: isT ? "🚆" : "🚌", title: (isT ? "Train to " + p.stB.name : "Bus towards " + p.to.label), at: D, min: rideMin,
      tag: rideReal ? "real" : "estimate",
      rtt: isT ? { href: rttUrl(p), both: rttBoth(p) } : null,
      note: p.known ? (rideReal ? "Times you typed in from the live website." : "Leave time from you. Ride time is an " + SRC.guess + ".") : "Ride time is an " + SRC.guess + ". Add your real time above." });
    if (p.walk2.min) L({ ico: "🚶", title: "Walk to " + p.to.label, at: A, min: p.walk2.min, tag: "estimate", note: isT ? SRC[p.walk2.src] : "about 5 min — " + SRC.guess });
    L({ ico: "📍", title: "Arrive at " + p.to.label, at: arrive, end: true });
    if (p.sameStation) warn.push("Both ends use the same station. Walking or a bus may be better for this trip.");
  } else {
    const r = p.mode === "car" ? p.drive : p.walk, park = p.mode === "car" ? Math.round(5 * (pr.speed === "slow" ? 1.4 : 1)) : 0;
    const spare = p.timeMode === "arrive" ? extra : 0;
    total = spare + r.min + park;
    const T = toMin(p.time);
    if (p.timeMode === "arrive") { arrive = T; leave = T - total; } else { leave = T; arrive = T + total; }
    let t = leave;
    L({ ico: "🏠", title: "Leave " + p.from.label, at: t, end: true });
    if (spare) { L({ ico: "⏱", title: "Spare time (your extra time)", at: t, min: spare, note: "So you never have to rush." }); t += spare; }
    if (p.mode === "car") {
      L({ ico: "🚗", title: "Drive to " + p.to.label, at: t, min: r.min, tag: "estimate", note: SRC[r.src] + ". No live traffic — allow more at busy times." }); t += r.min;
      L({ ico: "🅿️", title: "Park and walk in", at: t, min: park, tag: "estimate", note: "A guess. Check parking before you go." + (pr.stepFree === "yes" ? " Look for Blue Badge spaces." : "") }); t += park;
    } else {
      L({ ico: "🚶", title: "Walk to " + p.to.label, at: t, min: r.min, tag: "estimate", note: SRC[r.src] + (pr.speed === "slow" ? ". Worked out for a slow pace." : "") }); t += r.min;
      if (r.min > 180) warn.push("This is a very long walk (over 3 hours). A bus or train may be better.");
    }
    L({ ico: "📍", title: "Arrive at " + p.to.label, at: arrive, end: true });
  }
  // Edge case: the plan needs you to leave before now.
  if (leave != null && p.date === todayStr() && leave < nowMin()) {
    const late = nowMin() - leave;
    warn.push(pt ? `Too soon: to catch that ${p.mode} you would need to leave at ${clock(leave)} — that was ${dur(late)} ago. Pick a later ${p.mode}.`
                 : `That time has passed: you would need to leave at ${clock(leave)}, ${dur(late)} ago. Pick a later time.`);
  }
  if (pt && p.needBy && arrive != null && arrive > toMin(p.needBy))
    warn.push(`This gets you there at ${clock(arrive)} — ${dur(arrive - toMin(p.needBy))} after ${p.needBy}. Look for an earlier ${p.mode}.`);
  return { legs, warn, leave, arrive, total };
}

/* ---------- showing the result ---------- */
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function link(href, text) { const a = el("a", null, text); a.href = href; a.target = "_blank"; a.rel = "noopener"; return a; }
const nrStation = (n) => "https://www.nationalrail.co.uk/stations/" + n.toLowerCase().replace(/['’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "/";
const gmaps = (a, b, m) => "https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent(a) + "&destination=" + encodeURIComponent(b) + "&travelmode=" + m;

function renderResult() {
  const p = current; if (!p) return openPlan();
  const r = build(p), pt = p.mode === "train" || p.mode === "bus", isT = p.mode === "train";
  // summary
  const s = $("summary"); s.innerHTML = "";
  s.appendChild(el("p", "route", `${MODES[p.mode][0]} ${p.from.label} → ${p.to.label}`));
  const tot = el("p", "total", "about " + dur(r.total) + " ");
  tot.appendChild(el("span", "tag", "estimate")); s.appendChild(tot);
  s.appendChild(el("p", "when", r.leave != null ? `Leave ${clock(r.leave)} · Arrive about ${clock(r.arrive)}` : `Add your ${p.mode} time to see clock times.`));
  s.appendChild(el("p", "hint", new Date(p.date + "T12:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })));
  // warnings
  const W = $("warnings"); W.innerHTML = ""; r.warn.forEach((w) => { const d = el("div", "warn", "⚠ " + w); d.setAttribute("role", "alert"); W.appendChild(d); });
  // live times box
  $("liveBox").hidden = !pt;
  if (pt) {
    $("liveTitle").textContent = "Check live times";
    $("liveIntro").textContent = `${isT ? "Tap the yellow button for real train times. Then type yours here." : "Look up the real bus on a live website. Then type its times here."}`;
    $("knowLegend").textContent = `I know my ${p.mode} time`;
    $("depLabel").textContent = `${isT ? "Train" : "Bus"} leaves at`;
    $("arrLabel").innerHTML = `${isT ? "Train" : "Bus"} arrives at <span class="hint">(optional)</span>`;
    const Lk = $("liveLinks"); Lk.innerHTML = "";
    if (isT) {
      const rt = link(rttUrl(p), "Live times on Realtime Trains"); rt.className = "rtt"; Lk.appendChild(rt);
      Lk.appendChild(link("https://www.nationalrail.co.uk/journey-planner/", `National Rail: ${p.stA.name} to ${p.stB.name}`));
      Lk.appendChild(link(gmaps(p.stA.name + " station", p.stB.name + " station", "transit"), "Google Maps: train times"));
    } else {
      Lk.appendChild(link("https://www.traveline.info/", "Traveline: bus times"));
      Lk.appendChild(link(gmaps(p.from.label, p.to.label, "transit"), "Google Maps: bus times"));
    }
    $("depT").value = p.known ? p.known.dep : ""; $("arrT").value = p.known && p.known.arr ? p.known.arr : "";
    $("knowErr").textContent = ""; $("needBy").value = p.needBy || ""; $("needByOut").textContent = "";
  }
  // legs
  const ol = $("legs"); ol.innerHTML = "";
  r.legs.forEach((g) => {
    const li = el("li", "leg" + (g.end ? " end" : ""));
    const dot = el("div", "dot", g.ico); dot.setAttribute("aria-hidden", "true"); li.appendChild(dot);
    const b = el("div", "body");
    if (g.at != null) b.appendChild(el("div", "clock", clock(g.at)));
    b.appendChild(el("div", "title", g.title));
    if (g.min != null) {
      const d = el("div", "dur", dur(g.min) + " ");
      if (g.tag) d.appendChild(el("span", "tag" + (g.tag === "real" ? " real" : ""), g.tag === "real" ? "your time" : "estimate"));
      b.appendChild(d);
    }
    if (g.note) b.appendChild(el("p", "note", g.note));
    if (g.rtt) {
      const a = link(g.rtt.href, "Live times on Realtime Trains"); a.className = "rtt"; b.appendChild(a);
      b.appendChild(el("p", "rtt-note", g.rtt.both ? "Opens the real trains for this trip." : "Opens the station board. Pick your train from it."));
    }
    li.appendChild(b); ol.appendChild(li);
  });
  renderTips(p, r);
  $("shareOut").textContent = "";
}

function renderTips(p, r) {
  const pr = p.prof, T = $("tips"); T.innerHTML = "";
  const tip = (...parts) => { const li = el("li"); parts.forEach((x) => li.append(x)); T.appendChild(li); };
  if (pr.stepFree === "yes") {
    if (p.mode === "train") {
      tip("Check step-free access at both stations: ", link(nrStation(p.stA.name), p.stA.name), " and ", link(nrStation(p.stB.name), p.stB.name),
        ". (If a link doesn't open, find the station ", link("https://www.nationalrail.co.uk/stations/", "here"), ".)");
      tip("Ask for help: ", link("https://www.nationalrail.co.uk/help-and-assistance/passenger-assist/", "Passenger Assist"),
        " is free. Staff can meet you, bring a ramp and help you to your seat. Book ahead if you can.");
    } else if (p.mode === "bus") tip("Most buses have a ramp and a wheelchair space. Ask the driver. Check the bus company's website for step-free help.");
    else if (p.mode === "car") tip("Look for Blue Badge parking near the door. Check it before you go.");
    if (p.mode !== "car") tip("The walking parts may have steps or high kerbs. Check the route on a map first: ",
      link(gmaps(p.from.label, p.to.label, "walking"), "walking route"), ".");
  }
  if (pr.comfort === "seat" || pr.comfort === "both")
    tip(p.mode === "train" ? "Need a seat? Book a seat reservation when you buy your ticket, or ask for a priority seat." :
        p.mode === "bus" ? "Need a seat? Priority seats are near the front. It's OK to ask someone to move." : "Need a rest? Plan a stop if the trip is long.");
  if (pr.comfort === "quiet" || pr.comfort === "both")
    tip(p.mode === "train" ? "Many trains have a Quiet Coach. Look for the sign on the door or window." : "Headphones can help make a busy trip feel calmer.");
  if (pr.crowds === "yes") {
    const rush = (m) => m != null && ((m % 1440 >= 420 && m % 1440 <= 570) || (m % 1440 >= 960 && m % 1440 <= 1110));
    const wk = new Date(p.date + "T12:00").getDay() % 6 !== 0;
    tip((wk && (rush(r.leave) || rush(r.arrive)) ? "⚠ Your trip is in a busy time. " : "") +
      "Busy times are usually about 7:00–9:30 and 16:00–18:30 on weekdays. Travel outside these if you can.");
  }
  if (+pr.extra) tip(`We added your ${pr.extra} minutes of extra time` + (p.mode === "car" || p.mode === "walk" ? " (when you use 'Arrive by')." : "."));
  if (pr.speed === "slow") tip("Walking times are worked out for a slower pace.");
  tip("These are general tips, not live information.");
  $("tipsBox").hidden = false;
}

$("knowForm").onsubmit = (e) => {
  e.preventDefault();
  const dep = $("depT").value, arr = $("arrT").value; $("knowErr").textContent = "";
  if (!dep) { $("knowErr").textContent = `Please type the time your ${current.mode} leaves.`; $("depT").focus(); return; }
  if (arr && toMin(arr) <= toMin(dep) && !(toMin(dep) >= 1200 && toMin(arr) < 360)) {
    $("knowErr").textContent = "The arrive time is before the leave time. Please check both times."; $("arrT").focus(); return;
  }
  current.known = { dep, arr: arr || null }; store.lastPlan = current; save(); renderResult();
  $("summary").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};
$("needByBtn").onclick = () => {
  const v = $("needBy").value, out = $("needByOut");
  if (!v) { out.textContent = "Please pick the time you need to arrive by."; return; }
  const p = current, isT = p.mode === "train", by = toMin(v) - p.walk2.min, dep = by - p.ride.min;
  p.needBy = v; store.lastPlan = p; save();
  out.textContent = `Look for a ${p.mode} that arrives ${isT ? "at " + p.stB.name : "near the end"} by ${clock(by)}. ` +
    `That means it leaves ${isT ? p.stA.name : "your stop"} by about ${clock(dep)} (estimate). Check the live times, then type the real times above.`;
  const W = $("warnings"); W.innerHTML = ""; build(p).warn.forEach((w) => { const d = el("div", "warn", "⚠ " + w); W.appendChild(d); });
};

/* ---------- print / share / new ---------- */
function shareText() {
  const p = current, r = build(p);
  const lines = [`Journey: ${p.from.label} → ${p.to.label} (${MODES[p.mode][1]})`, new Date(p.date + "T12:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })];
  r.legs.forEach((g) => lines.push(`${g.at != null ? clock(g.at) + "  " : "• "}${g.title}${g.min != null ? ` (${dur(g.min)}${g.tag === "estimate" ? ", estimate" : ""})` : ""}`));
  lines.push(`Total: about ${dur(r.total)} (estimate).`, "Not live times — check before you go.");
  return lines.join("\n");
}
$("printBtn").onclick = () => window.print();
$("shareBtn").onclick = async () => {
  const text = shareText();
  try {
    if (navigator.share) { await navigator.share({ title: "My journey", text }); return; }
    await navigator.clipboard.writeText(text); $("shareOut").textContent = "Copied. You can paste it into a message.";
  } catch (e) { if (e && e.name === "AbortError") return; $("shareOut").textContent = "Could not share. Try Print instead."; }
};
$("newTrip").onclick = () => openPlan();

/* ---------- online / offline ---------- */
function net() {
  const off = navigator.onLine === false;
  $("netStatus").textContent = off ? "Offline — last plan still works" : "";
  $("netStatus").className = "net" + (off ? " off" : "");
}
addEventListener("online", net); addEventListener("offline", net); net();

/* ---------- start ---------- */
// Round 2: trains.js shows Home first. The whole-trip planner starts from the Home button.
window.startWholeTrip = () => {
  if (!store.profile) show("scrWelcome");
  else if (store.lastPlan && navigator.onLine === false) { current = store.lastPlan; renderResult(); show("scrResult"); }
  else openPlan();
};
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

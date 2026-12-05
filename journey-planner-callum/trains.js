/* Round 2 (11 Nov 2026): Callum's upgraded prompt.
   Home, Station Search, Live Train Map, Appointment Planner, Train Details.
   Live times + passing trains come from Realtime Trains / National Rail (their own pages, link-out, no account).
   Journey times here are ROUGH GUESSES from distance, always labelled. Nothing is saved anywhere but this phone. */
"use strict";
(() => {
  const TKEY = "journey-planner-trains-v1";
  const g = (id) => document.getElementById(id);
  let T = { station: null, appts: [] };
  try { T = Object.assign(T, JSON.parse(localStorage.getItem(TKEY) || "{}")); } catch (e) { /* fresh */ }
  const tsave = () => { try { localStorage.setItem(TKEY, JSON.stringify(T)); } catch (e) { /* blocked */ } };
  // Read the station list when first needed, not at load. Some preview sites (e.g. GitHub
  // previews used at college) load stations.js late, which made every search come back empty.
  let stCache = [];
  const ST = () => {
    if (!stCache.length && typeof STATIONS !== "undefined")
      stCache = STATIONS.map(([name, crs, lat, lon]) => ({ name, crs, lat, lon })).sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
    return stCache;
  };
  const byCrs = (c) => ST().find((s) => s.crs === c);
  const az = (a, b) => a.name.localeCompare(b.name, "en-GB");
  const norm = (s) => String(s || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  const RTT = "https://www.realtimetrains.co.uk/search/";
  const links = {
    dep: (s) => RTT + "simple/gb-nr:" + s.crs,
    pass: (s) => RTT + "detailed/gb-nr:" + s.crs,
    nrDep: (s) => "https://www.nationalrail.co.uk/live-trains/departures/" + s.crs + "/",
    nrArr: (s) => "https://www.nationalrail.co.uk/live-trains/arrivals/" + s.crs + "/",
    between: (a, b, date, hhmm) => RTT + "simple/gb-nr:" + a.crs + "/to/gb-nr:" + b.crs + "/" + date + (hhmm ? "/" + hhmm.replace(":", "") : ""),
  };
  const kmBetween = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r; const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  // Rough guess only: track is ~1.3x straight line, ~70 km/h average incl. stops, + 5 min.
  const guessMins = (a, b) => Math.round((kmBetween(a, b) * 1.3) / 70 * 60 + 5);
  const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const hm = (mins) => { const d = ((mins % 1440) + 1440) % 1440; return String(Math.floor(d / 60)).padStart(2, "0") + ":" + String(d % 60).padStart(2, "0"); };
  const pretty = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return (h % 12 || 12) + ":" + String(m).padStart(2, "0") + (h < 12 ? "am" : "pm"); };
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const out = (href, text, cls) => { const a = mk("a", cls || "btn ghost", text); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.append(mk("span", "sr-only", " (opens a new tab)")); return a; };
  const tToast = (msg) => { const t = g("tToast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tToast.t); tToast.t = setTimeout(() => t.classList.remove("show"), 2600); };

  function search(q) {
    const n = norm(q); if (n.length < 2) return [];
    const up = q.trim().toUpperCase();
    const code = /^[A-Z]{3}$/.test(up) ? ST().filter((s) => s.crs === up) : [];
    // A to Z: names that start with what you typed first, then names that contain it.
    const starts = ST().filter((s) => norm(s.name).startsWith(n)).sort(az);
    const has = ST().filter((s) => !norm(s.name).startsWith(n) && norm(s.name).includes(n)).sort(az);
    return [...new Set(code.concat(starts, has))].slice(0, 12);
  }
  // Browse by first letter, A to Z
  const byLetter = (L) => ST().filter((s) => s.name[0].toUpperCase() === L);
  // A station picker: input + matching buttons. onPick(station)
  function picker(input, list, onPick) {
    const fill = (items) => {
      list.replaceChildren();
      items.forEach((s) => {
        const b = mk("button", "pick-st"); b.type = "button";
        b.append(mk("strong", null, s.name), mk("span", "crs", s.crs));
        b.addEventListener("click", () => { input.value = s.name; list.replaceChildren(); onPick(s); });
        list.append(b);
      });
    };
    const draw = () => {
      fill(search(input.value));
      if (input.value.trim().length >= 2 && !list.children.length) list.append(mk("p", "hint", "No station found. Check the spelling."));
    };
    input.addEventListener("input", draw);
    input.addEventListener("keyup", draw); // some phone keyboards are slow to send "input"
    return { fill };
  }

  /* ---------- screens + tabs ---------- */
  const TABS = { scrHome: "home", scrStation: "station", scrMap: "map", scrAppt: "appt", scrTrain: "appt" };
  function go(id) {
    show(id);
    g("tabs").hidden = false;
    document.querySelectorAll("#tabs .tab").forEach((t) => (t.dataset.tab === TABS[id] ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
    if (id === "scrStation") renderStation();
    if (id === "scrMap") renderMap();
    if (id === "scrAppt") renderAppts();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tgo]"); if (!b) return;
    go(b.dataset.tgo);
  });
  // Leaving to the old whole-trip planner hides the train tabs' highlight but keeps them
  g("wholeTrip").addEventListener("click", () => { document.querySelectorAll("#tabs .tab").forEach((t) => t.removeAttribute("aria-current")); window.startWholeTrip(); });

  /* ---------- Station Search ---------- */
  function setStation(s) { T.station = s.crs; tsave(); renderStation(); }
  function renderStation() {
    const s = byCrs(T.station), box = g("stCard");
    box.replaceChildren(); box.hidden = !s;
    if (!s) return;
    box.append(mk("h3", null, s.name + " "), mk("p", "crs-big", "Station code: " + s.crs));
    box.querySelector("h3").append(mk("span", "rail-pill", "🚆"));
    const grid = mk("div", "st-btns");
    grid.append(out(links.dep(s), "🕒 Departures (live) ↗", "btn primary"), out(links.nrArr(s), "🛬 Arrivals (live) ↗", "btn primary"),
      out(links.pass(s), "🚄 Trains passing through ↗", "btn ghost"), out(links.nrDep(s), "National Rail board ↗", "btn ghost"));
    box.append(grid);
    const row = mk("div", "st-btns two");
    const m = mk("button", "btn ghost", "🗺 See on the map"); m.type = "button"; m.dataset.tgo = "scrMap";
    const p = mk("button", "btn ghost", "⏰ Plan an appointment from here"); p.type = "button";
    p.addEventListener("click", () => { apptFrom = s; g("aFrom").value = s.name; go("scrAppt"); });
    row.append(m, p); box.append(row);
    box.append(mk("p", "hint", "Live times open Realtime Trains or National Rail. They are real and free."));
  }
  const stPick = picker(g("stInput"), g("stList"), setStation);
  // A to Z buttons: tap a letter to see every station starting with it, in order
  (() => {
    const row = g("stAZ"); if (!row) return;
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((L) => {
      const b = mk("button", "az-btn", L); b.type = "button"; b.setAttribute("aria-label", "Stations starting with " + L);
      b.addEventListener("click", () => {
        g("stInput").value = "";
        const items = byLetter(L);
        stPick.fill(items);
        if (!items.length) g("stList").append(mk("p", "hint", "No stations start with " + L + "."));
        row.querySelectorAll(".az-btn").forEach((x) => x.removeAttribute("aria-pressed")); b.setAttribute("aria-pressed", "true");
      });
      row.append(b);
    });
  })();

  /* ---------- Live Train Map ---------- */
  function renderMap() {
    const s = byCrs(T.station);
    g("mapEmpty").hidden = !!s; g("mapBox").hidden = !s;
    if (!s) return;
    g("mapTitle").textContent = "🗺 Map: " + s.name;
    const d = 0.025, src = `https://www.openstreetmap.org/export/embed.html?bbox=${(s.lon - d * 1.6).toFixed(4)},${(s.lat - d).toFixed(4)},${(s.lon + d * 1.6).toFixed(4)},${(s.lat + d).toFixed(4)}&layer=mapnik&marker=${s.lat},${s.lon}`;
    const f = g("mapFrame"); if (f.dataset.src !== src) { f.src = src; f.dataset.src = src; }
    g("mapLive").replaceChildren(out(links.pass(s), "🚄 Live trains at " + s.name + " ↗", "btn primary wide"));
    const near = ST().filter((x) => x.crs !== s.crs).map((x) => ({ x, k: kmBetween(s, x) })).filter((o) => o.k <= 12).sort((a, b) => a.k - b.k).slice(0, 6);
    const ul = g("nearSt"); ul.replaceChildren();
    near.forEach(({ x, k }) => {
      const b = mk("button", "pick-st"); b.type = "button";
      b.append(mk("strong", null, x.name), mk("span", "crs", (k * 0.621).toFixed(1) + " miles"));
      b.addEventListener("click", () => { T.station = x.crs; tsave(); renderMap(); g("mapTitle").focus(); });
      const li = mk("li"); li.append(b); ul.append(li);
    });
  }

  /* ---------- Appointment Planner ---------- */
  let apptFrom = null, apptTo = null;
  picker(g("aFrom"), g("aFromList"), (s) => { apptFrom = s; });
  picker(g("aTo"), g("aToList"), (s) => { apptTo = s; });
  const todayStr = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  g("aDate").value = todayStr(); g("aDate").min = todayStr();
  function planAppt(e) {
    e.preventDefault();
    const msg = g("aMsg"); msg.textContent = "";
    if (!apptFrom) { msg.textContent = "Pick the station you start from."; g("aFrom").focus(); return; }
    if (!apptTo) { msg.textContent = "Pick the station near your appointment."; g("aTo").focus(); return; }
    if (apptFrom.crs === apptTo.crs) { msg.textContent = "The two stations are the same. Pick another one."; g("aTo").focus(); return; }
    const date = g("aDate").value, time = g("aTime").value;
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) { msg.textContent = "Pick the date."; g("aDate").focus(); return; }
    if (!/^\d\d:\d\d$/.test(time)) { msg.textContent = "Pick your appointment time."; g("aTime").focus(); return; }
    const walk = Math.min(120, Math.max(0, Number(g("aWalk").value) || 0)), spare = Number(document.querySelector("input[name=aSpare]:checked").value);
    const ride = guessMins(apptFrom, apptTo);
    const arriveBy = toMin(time) - walk - spare, leaveBy = arriveBy - ride - 10;   // 10 min to get to the platform
    const a = { id: Date.now().toString(36), from: apptFrom.crs, to: apptTo.crs, date, time, walk, spare, ride, arriveBy: hm(arriveBy), leaveBy: hm(leaveBy) };
    T.appts = [a].concat(T.appts.filter((x) => !(x.from === a.from && x.to === a.to && x.date === a.date && x.time === a.time))).slice(0, 10);
    tsave(); openTrain(a.id);
  }
  g("apptForm").addEventListener("submit", planAppt);
  function renderAppts() {
    const ul = g("apptList"); ul.replaceChildren();
    g("apptSaved").hidden = !T.appts.length;
    T.appts.forEach((a) => {
      const f = byCrs(a.from), t = byCrs(a.to); if (!f || !t) return;
      const li = mk("li"), b = mk("button", "pick-st"); b.type = "button";
      b.append(mk("strong", null, f.name + " → " + t.name), mk("span", "crs", new Date(a.date + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + " · " + pretty(a.time)));
      b.addEventListener("click", () => openTrain(a.id));
      li.append(b); ul.append(li);
    });
  }

  /* ---------- Train Details ---------- */
  function openTrain(id) {
    const a = T.appts.find((x) => x.id === id); if (!a) return;
    const f = byCrs(a.from), t = byCrs(a.to), box = g("trainBox");
    box.replaceChildren();
    box.append(mk("h3", "tr-route", f.name + " → " + t.name));
    const steps = mk("ol", "tr-steps");
    const step = (time, text, tag) => { const li = mk("li"); li.append(mk("span", "tr-time", pretty(time)), mk("span", "tr-text", text)); if (tag) li.append(mk("span", "tag est", tag)); steps.append(li); };
    step(a.leaveBy, "Be at " + f.name + " station", "guess");
    step(hm(toMin(a.leaveBy) + 10), "Train leaves around here", "guess");
    step(a.arriveBy, "Arrive at " + t.name + " by this time", "");
    step(hm(toMin(a.time) - a.walk), a.walk ? "Walk " + a.walk + " min to your appointment" : "Go to your appointment", "");
    step(a.time, "⭐ Your appointment", "");
    box.append(steps);
    box.append(mk("p", "tr-note", "Train ride: about " + a.ride + " minutes (" + Math.round(kmBetween(f, t) * 0.621) + " miles). A rough guess from distance, not a timetable."));
    box.append(mk("p", "tr-note", "Spare time built in: " + a.spare + " minutes."));
    const real = mk("div", "st-btns");
    real.append(out(links.between(f, t, a.date, hm(toMin(a.leaveBy) - 15)), "🚆 Real trains " + f.crs + " → " + t.crs + " ↗", "btn primary"),
      out(links.nrDep(f), "National Rail: " + f.name + " ↗", "btn ghost"),
      out(links.nrArr(t), "Arrivals at " + t.name + " ↗", "btn ghost"));
    box.append(real);
    box.append(mk("p", "hint", "Pick a real train that arrives before " + pretty(a.arriveBy) + "."));
    const del = mk("button", "link-btn", "Delete this plan"); del.type = "button";
    del.addEventListener("click", () => { T.appts = T.appts.filter((x) => x.id !== a.id); tsave(); tToast("Plan deleted"); go("scrAppt"); });
    box.append(del);
    go("scrTrain");
  }

  window.TRAINS = { state: () => T, search, guessMins };
  go("scrHome");
})();

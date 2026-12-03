/* Remind me — SIMPLE version (built from SIMPLE-PROMPT.md). A trimmed copy of after.js.
   Same engine: 3 chocolate times a day. "I got my chocolate" = well done + tick. "Later" = 15 minutes.
   Laid out one thing at a time: one big button per screen, two tabs, welcome once.
   Data stays on this phone: localStorage "remind-me-simple-v1" (separate from the BEFORE and AFTER pages).
   A copy of the next times goes into Cache Storage so the service worker can show late pop-ups. */
"use strict";

const KEY = "remind-me-simple-v1";
const PAGE = "simple";
const TAG = "simple-choc-";
const LATER_MIN = 15;
const MISS_AFTER = 60 * 60e3;          // after 1 hour a time counts as "missed" (gently)
const SAY = "Go to the shop and get chocolate";
const BLOCKED = "Pop-ups are blocked on this phone. The app still rings when open.";
const SLOTS = [
  { id: "first", name: "First time", def: "10:00", icon: "☀️" },
  { id: "second", name: "Second time", def: "17:00", icon: "🌆" },
  { id: "third", name: "Late snack", def: "22:00", icon: "🌙" },
];
const $ = (s) => document.querySelector(s);
const slotById = (id) => SLOTS.find((s) => s.id === id);

/* ---------- data ---------- */
function fresh() {
  const times = {};
  SLOTS.forEach((s) => { times[s.id] = { time: s.def, on: true }; });
  return { seen: false, times, days: {}, later: {}, fired: {} };
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.times) { const f = fresh(); SLOTS.forEach((s) => { if (!d.times[s.id]) d.times[s.id] = f.times[s.id]; }); return Object.assign(f, d); }
  } catch (e) { /* broken data: start fresh */ }
  return fresh();
}
let data = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { toast("Could not save. Is the phone full?"); }
  scheduleSync();
}

/* ---------- time helpers (same as after.js) ---------- */
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
function dueOn(slotId, dayTs) {
  const [h, m] = data.times[slotId].time.split(":").map(Number);
  const d = new Date(dayTs); d.setHours(h, m, 0, 0); return d.getTime();
}
function nice(t) {      // 10:00 am, 5:00 pm
  const d = new Date(t); let h = d.getHours(); const ap = h < 12 ? "am" : "pm";
  h = h % 12 || 12; return h + ":" + pad(d.getMinutes()) + " " + ap;
}
const niceHM = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); return nice(d.getTime()); };
function inWords(ms) {
  const min = Math.max(0, Math.round(ms / 60e3));
  if (min < 1) return "now";
  const h = Math.floor(min / 60), m = min % 60;
  const hs = h ? h + (h === 1 ? " hour" : " hours") : "", ms2 = m ? m + (m === 1 ? " minute" : " minutes") : "";
  return "in " + [hs, ms2].filter(Boolean).join(" ");
}
const isDone = (slotId, now) => ((data.days[dayKey(now)] || {})[slotId]) === "done";

// What is this time doing today? off / done / later / upcoming / now / missed
function status(slotId, now) {
  const t = data.times[slotId];
  if (!t.on) return "off";
  if (isDone(slotId, now)) return "done";
  if (data.later[slotId]) return "later";
  const due = dueOn(slotId, now);
  if (now < due) return "upcoming";
  return now - due < MISS_AFTER ? "now" : "missed";
}
function nextFor(slotId, now) {
  if (!data.times[slotId].on) return null;
  if (data.later[slotId]) return data.later[slotId];
  const due = dueOn(slotId, now);
  if (due > now && !isDone(slotId, now)) return due;
  const tom = new Date(now); tom.setDate(tom.getDate() + 1);
  return dueOn(slotId, tom.getTime());
}
function nextAny(now) {
  let best = null;
  SLOTS.forEach((s) => { const t = nextFor(s.id, now); if (t && (!best || t < best.at)) best = { id: s.id, at: t }; });
  return best;
}
function dayWord(t, now) {
  if (dayKey(t) === dayKey(now)) return "today";
  const tom = new Date(now); tom.setDate(tom.getDate() + 1);
  return dayKey(t) === dayKey(tom.getTime()) ? "tomorrow" : new Date(t).toLocaleDateString("en-GB", { weekday: "long" });
}
const sortedSlots = () => SLOTS.slice().sort((a, b) => data.times[a.id].time.localeCompare(data.times[b.id].time));
// The earliest time that is due, missed or waiting for "Later" and not ticked yet. This is what the big button is for.
function dueSlot(now) {
  return sortedSlots().find((s) => ["now", "missed", "later"].includes(status(s.id, now))) || null;
}

/* ---------- screens ---------- */
let view = "today";
const VIEWS = { welcome: "#viewWelcome", today: "#viewToday", times: "#viewTimes", made: "#viewMade" };
function go(v, focus = true) {
  view = v;
  Object.entries(VIEWS).forEach(([k, sel]) => { $(sel).hidden = k !== v; });
  document.querySelectorAll(".tab").forEach((t) => { if (t.dataset.go === v) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current"); });
  $(".tabs").hidden = v === "welcome" || v === "made";     // one thing at a time
  render();
  if (focus) { const h = $(VIEWS[v] + " h2"); if (h) h.focus({ preventScroll: true }); scrollTo(0, 0); }
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) { e.preventDefault(); go(b.dataset.go); } });

function render() {
  const now = Date.now();
  if (view === "today") renderToday(now);
  if (view === "times") renderTimesState();
}

function renderToday(now) {
  const nx = nextAny(now);
  if (nx) {
    $("#nextLabel").textContent = "Next · " + slotById(nx.id).name;
    $("#nextTime").textContent = nice(nx.at);
    $("#nextIn").textContent = (dayWord(nx.at, now) === "today" ? "Today, " : dayWord(nx.at, now) === "tomorrow" ? "Tomorrow, " : "") + inWords(nx.at - now);
  } else {
    $("#nextLabel").textContent = "Next";
    $("#nextTime").textContent = "Off";
    $("#nextIn").textContent = "All your times are off.";
  }
  // the one big button + up to two small ones
  const due = dueSlot(now), p = permission();
  $("#mapBig").hidden = !!due;
  $("#gotBig").hidden = !due;
  $("#laterSmall").hidden = !due;
  $("#mapSmall").hidden = !due;
  $("#permSmall").hidden = !!due || p !== "default";
  $("#practiceBtn").hidden = !!due;
  if (due) { $("#gotBig").dataset.slot = due.id; $("#laterSmall").dataset.slot = due.id; }
  $("#todayHint").textContent = p === "denied" ? BLOCKED : due ? "Tap the big button when you have your chocolate." : "Opens a map.";

  const on = SLOTS.filter((s) => data.times[s.id].on);
  const list = $("#todayList");
  const html = sortedSlots().map((s) => {
    const st = status(s.id, now), t = data.times[s.id];
    const cls = "slot" + (st === "done" ? " is-done" : "") + (nx && nx.id === s.id && dayKey(nx.at) === dayKey(now) ? " is-next" : "");
    const chip = {
      off: ["off", "Off"], done: ["done", "✓ Done"], upcoming: ["next", "Coming up"],
      later: ["later", "Later · " + (data.later[s.id] ? nice(data.later[s.id]) : "")], now: ["later", "Now!"], missed: ["miss", "Missed. That's OK"],
    }[st];
    return `<li class="${cls}" data-slot="${s.id}"><span class="slot-icon" aria-hidden="true">${s.icon}</span>
      <span class="slot-main"><span class="slot-name">${s.name}</span><br><span class="slot-sub">${niceHM(t.time)}</span></span>
      <span class="chip ${chip[0]}">${chip[1]}</span></li>`;
  }).join("");
  if (list.dataset.html !== html) { list.innerHTML = html; list.dataset.html = html; }   // only redraw when something changed
  const done = on.filter((s) => isDone(s.id, now)).length;
  $("#allOff").hidden = on.length > 0;
  list.hidden = on.length === 0;
  const allDone = on.length > 0 && done === on.length;
  $("#allDone").hidden = !allDone;
  if (allDone && nx) $("#allDoneNext").textContent = "Next one: " + dayWord(nx.at, now) + " at " + nice(nx.at) + ".";
}
$("#gotBig").addEventListener("click", (e) => gotIt(e.currentTarget.dataset.slot, false));
$("#laterSmall").addEventListener("click", (e) => later(e.currentTarget.dataset.slot, false));

/* ---------- my times ---------- */
function buildTimes() {
  const ul = $("#timeCards"); ul.innerHTML = "";
  SLOTS.forEach((s) => {
    const li = document.createElement("li");
    li.className = "tcard"; li.id = "card-" + s.id;
    li.innerHTML = `<div class="tcard-head"><span aria-hidden="true">${s.icon}</span><span class="tcard-name">${s.name}</span>
        <button class="switch" type="button" role="switch" id="sw-${s.id}" aria-label="${s.name} on or off"><span id="st-${s.id}"></span><span class="track" aria-hidden="true"></span></button></div>
      <label for="time-${s.id}">Time, every day</label>
      <input class="time-input" type="time" id="time-${s.id}">`;
    ul.appendChild(li);
    const inp = li.querySelector("input"), sw = li.querySelector(".switch");
    inp.value = data.times[s.id].time;
    inp.addEventListener("change", () => setTime(s.id, inp));
    sw.addEventListener("click", () => {
      data.times[s.id].on = !data.times[s.id].on;
      delete data.later[s.id];
      save(); renderTimesState();
      toast(s.name + (data.times[s.id].on ? " is on ✓" : " is off"));
    });
  });
  renderTimesState();
}
function renderTimesState() {
  SLOTS.forEach((s) => {
    const on = data.times[s.id].on;
    const sw = $("#sw-" + s.id); if (!sw) return;
    sw.setAttribute("aria-checked", String(on));
    $("#st-" + s.id).textContent = on ? "On" : "Off";
    $("#card-" + s.id).classList.toggle("is-off", !on);
    const inp = $("#time-" + s.id); if (document.activeElement !== inp) inp.value = data.times[s.id].time;
  });
}
function setTime(id, inp) {
  const v = inp.value;
  if (!/^\d\d:\d\d$/.test(v)) { inp.value = data.times[id].time; toast("Time not changed"); return; }
  if (v === data.times[id].time) return;
  data.times[id].time = v;
  delete data.later[id];
  delete data.fired[dayKey(Date.now()) + "|" + id];     // a new time later today can ring again
  save();
  toast(slotById(id).name + " is now " + niceHM(v) + " ✓");
}
$("#resetTimes").addEventListener("click", () => {
  SLOTS.forEach((s) => { data.times[s.id] = { time: s.def, on: true }; delete data.later[s.id]; });
  save(); buildTimes(); toast("Back to 10am, 5pm and 10pm ✓");
});

/* ---------- the reminder screen ---------- */
let ringing = null;       // { id, practice }
const queue = [];
function ring(id, practice) {
  if (ringing) { if (!queue.some((q) => q.id === id)) queue.push({ id, practice }); return; }
  ringing = { id, practice };
  const s = slotById(id);
  $("#ringKind").textContent = practice ? "Practice · chocolate time" : "Chocolate time";
  $("#ringWhen").textContent = s.name + " · " + niceHM(data.times[id].time) + " · Comfort food";
  $("#ringAsk").hidden = false; $("#ringWell").hidden = true;
  $("#ring").hidden = false;
  $("#ringGot").focus();
  if (!practice) { chime(); if (navigator.vibrate) try { navigator.vibrate([300, 120, 300]); } catch (e) { /* ignore */ } }
}
function closeRing() {
  $("#ring").hidden = true; ringing = null;
  render();
  const nxt = queue.shift(); if (nxt) setTimeout(() => ring(nxt.id, nxt.practice), 300);
}
function gotIt(id, practice) {
  if (!slotById(id)) return;
  const now = Date.now();
  if (!practice) {
    const k = dayKey(now); data.days[k] = data.days[k] || {}; data.days[k][id] = "done";
    delete data.later[id]; save(); closeNotif(id);
  }
  if (!ringing) ringing = { id, practice };
  const nx = nextAny(Date.now());
  $("#wellNext").textContent = practice ? "That was practice. Nothing changed." : nx ? "Next one: " + dayWord(nx.at, now) + " at " + nice(nx.at) + "." : "";
  $("#ringAsk").hidden = true; $("#ringWell").hidden = false; $("#ring").hidden = false;
  $("#wellClose").focus();
  render();
}
function later(id, practice) {
  if (practice) { closeRing(); toast("That was practice. Nothing changed."); return; }
  if (!slotById(id)) return;
  data.later[id] = Date.now() + LATER_MIN * 60e3;
  save(); closeNotif(id);
  closeRing();
  toast("OK. I'll remind you again at " + nice(data.later[id]) + ".");
}
$("#ringGot").addEventListener("click", () => gotIt(ringing.id, ringing.practice));
$("#ringLater").addEventListener("click", () => later(ringing.id, ringing.practice));
$("#wellClose").addEventListener("click", closeRing);
$("#ring").addEventListener("keydown", (e) => {   // keep keyboard focus inside the reminder screen
  if (e.key !== "Tab") return;
  const f = [...$("#ring").querySelectorAll("button, a")].filter((x) => x.offsetParent);
  if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});
$("#practiceBtn").addEventListener("click", () => ring((nextAny(Date.now()) || { id: "first" }).id, true));

/* ---------- sound (soft two-note chime) ---------- */
let audio = null;
document.addEventListener("pointerdown", () => { if (!audio && (window.AudioContext || window.webkitAudioContext)) try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no sound */ } }, { once: true });
function chime() {
  if (!audio) return;
  try {
    [660, 880].forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.3;
      o.frequency.value = f; o.type = "sine";
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.65);
    });
  } catch (e) { /* no sound */ }
}

/* ---------- the clock: check every second ---------- */
function tick() {
  const now = Date.now();
  if (!data.seen) { render(); return; }      // wait until they press "Let's start"
  const today = dayKey(now);
  SLOTS.forEach((s) => {
    if (!data.times[s.id].on || isDone(s.id, now)) return;
    if (data.later[s.id]) {
      if (now >= data.later[s.id]) { delete data.later[s.id]; save(); fire(s.id); }
      return;
    }
    const due = dueOn(s.id, now), fk = today + "|" + s.id;
    if (now >= due && now - due < MISS_AFTER && !data.fired[fk]) { data.fired[fk] = now; save(); fire(s.id); }
  });
  // tidy old days (keep one week)
  const cut = now - 7 * 864e5;
  Object.keys(data.days).forEach((k) => { if (new Date(k + "T12:00").getTime() < cut) delete data.days[k]; });
  Object.keys(data.fired).forEach((k) => { if (data.fired[k] < cut) delete data.fired[k]; });
  render();
}
function fire(id) {
  ring(id, false);
  const s = slotById(id);
  notify("🍫 " + SAY, s.name + " · " + niceHM(data.times[id].time) + " · Comfort food", id);
}

/* ---------- pop-ups (notifications) ---------- */
const hasNotif = "Notification" in window;
const permission = () => (hasNotif ? Notification.permission : "unsupported");
function swReg() {
  if (!("serviceWorker" in navigator)) return Promise.resolve(null);
  return Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 3000))]);
}
async function notify(title, body, id) {
  if (permission() !== "granted") return false;
  const opts = { body, tag: TAG + id, icon: "icon-192.png", badge: "icon-192.png", requireInteraction: true, renotify: true,
    vibrate: [300, 120, 300], data: { page: PAGE, kind: "choc", id },
    actions: [{ action: "done", title: "I got it" }, { action: "snooze", title: "Later (15 min)" }] };
  try {
    const reg = await swReg();
    if (reg && reg.showNotification) { await reg.showNotification(title, opts); return true; }
    delete opts.actions; new Notification(title, opts); return true;
  } catch (e) { console.warn("pop-up failed", e); return false; }
}
async function closeNotif(id) {
  try { const reg = await swReg(); if (reg) (await reg.getNotifications({ tag: TAG + id })).forEach((n) => n.close()); } catch (e) { /* ignore */ }
}
async function askPermission() {
  if (!hasNotif) { toast("This browser cannot show pop-ups. The app still rings when open."); render(); return; }
  let r; try { r = await Notification.requestPermission(); } catch (e) { r = Notification.permission; }
  if (r === "granted") { toast("Pop-ups are on ✓ They can be late. The app always rings when open."); registerPeriodic(); scheduleSync(); }
  else toast("OK. The app will still ring when it is open.");
  render();
}
async function registerPeriodic() {
  try { const reg = await swReg(); if (reg && "periodicSync" in reg) await reg.periodicSync.register("remind-me-check", { minInterval: 15 * 60e3 }); } catch (e) { /* needs installed app */ }
}
$("#permSmall").addEventListener("click", askPermission);

/* ---------- copy for the service worker (late pop-ups when the app is closed) ---------- */
let syncT = null;
function scheduleSync() { clearTimeout(syncT); syncT = setTimeout(syncSchedule, 300); }
async function syncSchedule() {
  if (!("caches" in window)) return;
  const now = Date.now(), list = [];
  SLOTS.forEach((s) => {
    const at = nextFor(s.id, now); if (!at) return;
    list.push({ tag: TAG + s.id, at, title: "🍫 " + SAY, body: s.name + " · " + niceHM(data.times[s.id].time) + " · Comfort food",
      data: { page: PAGE, kind: "choc", id: s.id }, actions: [{ action: "done", title: "I got it" }, { action: "snooze", title: "Later (15 min)" }] });
  });
  try { const c = await caches.open("remind-me-data"); await c.put("schedule-simple.json", new Response(JSON.stringify({ saved: now, list }), { headers: { "Content-Type": "application/json" } })); }
  catch (e) { /* storage blocked: fine */ }
}

/* ---------- actions from a tapped pop-up ---------- */
function handleAction(action, id) {
  if (!slotById(id)) return;
  if (action === "done") gotIt(id, false);
  else if (action === "snooze") { if (ringing) closeRing(); later(id, false); }
  else if (["now", "later"].includes(status(id, Date.now())) || action === "open") ring(id, false);
}

/* ---------- copy the simple prompt ---------- */
$("#copyBtn").addEventListener("click", async () => {
  const text = $("#simplePrompt").textContent, st = $("#copyStatus");
  let ok = false;
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) { /* try the old way */ }
  if (!ok) {
    try {
      const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.left = "-999px";
      document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove();
    } catch (e) { ok = false; }
  }
  st.textContent = ok ? "Copied ✓ Now paste it anywhere." : "Could not copy. Press and hold the text, then choose Copy.";
  if (ok) toast("Copied ✓");
});

/* ---------- welcome: once ---------- */
$("#startBtn").addEventListener("click", () => { data.seen = true; save(); go("today"); toast("Your 3 chocolate times are set ✓"); });

/* ---------- toast ---------- */
let toastT = null;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3200); }

/* ---------- start ---------- */
document.querySelectorAll("[data-art]").forEach((n) => { if (window.chocSVG) n.innerHTML = window.chocSVG("s" + n.dataset.art, n.dataset.label); });
buildTimes();
go(data.seen ? "today" : "welcome", false);
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(() => { if (permission() === "granted") registerPeriodic(); scheduleSync(); }).catch((e) => console.warn("sw failed", e));
  navigator.serviceWorker.addEventListener("message", (e) => { const m = e.data || {}; if (m.type === "notif" && m.page === PAGE && m.id) handleAction(m.action, m.id); });
}
(function fromUrl() {
  const q = new URLSearchParams(location.search);
  if (q.get("id")) { data.seen = true; save(); go("today", false); handleAction(q.get("action"), q.get("id")); history.replaceState(null, "", location.pathname); }
})();
scheduleSync();
tick();
setInterval(tick, 1000);

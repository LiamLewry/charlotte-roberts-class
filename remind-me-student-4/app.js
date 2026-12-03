/* Remind me — the student's chocolate reminder app ("Go to the shop and get chocolate"),
   built on the class Remind Me engine: reminders + alarms. No server, no keys, no accounts.
   Data lives in localStorage ("remind-me-v1"). A copy of the upcoming schedule is
   put in Cache Storage so the service worker can read it (it cannot read localStorage).

   How alerts fire (honest version):
   1. App open: a 1-second check rings the in-app alarm (sound + buzz + big buttons)
      and shows a system notification through the service worker.
   2. Notification Triggers (TimestampTrigger): if the browser has them, notifications are
      also pre-scheduled so they show even when the app is closed. Few browsers have this.
   3. Periodic Background Sync: if the browser allows it (installed Chrome on Android),
      the service worker wakes up now and then and shows anything that is due.
   4. Opening the app always catches up: overdue reminders show in red. */
"use strict";

const KEY = "remind-me-v1";
const SNOOZE_MIN = 5;
const RING_LATE_REMINDER = 12 * 3600e3;  // reminders older than this go straight to "Overdue" without ringing
const RING_LATE_ALARM = 30 * 60e3;       // alarms more than 30 min late are logged as missed
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const SOUNDS = [
  { id: "beep", name: "Beep beep" },
  { id: "chime", name: "Chime" },
  { id: "siren", name: "Loud siren" },
  { id: "gentle", name: "Gentle" },
];
const REPEAT_LABEL = { none: "", daily: "Every day", weekdays: "Weekdays", weekly: "Every week" };

/* The student's own reminder (from their worksheet). Change the words or times here.
   Times are from the tutor's notes about the back of the sheet (not seen by us yet): check them. */
const CHOC_TEXT = "Go to the shop and get chocolate";
const CHOC_TAG = "Comfort food";
const CHOC_LATE = 60 * 60e3;   // a chocolate time missed by more than 1 hour quietly moves on to the next one
const CHOC_SLOTS = [
  { slot: "first", name: "First", time: "10:00", note: "" },
  { slot: "second", name: "Second", time: "17:00", note: "" },
  { slot: "third", name: "Third", time: "22:00", note: "Midnight snack" },
];

const $ = (s) => document.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- data ---------- */
let data = load();
function blank() { return { reminders: [], alarms: [], history: [], settings: { permDismissed: false } }; }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.reminders) && Array.isArray(d.alarms)) {
      d.history = Array.isArray(d.history) ? d.history : [];
      d.settings = d.settings || {};
      return d;
    }
  } catch (e) { /* fall through to a fresh start */ }
  return blank();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { toast("Could not save. Your phone may be full."); }
  scheduleSync();
}
function logHistory(text, kind, what) {
  data.history.unshift({ at: Date.now(), text, kind, what });
  if (data.history.length > 300) data.history.length = 300;
}
// Make sure the 3 daily chocolate reminders exist (they can be turned off, not deleted).
function ensureChoc() {
  const now = Date.now();
  let added = false;
  CHOC_SLOTS.forEach((s) => {
    if (data.reminders.some((r) => r.choc === s.slot)) return;
    const due = nextAt(s.time, now);
    data.reminders.push({ id: "choc-" + s.slot, text: CHOC_TEXT, due, base: due, repeat: "daily", choc: s.slot, time: s.time, off: false, created: now, firedFor: null, snoozed: false });
    added = true;
  });
  if (added) save();
}
const slotOf = (r) => CHOC_SLOTS.find((s) => s.slot === r.choc) || CHOC_SLOTS[0];
const chocRem = (slot) => data.reminders.find((r) => r.choc === slot);
const remTitle = (r) => (r.choc ? "🍫 " + CHOC_TEXT : "⏰ " + r.text);
const remBody = (r) => (r.choc ? slotOf(r).name + " chocolate reminder · " + hm(r.due) + " · " + CHOC_TAG : "Reminder · " + hm(r.due));

/* ---------- time helpers ---------- */
function atTime(base, hh, mm) { const d = new Date(base); d.setHours(hh, mm, 0, 0); return d; }
function addDays(ms, n) { const d = new Date(ms); d.setDate(d.getDate() + n); return d.getTime(); }
function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function hm(ms) { return new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); }
function formatWhen(ms) {
  const d = new Date(ms), now = new Date();
  const diffDays = Math.round((atTime(d, 0, 0) - atTime(now, 0, 0)) / 864e5);
  if (diffDays === 0) return "Today at " + hm(ms);
  if (diffDays === 1) return "Tomorrow at " + hm(ms);
  if (diffDays === -1) return "Yesterday at " + hm(ms);
  if (diffDays > 1 && diffDays < 7) return DAY_NAMES[d.getDay()] + " at " + hm(ms);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + " at " + hm(ms);
}
// "Today at 9:00" -> "today at 9:00" (day names keep their capital letter)
function whenLower(ms) { return formatWhen(ms).replace(/^(Today|Tomorrow|Yesterday)/, (w) => w.toLowerCase()); }
function ago(ms) {
  const m = Math.max(1, Math.round((Date.now() - ms) / 60e3));
  if (m < 60) return m + (m === 1 ? " minute ago" : " minutes ago");
  const h = Math.round(m / 60);
  if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
  const d = Math.round(h / 24);
  return d + (d === 1 ? " day ago" : " days ago");
}
function inWords(ms) {
  const m = Math.round((ms - Date.now()) / 60e3);
  if (m < 1) return "in less than a minute";
  if (m < 60) return "in " + m + (m === 1 ? " minute" : " minutes");
  const h = Math.floor(m / 60), r = m % 60;
  if (h < 24) return "in " + h + (h === 1 ? " hour" : " hours") + (r ? " " + r + " min" : "");
  return formatWhen(ms);
}
// Next time a repeating reminder is due, strictly after `after`.
function nextRepeat(t, repeat, after) {
  if (repeat === "none") return null;
  let n = t, guard = 0;
  do {
    n = addDays(n, repeat === "weekly" ? 7 : 1);
    if (repeat === "weekdays") while ([0, 6].includes(new Date(n).getDay())) n = addDays(n, 1);
  } while (n <= after && guard++ < 1000);
  return n;
}
// Next time an alarm should ring, strictly after `from`.
function alarmNext(al, from) {
  const [hh, mm] = al.time.split(":").map(Number);
  for (let i = 0; i < 8; i++) {
    const d = atTime(addDays(from, i), hh, mm);
    if (d.getTime() > from && (al.days.length === 0 || al.days.includes(d.getDay()))) return d.getTime();
  }
  return null;
}
// Next time "HH:MM" comes round, strictly after `from` (today if still to come, else tomorrow).
function nextAt(time, from) {
  const [hh, mm] = time.split(":").map(Number);
  let t = atTime(from, hh, mm).getTime();
  if (t <= from) t = atTime(addDays(from, 1), hh, mm).getTime();
  return t;
}
function daysText(days) {
  const s = [...days].sort().join(",");
  if (days.length === 0) return "Just once";
  if (days.length === 7) return "Every day";
  if (s === "1,2,3,4,5") return "Weekdays";
  if (s === "0,6") return "Weekends";
  return DAY_ORDER.filter((d) => days.includes(d)).map((d) => DAY_SHORT[d]).join(", ");
}

/* ---------- sound + buzz (Web Audio, no sound files needed) ---------- */
// Phones only allow buzzing after the person has tapped the page once.
function buzz(pattern) {
  if (!navigator.vibrate) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { navigator.vibrate(pattern); } catch (e) { /* not allowed */ }
}
const Sound = {
  ctx: null, loop: null, kind: null,
  unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  },
  tone(freq, start, dur, type, vol, freqEnd) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, start);
    if (freqEnd) o.frequency.linearRampToValueAtTime(freqEnd, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(c.destination); o.start(start); o.stop(start + dur + 0.05);
  },
  pattern(kind) {
    const t = this.ctx.currentTime + 0.02;
    if (kind === "chime") { this.tone(660, t, 0.6, "sine", 0.5); this.tone(880, t + 0.35, 0.9, "sine", 0.5); return 1600; }
    if (kind === "siren") { this.tone(520, t, 0.55, "sawtooth", 0.22, 1040); this.tone(1040, t + 0.55, 0.55, "sawtooth", 0.22, 520); return 1150; }
    if (kind === "gentle") { [523, 659, 784].forEach((f, i) => this.tone(f, t + i * 0.28, 0.7, "triangle", 0.4)); return 2200; }
    [0, 0.18, 0.36].forEach((d) => this.tone(880, t + d, 0.12, "square", 0.22)); return 1100;
  },
  start(kind, once) {
    this.stop(); this.unlock();
    if (!this.ctx) return;
    this.kind = kind || "beep";
    const play = () => {
      if (this.ctx.state === "running") this.pattern(this.kind);
      if (!once) buzz([400, 150, 400]);
    };
    play();
    if (!once) this.loop = setInterval(play, { chime: 1600, siren: 1150, gentle: 2200 }[this.kind] || 1100);
  },
  stop() { clearInterval(this.loop); this.loop = null; buzz(0); },
  running() { return !!(this.ctx && this.ctx.state === "running"); },
};
// Browsers only allow sound after a tap, so unlock audio on the first tap / key.
["pointerdown", "keydown", "touchstart"].forEach((ev) => addEventListener(ev, () => Sound.unlock(), { passive: true }));

/* ---------- notifications ---------- */
const hasNotif = "Notification" in window;
const hasTriggers = hasNotif && "showTrigger" in Notification.prototype && "TimestampTrigger" in window;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isInstalled = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const permission = () => (hasNotif ? Notification.permission : "unsupported");

function swReg() {
  if (!("serviceWorker" in navigator)) return Promise.resolve(null);
  return Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 3000))]);
}
function notifOptions(body, tag, extra) {
  return Object.assign({
    body, tag, icon: "icon-192.png", badge: "icon-192.png",
    requireInteraction: true, renotify: true, vibrate: [400, 150, 400, 150, 400],
    actions: [{ action: "snooze", title: "Snooze " + SNOOZE_MIN + " min" }, { action: "done", title: "Done" }],
  }, extra || {});
}
async function notify(title, body, tag, payload, extra) {
  if (permission() !== "granted") return false;
  const opts = notifOptions(body, tag, Object.assign({ data: payload }, extra));
  try {
    const reg = await swReg();
    if (reg && reg.showNotification) { await reg.showNotification(title, opts); return true; }
    delete opts.actions; new Notification(title, opts); return true;  // fallback: page-only notification
  } catch (e) { console.warn("notify failed", e); return false; }
}
async function closeNotif(tag) {
  try { const reg = await swReg(); if (!reg) return; (await reg.getNotifications({ tag })).forEach((n) => n.close()); } catch (e) { /* ignore */ }
}
async function askPermission() {
  if (!hasNotif) { renderPerm(); return "unsupported"; }
  let r;
  try { r = await Notification.requestPermission(); } catch (e) { r = Notification.permission; }
  if (r === "granted") {
    toast("Alerts are on ✓");
    registerPeriodic();
    scheduleSync();
  } else if (r === "denied") toast("OK. The app will still ring when it is open.");
  renderPerm();
  return r;
}
async function registerPeriodic() {
  try {
    const reg = await swReg();
    if (reg && "periodicSync" in reg) await reg.periodicSync.register("remind-me-check", { minInterval: 15 * 60e3 });
  } catch (e) { /* not allowed (needs installed app + Chrome). That's fine. */ }
}

// Upcoming items for the service worker + Notification Triggers.
function upcoming() {
  const now = Date.now(), out = [];
  data.reminders.forEach((r) => { if (!r.off && r.due > now) out.push({ tag: "rem-" + r.id, at: r.due, title: remTitle(r), body: remBody(r), data: { kind: "reminder", id: r.id } }); });
  data.alarms.forEach((a) => { if (a.on && a.next > now) out.push({ tag: "al-" + a.id, at: a.next, title: "⏰ " + (a.label || "Alarm") + " · " + hm(a.next), body: "Alarm · tap to stop", data: { kind: "alarm", id: a.id } }); });
  return out.sort((a, b) => a.at - b.at);
}
let syncTimer = null;
function scheduleSync() { clearTimeout(syncTimer); syncTimer = setTimeout(syncSchedule, 300); }
async function syncSchedule() {
  const list = upcoming();
  try {
    if ("caches" in window) {
      const c = await caches.open("remind-me-data");
      await c.put("schedule.json", new Response(JSON.stringify({ saved: Date.now(), list }), { headers: { "Content-Type": "application/json" } }));
    }
  } catch (e) { /* storage may be blocked in private mode */ }
  if (!hasTriggers || permission() !== "granted") return;
  try {
    const reg = await swReg(); if (!reg) return;
    const pending = await reg.getNotifications({ includeTriggered: false });
    pending.forEach((n) => n.close());
    const limit = Date.now() + 7 * 864e5;
    for (const it of list.filter((x) => x.at < limit).slice(0, 40)) {
      await reg.showNotification(it.title, notifOptions(it.body, it.tag, { data: it.data, showTrigger: new TimestampTrigger(it.at) }));
    }
  } catch (e) { console.warn("trigger sync failed", e); }
}

/* ---------- ringing ---------- */
let ringing = null;        // { kind, id, title, when, sound }
const ringQueue = [];
function queueRing(item) {
  if ((ringing && ringing.kind === item.kind && ringing.id === item.id) || ringQueue.some((q) => q.kind === item.kind && q.id === item.id)) return;
  ringQueue.push(item);
  if (!ringing) nextRing();
}
function nextRing() {
  ringing = ringQueue.shift() || null;
  const box = $("#ring");
  if (!ringing) {
    Sound.stop(); box.hidden = true; document.title = "Remind me";
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    return;
  }
  if (box.hidden) lastFocus = document.activeElement;
  $("#ringKind").textContent = ringing.choc ? "Chocolate time" : ringing.kind === "alarm" ? "Alarm" : ringing.kind === "test" ? "Test" : "Reminder";
  $("#ringBell").hidden = !!ringing.choc; $("#ringArt").hidden = !ringing.choc;
  $("#ringTitle").textContent = ringing.title;
  $("#ringWhen").textContent = ringing.when;
  $("#ringSnooze").hidden = ringing.kind === "test";
  $("#ringDone").textContent = ringing.kind === "test" ? "✅ It works! Close" : "✅ Done";
  $("#ringMore").textContent = ringQueue.length ? ringQueue.length + " more waiting" : "";
  box.hidden = false; document.title = (ringing.choc ? "🍫 " : "⏰ ") + ringing.title;
  Sound.start(ringing.sound);
  $("#ringSound").hidden = Sound.running();
  $("#ringDone").focus();
}
let lastFocus = null;
function dropFromQueue(kind, id) {
  const i = ringQueue.findIndex((q) => q.kind === kind && q.id === id);
  if (i >= 0) ringQueue.splice(i, 1);
  if (ringing && ringing.kind === kind && ringing.id === id) nextRing();
  else $("#ringMore").textContent = ringQueue.length ? ringQueue.length + " more waiting" : "";
}

function fireReminder(r) {
  r.firedFor = r.due; save();
  if (r.choc) queueRing({ kind: "reminder", id: r.id, title: r.text, when: slotOf(r).name + " time · " + hm(r.due) + " · " + CHOC_TAG, sound: "gentle", choc: r.choc });
  else queueRing({ kind: "reminder", id: r.id, title: r.text, when: "Due " + whenLower(r.due), sound: "beep" });
  notify(remTitle(r), remBody(r), "rem-" + r.id, { kind: "reminder", id: r.id });
}
function fireAlarm(a) {
  a.firedFor = a.next; save();
  queueRing({ kind: "alarm", id: a.id, title: a.label || "Alarm", when: hm(a.next), sound: a.sound });
  notify("⏰ " + (a.label || "Alarm") + " · " + hm(a.next), "Alarm · tap to stop", "al-" + a.id, { kind: "alarm", id: a.id });
}

// The heart of the app: what is due right now?
function checkDue() {
  const now = Date.now();
  let changed = false;
  data.reminders.forEach((r) => {
    if (r.off || r.due > now) return;
    if (r.choc && now - r.due > CHOC_LATE) { skipChoc(r, now); changed = true; }      // gently move on, no "overdue"
    else if (r.firedFor === r.due) return;
    else if (now - r.due > RING_LATE_REMINDER) { r.firedFor = r.due; changed = true; }  // just show as overdue
    else fireReminder(r);
  });
  data.alarms.forEach((a) => {
    if (!a.on || !a.next || a.next > now || a.firedFor === a.next) return;
    if (now - a.next > RING_LATE_ALARM) {
      logHistory((a.label || "Alarm") + " · " + hm(a.next), "alarm", "missed");
      rescheduleAlarm(a, now); changed = true;
    } else fireAlarm(a);
  });
  if (changed) { save(); render(); }
}
function skipChoc(r, now) {
  logHistory(slotOf(r).name + " chocolate time · " + hm(r.base || r.due), "reminder", "missed");
  r.base = r.time ? nextAt(r.time, now) : nextRepeat(r.base || r.due, "daily", now);
  r.due = r.base; r.firedFor = null; r.snoozed = false;
  closeNotif("rem-" + r.id); dropFromQueue("reminder", r.id);
}
function rescheduleAlarm(a, from) {
  a.snoozed = false;
  if (a.days.length === 0) { a.on = false; a.next = null; }
  else a.next = alarmNext(a, from);
}

/* ---------- actions ---------- */
function reminderDone(id, early) {
  const r = data.reminders.find((x) => x.id === id); if (!r) return;
  logHistory(r.text, "reminder", early ? "done early" : "done");
  if (r.repeat !== "none") {
    r.base = r.choc && r.time ? nextAt(r.time, Date.now()) : nextRepeat(r.base || r.due, r.repeat, Date.now());
    r.due = r.base; r.snoozed = false; r.firedFor = null;
    toast((r.choc ? "Got it ✓ Enjoy! Next: " : "Done ✓ Next: ") + formatWhen(r.due));
  } else {
    data.reminders = data.reminders.filter((x) => x.id !== id);
    toast("Done ✓ Well done!");
  }
  closeNotif("rem-" + id); dropFromQueue("reminder", id); save(); render();
}
function reminderSnooze(id) {
  const r = data.reminders.find((x) => x.id === id); if (!r) return;
  r.due = Date.now() + SNOOZE_MIN * 60e3; r.snoozed = true; r.firedFor = null;
  logHistory(r.text, "reminder", "snoozed");
  toast("Snoozed. I'll ring again at " + hm(r.due));
  closeNotif("rem-" + id); dropFromQueue("reminder", id); save(); render();
}
function alarmDone(id) {
  const a = data.alarms.find((x) => x.id === id); if (!a) return;
  logHistory((a.label || "Alarm") + " · " + a.time, "alarm", "done");
  rescheduleAlarm(a, Date.now());
  toast(a.on ? "Alarm stopped. Next: " + formatWhen(a.next) : "Alarm stopped and turned off.");
  closeNotif("al-" + id); dropFromQueue("alarm", id); save(); render();
}
function alarmSnooze(id) {
  const a = data.alarms.find((x) => x.id === id); if (!a) return;
  a.next = Date.now() + SNOOZE_MIN * 60e3; a.snoozed = true; a.firedFor = null; a.on = true;
  logHistory((a.label || "Alarm") + " · " + a.time, "alarm", "snoozed");
  toast("Snoozed. Rings again at " + hm(a.next));
  closeNotif("al-" + id); dropFromQueue("alarm", id); save(); render();
}
function handleAction(kind, id, action) {
  if (kind === "test") { dropFromQueue("test", id); return; }
  if (action === "done") kind === "alarm" ? alarmDone(id) : reminderDone(id);
  else if (action === "snooze") kind === "alarm" ? alarmSnooze(id) : reminderSnooze(id);
  else { go(kind === "alarm" ? "alarms" : "reminders"); checkDue(); }
}

$("#ringDone").addEventListener("click", () => { if (ringing) { Sound.stop(); handleAction(ringing.kind, ringing.id, "done"); } });
$("#ringSnooze").addEventListener("click", () => { if (ringing) { Sound.stop(); handleAction(ringing.kind, ringing.id, "snooze"); } });
$("#ringSound").addEventListener("click", () => { Sound.unlock(); setTimeout(() => { if (ringing) { Sound.start(ringing.sound); $("#ringSound").hidden = Sound.running(); } }, 60); });
$("#ring").addEventListener("keydown", (e) => {  // keep keyboard focus inside the ringing screen
  if (e.key !== "Tab") return;
  const f = [...$("#ring").querySelectorAll("button:not([hidden])")];
  const i = f.indexOf(document.activeElement);
  e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
});

/* ---------- views ---------- */
const VIEWS = { reminders: "#viewReminders", addRem: "#viewAddRem", alarms: "#viewAlarms", addAlarm: "#viewAddAlarm", history: "#viewHistory", help: "#viewHelp" };
const TAB_FOR = { reminders: "reminders", addRem: "reminders", alarms: "alarms", addAlarm: "alarms", history: "history", help: "help" };
let view = "reminders";
function go(v) {
  view = v;
  Object.entries(VIEWS).forEach(([k, sel]) => { $(sel).hidden = k !== v; });
  document.querySelectorAll(".tab").forEach((t) => { if (t.dataset.go === TAB_FOR[v]) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current"); });
  render();
  scrollTo(0, 0);
  const h = $(VIEWS[v] + " h2"); if (h) h.focus({ preventScroll: true });
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-go]"); if (!b) return;
  go(b.dataset.go);
});

function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
function btn(cls, text, onClick, label) { const b = el("button", "btn " + cls, text); b.type = "button"; if (label) b.setAttribute("aria-label", label); b.addEventListener("click", onClick); return b; }

function render() {
  renderClock(); renderPerm();
  const now = Date.now();
  const own = data.reminders.filter((r) => !r.choc);   // the student's own extra reminders
  const over = own.filter((r) => r.due <= now).sort((a, b) => a.due - b.due);
  const up = own.filter((r) => r.due > now).sort((a, b) => a.due - b.due);
  const badge = $("#overdueBadge"); badge.hidden = !over.length; badge.textContent = over.length;
  $("#tabReminders").setAttribute("aria-label", "Reminders" + (over.length ? ", " + over.length + " overdue" : ""));
  if (view === "reminders") { renderChoc(); renderReminders(over, up); }
  if (view === "alarms") renderAlarms();
  if (view === "history") renderHistory();
  if (view === "help") renderHelp();
}
function renderReminders(over, up) {
  $("#overdueWrap").hidden = !over.length; $("#upWrap").hidden = !up.length;
  $("#remEmpty").hidden = !!(over.length || up.length);
  const make = (r, isOver) => {
    const li = el("li", "item" + (isOver ? " overdue" : ""));
    li.appendChild(el("p", "item-text", r.text));
    li.appendChild(el("p", "item-when", isOver ? "Was due " + whenLower(r.due) + " · " + ago(r.due) : formatWhen(r.due) + " · " + inWords(r.due)));
    const tags = el("div", "tags");
    if (isOver) tags.appendChild(el("span", "tag red", "Overdue"));
    if (r.repeat !== "none") tags.appendChild(el("span", "tag", "🔁 " + REPEAT_LABEL[r.repeat]));
    if (r.snoozed) tags.appendChild(el("span", "tag blue", "😴 Snoozed"));
    if (tags.children.length) li.appendChild(tags);
    const row = el("div", "row");
    if (isOver) {
      row.appendChild(btn("snooze small", "😴 Snooze 5 min", () => reminderSnooze(r.id), "Snooze " + r.text + " for 5 minutes"));
      row.appendChild(btn("done small", "✅ Done", () => reminderDone(r.id), "Mark " + r.text + " as done"));
    } else {
      row.appendChild(btn("small", r.repeat !== "none" ? "✅ Done this time" : "✅ Done", () => reminderDone(r.id, true), "Mark " + r.text + " as done"));
      row.appendChild(btn("danger small", "🗑 Delete", () => {
        if (!confirm("Delete \"" + r.text + "\"?")) return;
        data.reminders = data.reminders.filter((x) => x.id !== r.id);
        closeNotif("rem-" + r.id); save(); render(); toast("Deleted");
      }, "Delete " + r.text));
    }
    li.appendChild(row);
    return li;
  };
  $("#overdueList").replaceChildren(...over.map((r) => make(r, true)));
  $("#upList").replaceChildren(...up.map((r) => make(r, false)));
}
/* ---------- the student's chocolate times ---------- */
// Rows are built once (so typing a time is never interrupted); render only updates them.
function buildChocRows() {
  $("#chocList").replaceChildren(...CHOC_SLOTS.map((s) => {
    const li = el("li", "slot"); li.dataset.slot = s.slot;
    const top = el("div", "slot-top");
    const name = el("div", "slot-name");
    name.appendChild(el("span", "", s.name));
    if (s.note) name.appendChild(el("span", "slot-note", s.note));
    const inp = el("input", "input slot-time"); inp.type = "time"; inp.id = "time-" + s.slot;
    inp.setAttribute("aria-label", s.name + " chocolate time" + (s.note ? " (" + s.note + ")" : ""));
    inp.addEventListener("change", () => setChocTime(s, inp));
    const sw = el("button", "toggle"); sw.type = "button"; sw.id = "sw-" + s.slot;
    sw.setAttribute("role", "switch"); sw.setAttribute("aria-label", s.name + " chocolate reminder on or off");
    sw.appendChild(el("span", "switch"));
    sw.addEventListener("click", () => toggleChoc(s));
    top.append(name, inp, sw);
    li.appendChild(top);
    const st = el("p", "slot-status"); st.id = "st-" + s.slot; li.appendChild(st);
    if (s.slot === "third") li.appendChild(el("p", "hint slot-q", "You called this your midnight snack. Midnight is 00:00. Change the time if you meant that."));
    const done = btn("done small slot-done", "✅ Done", () => { const r = chocRem(s.slot); if (r) reminderDone(r.id); }, "Done: " + s.name + " chocolate reminder");
    done.id = "done-" + s.slot; li.appendChild(done);
    return li;
  }));
}
function setChocTime(s, inp) {
  const r = chocRem(s.slot); if (!r) return;
  const v = inp.value;
  if (!/^\d\d:\d\d$/.test(v)) { inp.value = r.time; toast("Please pick a time."); return; }
  if (v === r.time && !r.snoozed) return;
  r.time = v; r.base = r.due = nextAt(v, Date.now()); r.firedFor = null; r.snoozed = false; r.off = false;
  closeNotif("rem-" + r.id); dropFromQueue("reminder", r.id);
  save(); render();
  toast(s.name + " time is now " + v + " ✓");
}
function toggleChoc(s) {
  const r = chocRem(s.slot); if (!r) return;
  r.off = !r.off; r.firedFor = null; r.snoozed = false;
  if (!r.off) r.base = r.due = nextAt(r.time, Date.now());
  else { closeNotif("rem-" + r.id); dropFromQueue("reminder", r.id); }
  save(); render();
  toast(r.off ? s.name + " reminder off" : s.name + " reminder on. " + formatWhen(r.due));
}
function renderChoc() {
  if (!$("#time-first")) return;   // rows not built yet (very first start-up)
  const now = Date.now();
  CHOC_SLOTS.forEach((s) => {
    const r = chocRem(s.slot); if (!r) return;
    const inp = $("#time-" + s.slot);
    if (document.activeElement !== inp) inp.value = r.time;
    $("#sw-" + s.slot).setAttribute("aria-checked", String(!r.off));
    $("#chocList [data-slot=" + s.slot + "]").classList.toggle("off", !!r.off);
    const dueNow = !r.off && r.due <= now;
    $("#st-" + s.slot).textContent = r.off ? "Off" : dueNow ? "🍫 Chocolate time now!" : (r.snoozed ? "😴 Snoozed · rings " : "Next: ") + whenLower(r.due);
    $("#done-" + s.slot).hidden = !dueNow;
  });
  const on = data.reminders.filter((r) => r.choc && !r.off).sort((a, b) => a.due - b.due);
  const next = $("#chocNext");
  if (!on.length) next.textContent = "All chocolate reminders are off. Turn one on below.";
  else if (on[0].due <= now) next.textContent = "🍫 It is chocolate time!";
  else next.textContent = "Next reminder: " + whenLower(on[0].due) + " (" + inWords(on[0].due) + ")";
}

function renderAlarms() {
  const list = [...data.alarms].sort((a, b) => a.time.localeCompare(b.time));
  $("#alarmEmpty").hidden = !!list.length;
  $("#alarmList").replaceChildren(...list.map((a) => {
    const li = el("li", "item alarm" + (a.on ? "" : " off"));
    const main = el("button", "alarm-main"); main.type = "button";
    main.setAttribute("aria-label", "Edit alarm " + a.time + (a.label ? ", " + a.label : ""));
    main.appendChild(el("p", "alarm-time", a.time));
    main.appendChild(el("p", "item-text", (a.label || "Alarm") + " · " + daysText(a.days)));
    main.appendChild(el("p", "item-when", a.on && a.next ? (a.snoozed ? "😴 Snoozed · rings " : "Rings ") + whenLower(a.next) : "Off"));
    main.addEventListener("click", () => openAlarmForm(a.id));
    const sw = el("button", "toggle"); sw.type = "button";
    sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(!!a.on));
    sw.setAttribute("aria-label", "Alarm " + a.time + (a.label ? " " + a.label : "") + " on or off");
    sw.appendChild(el("span", "switch"));
    sw.addEventListener("click", () => {
      a.on = !a.on; a.snoozed = false; a.firedFor = null;
      a.next = a.on ? alarmNext(a, Date.now()) : null;
      save(); render();
      toast(a.on ? "On. Rings " + whenLower(a.next) : "Alarm off");
      const again = [...document.querySelectorAll("#alarmList .toggle")].find((t) => t.getAttribute("aria-label") === sw.getAttribute("aria-label"));
      if (again) again.focus();
    });
    li.append(main, sw);
    return li;
  }));
}
function renderHistory() {
  const h = data.history;
  $("#histEmpty").hidden = !!h.length;
  const icon = { done: "✅", "done early": "✅", snoozed: "😴", missed: "⚠️" };
  $("#histList").replaceChildren(...h.slice(0, 100).map((x) => {
    const li = el("li", "item");
    li.appendChild(el("p", "item-text", (icon[x.what] || "•") + " " + x.text));
    li.appendChild(el("p", "item-when", (x.kind === "alarm" ? "Alarm" : "Reminder") + " · " + x.what + " · " + formatWhen(x.at)));
    return li;
  }));
}
function renderPerm() {
  const p = permission();
  const pill = $("#alertPill"), txt = $("#alertPillText");
  pill.classList.toggle("on", p === "granted");
  txt.textContent = p === "granted" ? "Alerts on" : p === "denied" ? "In-app only" : p === "unsupported" ? "In-app only" : "Alerts off";
  // Friendly explainer card on the Reminders screen. Never asks by itself.
  $("#permCard").hidden = !(p === "default" && !data.settings.permDismissed);
}
function renderHelp() {
  const p = permission();
  const state = { granted: "ON ✓", denied: "blocked", default: "not on yet", unsupported: "not available here" }[p];
  $("#permState").textContent = state;
  let help;
  if (p === "granted") help = "Pop-ups are on. Use the test button to check they arrive.";
  else if (p === "denied") help = "Pop-ups are blocked for this app. That's OK — it still rings when it is open. To change it: open your browser settings › Site settings › Notifications › allow this site.";
  else if (p === "unsupported") help = isIOS && !isInstalled() ? "On iPhone: tap Share › Add to Home Screen, then open the app from your home screen. Then you can turn on alerts." : "This browser cannot show pop-ups. The app still rings when it is open.";
  else help = "Turn on alerts to get a pop-up when it is time. Your phone will ask you. You can say no.";
  $("#permHelp").textContent = help;
  $("#permBtn").hidden = p !== "default";
  $("#wakeCard").hidden = !("wakeLock" in navigator);
  $("#techList").textContent = [
    "Notification API: " + (hasNotif ? "yes (" + p + ")" : "no"),
    "Service worker: " + ("serviceWorker" in navigator ? "yes" : "no"),
    "Notification Triggers (show when closed): " + (hasTriggers ? "yes" : "no"),
    "Periodic Background Sync: " + ("serviceWorker" in navigator && "PeriodicSyncManager" in window ? "yes (needs installed app)" : "no"),
    "Vibration: " + ("vibrate" in navigator ? "yes" : "no"),
    "Keep screen on: " + ("wakeLock" in navigator ? "yes" : "no"),
    "Installed to home screen: " + (isInstalled() ? "yes" : "no"),
    "Web Push from a server: not used (no server, no keys).",
  ].join(" · ");
}
let lastMinute = -1;
function renderClock() {
  const d = new Date();
  $("#clock").textContent = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + " · " + hm(d);
}

/* ---------- add reminder ---------- */
let when = null, repeat = "none";
function pickWhen(kind) {
  when = kind;
  document.querySelectorAll("#whenBtns .choice").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.when === kind)));
  $("#customWhen").hidden = kind !== "custom";
  if (kind === "custom" && !$("#remDate").value) {
    const t = new Date(Date.now() + 60 * 60e3); t.setMinutes(Math.ceil(t.getMinutes() / 5) * 5, 0, 0);
    $("#remDate").value = ymd(t); $("#remTime").value = hm(t);
  }
  $("#whenErr").textContent = "";
  updatePreview();
}
function ymd(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function whenToMs() {
  const now = Date.now();
  if (when === "10m") return now + 10 * 60e3;
  if (when === "1h") return now + 60 * 60e3;
  if (when === "tom") { const d = new Date(); const early = d.getHours() < 4; return atTime(early ? now : addDays(now, 1), 9, 0).getTime(); }
  if (when === "custom") {
    const dv = $("#remDate").value, tv = $("#remTime").value;
    if (!dv || !tv) return null;
    const [y, m, d] = dv.split("-").map(Number), [hh, mm] = tv.split(":").map(Number);
    return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
  }
  return null;
}
function updatePreview() {
  const t = whenToMs();
  $("#whenPreview").textContent = t ? (t <= Date.now() ? "" : "🔔 " + formatWhen(t)) : "";
}
function openRemForm() {
  $("#remForm").reset(); when = null; repeat = "none";
  document.querySelectorAll("#whenBtns .choice").forEach((b) => b.setAttribute("aria-pressed", "false"));
  document.querySelectorAll("#repeatBtns .choice").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.repeat === "none")));
  $("#customWhen").hidden = true; $("#whenPreview").textContent = "";
  $("#remTextErr").textContent = ""; $("#whenErr").textContent = ""; $("#remText").classList.remove("bad");
  go("addRem");
  $("#remText").focus();
}
$("#addRem").addEventListener("click", openRemForm);
$("#whenBtns").addEventListener("click", (e) => { const b = e.target.closest("[data-when]"); if (b) pickWhen(b.dataset.when); });
$("#repeatBtns").addEventListener("click", (e) => {
  const b = e.target.closest("[data-repeat]"); if (!b) return;
  repeat = b.dataset.repeat;
  document.querySelectorAll("#repeatBtns .choice").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
});
["#remDate", "#remTime"].forEach((s) => $(s).addEventListener("input", () => { $("#whenErr").textContent = ""; updatePreview(); }));
$("#remText").addEventListener("input", () => { $("#remTextErr").textContent = ""; $("#remText").classList.remove("bad"); });
$("#remForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("#remText").value.trim();
  if (!text) { $("#remTextErr").textContent = "Please type what to remind you about."; $("#remText").classList.add("bad"); $("#remText").focus(); return; }
  if (!when) { $("#whenErr").textContent = "Please pick when."; $("#whenBtns .choice").focus(); return; }
  let due = whenToMs();
  if (!due) { $("#whenErr").textContent = "Please pick a day and a time."; $("#remDate").focus(); return; }
  let moved = false;
  if (due <= Date.now()) {
    if (repeat === "none") { $("#whenErr").textContent = "That time has already gone. Please pick a later time."; $("#remTime").focus(); return; }
    due = nextRepeat(due, repeat, Date.now()); moved = true;   // repeating: start at the next one
  }
  data.reminders.push({ id: uid(), text, due, base: due, repeat, created: Date.now(), firedFor: null, snoozed: false });
  save();
  go("reminders");
  toast((moved ? "That time has gone, so the first one is " : "Saved ✓ ") + formatWhen(due));
  maybeNudgePermission();
});
function maybeNudgePermission() {
  // After the first save, gently show the explainer card again (still no automatic prompt).
  if (permission() === "default" && data.settings.permDismissed && !data.settings.renudged) { data.settings.permDismissed = false; data.settings.renudged = true; save(); renderPerm(); }
}

/* ---------- add / edit alarm ---------- */
let editAlarm = null, formDays = new Set(), formSound = "beep";
function buildDayButtons() {
  $("#dayBtns").replaceChildren(...DAY_ORDER.map((d) => {
    const b = el("button", "day", DAY_SHORT[d].slice(0, 2)); b.type = "button";
    b.dataset.day = d; b.setAttribute("aria-label", DAY_NAMES[d]); b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => { formDays.has(d) ? formDays.delete(d) : formDays.add(d); paintDays(); });
    return b;
  }));
  $("#soundBtns").replaceChildren(...SOUNDS.map((s) => {
    const row = el("div", "sound-row");
    const pick = el("button", "choice", s.name); pick.type = "button"; pick.dataset.sound = s.id;
    pick.addEventListener("click", () => { formSound = s.id; paintSounds(); Sound.start(s.id, true); });
    const play = el("button", "btn play", "▶"); play.type = "button"; play.setAttribute("aria-label", "Play " + s.name);
    play.addEventListener("click", () => Sound.start(s.id, true));
    row.append(pick, play); return row;
  }));
}
function paintDays() {
  document.querySelectorAll("#dayBtns .day").forEach((b) => b.setAttribute("aria-pressed", String(formDays.has(Number(b.dataset.day)))));
  $("#daysHint").textContent = "Rings: " + daysText([...formDays]) + (formDays.size === 0 ? " (then turns off)" : "");
}
function paintSounds() { document.querySelectorAll("#soundBtns .choice").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sound === formSound))); }
$("#dayQuick").addEventListener("click", (e) => {
  const b = e.target.closest("[data-quick]"); if (!b) return;
  formDays = new Set(b.dataset.quick === "every" ? [0, 1, 2, 3, 4, 5, 6] : b.dataset.quick === "week" ? [1, 2, 3, 4, 5] : []);
  paintDays();
});
function openAlarmForm(id) {
  editAlarm = id ? data.alarms.find((a) => a.id === id) : null;
  $("#hAddAl").textContent = editAlarm ? "Change alarm" : "New alarm";
  $("#alTime").value = editAlarm ? editAlarm.time : "07:30";
  $("#alLabel").value = editAlarm ? editAlarm.label : "";
  formDays = new Set(editAlarm ? editAlarm.days : [1, 2, 3, 4, 5]);
  formSound = editAlarm ? editAlarm.sound : "beep";
  $("#alDelete").hidden = !editAlarm; $("#alTimeErr").textContent = "";
  paintDays(); paintSounds();
  go("addAlarm");
}
$("#addAlarm").addEventListener("click", () => openAlarmForm(null));
$("#alarmForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const time = $("#alTime").value;
  if (!/^\d\d:\d\d$/.test(time)) { $("#alTimeErr").textContent = "Please pick a time."; $("#alTime").focus(); return; }
  const a = editAlarm || { id: uid(), created: Date.now() };
  Object.assign(a, { time, label: $("#alLabel").value.trim(), days: [...formDays].sort(), sound: formSound, on: true, snoozed: false, firedFor: null });
  a.next = alarmNext(a, Date.now());
  if (!editAlarm) data.alarms.push(a);
  save(); go("alarms");
  toast("Alarm set ✓ Rings " + whenLower(a.next) + " (" + inWords(a.next) + ")");
  maybeNudgePermission();
});
$("#alDelete").addEventListener("click", () => {
  if (!editAlarm || !confirm("Delete this alarm?")) return;
  data.alarms = data.alarms.filter((a) => a.id !== editAlarm.id);
  closeNotif("al-" + editAlarm.id); save(); go("alarms"); toast("Alarm deleted");
});

/* ---------- permission + test + wake lock ---------- */
$("#permYes").addEventListener("click", askPermission);
$("#permBtn").addEventListener("click", askPermission);
$("#permLater").addEventListener("click", () => { data.settings.permDismissed = true; save(); renderPerm(); toast("OK. You can turn alerts on later in Help."); });
$("#alertPill").addEventListener("click", () => go("help"));

let testTimer = null;
$("#testBtn").addEventListener("click", async () => {
  Sound.unlock();
  clearInterval(testTimer);
  const status = $("#testStatus");
  if (permission() === "default") { status.textContent = "Your phone will ask you first…"; await askPermission(); renderHelp(); }
  const p = permission();
  const viaNotif = p === "granted";
  const at = Date.now() + 5000;
  if (viaNotif && hasTriggers) {  // can show even if you close the app
    try { const reg = await swReg(); await reg.showNotification("🔔 Test from Remind me", notifOptions("It works! Pop-ups will show like this.", "test", { data: { kind: "test", id: "test" }, showTrigger: new TimestampTrigger(at), actions: [] })); } catch (e) { /* falls back below */ }
  }
  let left = 5;
  status.textContent = viaNotif ? "Sending in 5… You can go to your home screen to watch for it." : "Pop-ups are off, so the in-app alarm will ring in 5…";
  testTimer = setInterval(async () => {
    left--;
    if (left > 0) { status.textContent = (viaNotif ? "Sending in " : "Ringing in ") + left + "…"; return; }
    clearInterval(testTimer);
    if (viaNotif) {
      if (!hasTriggers) await notify("🔔 Test from Remind me", "It works! Pop-ups will show like this.", "test", { kind: "test", id: "test" }, { actions: [] });
      status.textContent = "Sent ✓ Did you see it? If not, check your phone's notification settings.";
      if (document.visibilityState === "visible") toast("Test sent ✓");
    } else {
      status.textContent = "Rang in the app ✓";
      queueRing({ kind: "test", id: "test", title: "Test alarm", when: "This is how a reminder looks and sounds.", sound: "beep" });
    }
  }, 1000);
});

let wakeLock = null;
$("#wakeBtn").addEventListener("click", async () => {
  const b = $("#wakeBtn");
  if (wakeLock) { await wakeLock.release().catch(() => {}); wakeLock = null; b.setAttribute("aria-checked", "false"); toast("Screen can sleep again"); return; }
  try { wakeLock = await navigator.wakeLock.request("screen"); b.setAttribute("aria-checked", "true"); toast("Screen stays on while the app is open"); wakeLock.addEventListener("release", () => { if (document.visibilityState === "visible") { wakeLock = null; b.setAttribute("aria-checked", "false"); } }); }
  catch (e) { toast("Could not keep the screen on here."); }
});

/* ---------- backup ---------- */
$("#exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ app: "remind-me", version: 1, exported: new Date().toISOString(), data }, null, 2)], { type: "application/json" });
  const a = el("a"); a.href = URL.createObjectURL(blob); a.download = "remind-me-backup-" + ymd(new Date()) + ".json";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast("Backup saved to your downloads ✓");
});
$("#importFile").addEventListener("change", async (e) => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try {
    const j = JSON.parse(await f.text()); const d = j.data || j;
    if (!Array.isArray(d.reminders) || !Array.isArray(d.alarms)) throw new Error("bad");
    if (!confirm("Load this backup? It replaces what is in the app now.")) return;
    data = { reminders: d.reminders, alarms: d.alarms, history: Array.isArray(d.history) ? d.history : [], settings: d.settings || {} };
    data.alarms.forEach((a) => { if (a.on) a.next = alarmNext(a, Date.now()); });
    ensureChoc(); save(); render(); toast("Backup loaded ✓");
  } catch (err) { toast("That file is not a Remind me backup."); }
});
$("#clearHist").addEventListener("click", () => {
  if (!data.history.length) { toast("History is already empty"); return; }
  if (!confirm("Clear all history?")) return;
  data.history = []; save(); render(); toast("History cleared");
});

/* ---------- toast ---------- */
let toastT = null;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3200); }

/* ---------- service worker + messages from notifications ---------- */
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(() => { if (permission() === "granted") registerPeriodic(); scheduleSync(); }).catch((e) => console.warn("sw failed", e));
  navigator.serviceWorker.addEventListener("message", (e) => {
    const m = e.data || {};
    if (m.type === "notif" && m.id) handleAction(m.kind, m.id, m.action);
  });
}
(function fromUrl() {  // the app was opened by tapping a notification
  const q = new URLSearchParams(location.search);
  if (q.get("id")) { handleAction(q.get("kind"), q.get("id"), q.get("action")); history.replaceState(null, "", location.pathname); }
})();

/* ---------- start ---------- */
buildDayButtons();
document.querySelectorAll("[data-art]").forEach((n) => { if (window.chocSVG) n.innerHTML = window.chocSVG(n.dataset.art, n.dataset.label); });
ensureChoc();
buildChocRows();
data.alarms.forEach((a) => { if (a.on && !a.next) a.next = alarmNext(a, Date.now()); });
go("reminders");
checkDue();
setInterval(() => {
  checkDue();
  const m = new Date().getMinutes();
  if (m !== lastMinute) { lastMinute = m; render(); }
}, 1000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    checkDue(); render();
    if (wakeLock === null && $("#wakeBtn").getAttribute("aria-checked") === "true") $("#wakeBtn").setAttribute("aria-checked", "false");
  }
});
addEventListener("focus", checkDue);
addEventListener("pageshow", checkDue);

// For the test script and curious students.
window.RM = { nextRepeat, alarmNext, daysText, nextAt, CHOC_SLOTS, get data() { return data; }, checkDue };

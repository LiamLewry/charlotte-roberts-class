/* Remind me — AFTER version (built from BETTER-PROMPT.md).
   Any reminder: words + time + repeat days + a sticker. Her 3 chocolate reminders are ready-made.
   Tap Done = well done + tick for today. Later = again in 15 minutes. Themes restyle the whole app.
   Data stays on this phone: localStorage "remind-me-after-v2" (v1 is copied over once).
   A copy of the next times goes into Cache Storage so the service worker can show late pop-ups. */
"use strict";

const KEY = "remind-me-after-v2", OLD_KEY = "remind-me-after-v1";
const LATER_MIN = 15;
const MISS_AFTER = 60 * 60e3;          // after 1 hour a time counts as "missed" (gently)
const THEMES = [                        // id matches html[data-theme] in after.css
  { id: "cream", name: "Choc & Cream", art: "choc" },   // round 2 default: chocolate-brown + cream
  { id: "choc", name: "Dark Chocolate", art: "choc" },
  { id: "candy", name: "Candy", art: "heart" },
  { id: "galaxy", name: "Galaxy", art: "moon" },
  { id: "ocean", name: "Ocean", art: "water" },
  { id: "sunset", name: "Sunset", art: "sun" },
];
const THEME_COLOUR = { cream: "#6b3a1e", choc: "#2c160d", candy: "#ffc9e6", galaxy: "#0b0a24", ocean: "#04202e", sunset: "#2b0f2e" };
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];                               // Mon..Sun (JS getDay numbers)
const DAY_SHORT = { 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 0: "Sun" };
const DAY_NAME = { 1: "Monday", 2: "Tuesday", 3: "Wednesday", 4: "Thursday", 5: "Friday", 6: "Saturday", 0: "Sunday" };
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const CHOC_SAY = "Go to the shop and get chocolate";
const SHOPS = ["Tesco", "Asda", "Other"];   // round 2: pick a shop
const FRIEND_SEED = [{ id: "clare", name: "Clare" }];
const FRIEND_R_SEED = [{ id: "clare1", title: "Get Fruit & Nut", label: "", time: "16:00", art: "choc", shop: "Tesco", choc: "Fruit & Nut", who: "clare", rep: [6], on: true }];
const SEED = [                          // her 3 chocolate reminders (ids kept from the first AFTER version)
  { id: "first", title: CHOC_SAY, label: "Morning", time: "10:00", art: "choc" },
  { id: "second", title: CHOC_SAY, label: "Afternoon", time: "17:00", art: "choc" },
  { id: "third", title: CHOC_SAY, label: "Midnight snack", time: "22:00", art: "choc" },
];
const $ = (s) => document.querySelector(s);
const artInfo = (id) => ART.find((a) => a.id === id) || ART[0];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- data ---------- */
function seeded() { return SEED.map((s) => Object.assign({ rep: ALL_DAYS.slice(), on: true }, s)); }
function fresh() { return { seen: false, permLater: false, theme: "cream", friends: FRIEND_SEED.map((f) => Object.assign({}, f)), reminders: seeded().concat(FRIEND_R_SEED.map((r) => Object.assign({}, r, { rep: r.rep.slice() }))), days: {}, later: {}, fired: {} }; }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.reminders)) return Object.assign(fresh(), d);
    const o = JSON.parse(localStorage.getItem(OLD_KEY));            // first AFTER version: keep her times
    if (o && o.times) {
      const f = fresh();
      f.reminders.forEach((r) => { if (o.times[r.id]) { r.time = o.times[r.id].time; r.on = o.times[r.id].on; } });
      return Object.assign(f, { seen: !!o.seen, permLater: !!o.permLater, days: o.days || {}, later: o.later || {}, fired: o.fired || {} });
    }
  } catch (e) { /* broken data: start fresh */ }
  return fresh();
}
let data = load();
if (!data.r2) {   // round 2 (11 Nov): new cream look + Friends, keep everything she already set up
  data.r2 = true; data.theme = "cream";
  if (!Array.isArray(data.friends)) data.friends = FRIEND_SEED.map((f) => Object.assign({}, f));
  FRIEND_R_SEED.forEach((r) => { if (!data.reminders.some((x) => x.id === r.id)) data.reminders.push(Object.assign({}, r, { rep: r.rep.slice() })); });
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage blocked: fine */ }
}
if (!Array.isArray(data.friends)) data.friends = [];
if (!THEMES.some((t) => t.id === data.theme)) data.theme = "cream";
try { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage blocked: fine */ }   // first visit or v1 copy-over
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { toast("Could not save. Is the phone full?"); }
  scheduleSync();
}
const findR = (id) => data.reminders.find((r) => r.id === id);

/* ---------- time helpers ---------- */
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
function dueOn(r, dayTs) { const [h, m] = r.time.split(":").map(Number); const d = new Date(dayTs); d.setHours(h, m, 0, 0); return d.getTime(); }
const occursOn = (r, dayTs) => (r.date ? dayKey(dayTs) === r.date : r.rep.includes(new Date(dayTs).getDay()));
const dateTs = (ymd) => { const [y, m, d] = ymd.split("-").map(Number); return new Date(y, m - 1, d, 12).getTime(); };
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
function daysText(rep) {
  const s = ALL_DAYS.filter((d) => rep.includes(d));
  if (s.length === 7) return "Every day";
  if (s.length === 5 && !rep.includes(0) && !rep.includes(6)) return "Weekdays";
  if (s.length === 2 && rep.includes(0) && rep.includes(6)) return "Weekends";
  return DAY_ORDER.filter((d) => rep.includes(d)).map((d) => DAY_NAME[d].slice(0, 3)).join(", ");
}
const isDone = (id, now) => ((data.days[dayKey(now)] || {})[id]) === "done";

// What is this reminder doing today? off / rest / done / later / upcoming / now / missed
function status(r, now) {
  if (!r.on) return "off";
  if (!occursOn(r, now)) return "rest";
  if (isDone(r.id, now)) return "done";
  if (data.later[r.id]) return "later";
  const due = dueOn(r, now);
  if (now < due) return "upcoming";
  return now - due < MISS_AFTER ? "now" : "missed";
}
function nextFor(r, now) {
  if (!r.on) return null;
  if (data.later[r.id]) return data.later[r.id];
  if (r.date) { const due = dueOn(r, dateTs(r.date)); return due > now && !isDone(r.id, due) ? due : null; }
  for (let i = 0; i < 8; i++) {
    const d = new Date(now); d.setDate(d.getDate() + i);
    if (!occursOn(r, d.getTime())) continue;
    const due = dueOn(r, d.getTime());
    if (due > now && !(i === 0 && isDone(r.id, now))) return due;
  }
  return null;
}
function nextAny(now) {
  let best = null;
  data.reminders.forEach((r) => { const t = nextFor(r, now); if (t && (!best || t < best.at)) best = { r, at: t }; });
  return best;
}
function dayWord(t, now) {
  if (dayKey(t) === dayKey(now)) return "today";
  const tom = new Date(now); tom.setDate(tom.getDate() + 1);
  return dayKey(t) === dayKey(tom.getTime()) ? "tomorrow" : new Date(t).toLocaleDateString("en-GB", { weekday: "long" });
}
const sortedR = () => data.reminders.slice().sort((a, b) => a.time.localeCompare(b.time));
const friendName = (id) => { const f = data.friends.find((x) => x.id === id); return f ? f.name : ""; };
function whenText(r) {
  if (!r.date) return daysText(r.rep);
  const t = dateTs(r.date), now = Date.now();
  if (dayKey(t) === dayKey(now)) return "Today only";
  const tom = new Date(now); tom.setDate(tom.getDate() + 1);
  if (dayKey(t) === dayKey(tom.getTime())) return "Tomorrow only";
  return new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}
function extraText(r) {
  return [r.shop ? "🛒 " + esc(r.shop) : "", r.choc ? "🍫 " + esc(r.choc) : "", r.who ? "👤 " + esc(friendName(r.who) || "Friend") : ""].filter(Boolean).join(" · ");
}

/* ---------- themes ---------- */
function applyTheme() {
  document.documentElement.dataset.theme = data.theme;
  const m = $("#themeColor"); if (m) m.content = THEME_COLOUR[data.theme] || "#2c160d";
}
function buildThemes() {
  $("#themeList").innerHTML = THEMES.map((t) =>
    `<button class="swatch" type="button" data-t="${t.id}" aria-pressed="${t.id === data.theme}"><span class="swatch-art">${artSVG(t.art, "", "th-" + t.id)}</span><span>${t.name}</span></button>`).join("");
}
$("#themeList").addEventListener("click", (e) => {
  const b = e.target.closest("[data-t]"); if (!b) return;
  data.theme = b.dataset.t; save(); applyTheme(); buildThemes();
  toast(THEMES.find((t) => t.id === data.theme).name + " theme ✓");
  const nb = $('#themeList [data-t="' + data.theme + '"]'); if (nb) nb.focus();
});

/* ---------- screens ---------- */
let view = "today", editing = null;     // editing = reminder id, or null for a new one
function go(v, focus = true) {
  if (v === "new") { startEdit(null); return; }
  view = v;
  const map = { welcome: "#viewWelcome", today: "#viewToday", edit: "#viewEdit", list: "#viewList", friends: "#viewFriends", themes: "#viewThemes", help: "#viewHelp" };
  Object.entries(map).forEach(([k, sel]) => { $(sel).hidden = k !== v; });
  const cur = v === "edit" && editing === null ? "new" : v === "edit" ? "list" : v === "themes" ? "help" : v;
  document.querySelectorAll(".tab").forEach((t) => { if (t.dataset.go === cur) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current"); });
  $(".tabs").hidden = v === "welcome";
  render();
  if (focus) { const h = $(map[v] + " h2"); if (h) h.focus({ preventScroll: true }); scrollTo(0, 0); }
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go); });

function render() {
  const now = Date.now();
  $("#clock").textContent = new Date(now).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + " · " + nice(now);
  renderPerm();
  if (view === "today") renderToday(now);
  if (view === "list") renderList(now);
  if (view === "friends") renderFriends(now);
}
function setHtml(el, html) { if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } }   // only redraw when something changed (keeps focus)

function renderToday(now) {
  const nx = nextAny(now);
  if (nx) {
    $("#nextLabel").textContent = "Next" + (nx.r.label ? " · " + nx.r.label : "");
    $("#nextTime").textContent = nice(nx.at);
    $("#nextIn").textContent = (dayWord(nx.at, now) === "today" ? "" : dayWord(nx.at, now) + ", ") + inWords(nx.at - now);
    $("#nextTitle").textContent = nx.r.title;
    setHtml($("#heroArt"), artSVG(nx.r.art, artInfo(nx.r.art).name, "hero"));
    $("#mapBtn").hidden = nx.r.art !== "choc";
  } else {
    $("#nextLabel").textContent = "Next";
    $("#nextTime").textContent = "Off";
    $("#nextIn").textContent = data.reminders.length ? "All switched off" : "";
    $("#nextTitle").textContent = data.reminders.length ? "" : "Make your first reminder";
    setHtml($("#heroArt"), artSVG("moon", "Sleepy moon", "hero"));
    $("#mapBtn").hidden = true;
  }
  const list = $("#todayList"), rs = sortedR();
  const shown = rs.filter((r) => r.on && (occursOn(r, now) || data.later[r.id]));     // Home = today's reminders only
  const html = shown.map((r) => cardHtml(r, now, nx)).join("");
  setHtml(list, html);
  const todays = rs.filter((r) => r.on && occursOn(r, now));
  const done = todays.filter((r) => isDone(r.id, now)).length;
  $("#todayCount").textContent = todays.length ? done + " of " + todays.length + " done today" : "";
  $("#noneYet").hidden = shown.length > 0;
}

function cardHtml(r, now, nx, pre = "card") {
  const st = status(r, now);
  const cls = "rcard" + (st === "done" ? " is-done" : "") + (!r.on ? " is-off" : "") + (nx && nx.r.id === r.id && dayKey(nx.at) === dayKey(now) ? " is-next" : "");
  const chip = {
    off: ["", ""], rest: ["", "Not today"], done: ["done", "✓ Done"], upcoming: ["next", "Coming up"],
    later: ["later", "Later · " + (data.later[r.id] ? nice(data.later[r.id]) : "")], now: ["later", "Now!"], missed: ["miss", "Missed. That's OK"],
  }[st];
  const got = ["now", "missed", "later", "upcoming"].includes(st)
    ? `<button class="btn done small" type="button" data-got="${r.id}" aria-label="Done: ${esc(r.title)}">✓ Done</button>` : "";
  const extra = extraText(r);
  return `<li class="${cls}" data-slot="${r.id}">
      <button class="r-edit" type="button" data-edit="${r.id}" aria-label="Change: ${esc(r.title)}, ${niceHM(r.time)}">
        <span class="r-art">${artSVG(r.art, "", pre + "-" + r.id)}</span>
        <span class="r-main"><span class="r-title">${esc(r.title)}</span><span class="r-time">${niceHM(r.time)}</span>
        <span class="r-sub">${r.label ? esc(r.label) + " · " : ""}${whenText(r)}</span>${extra ? `<span class="r-sub r-extra">${extra}</span>` : ""}${chip[1] ? `<span class="chip ${chip[0]}">${chip[1]}</span>` : ""}</span>
      </button>
      <span class="r-side">${got}<button class="btn ghost small" type="button" data-edit="${r.id}" aria-label="Edit: ${esc(r.title)}">✏️ Edit</button><button class="switch" type="button" role="switch" aria-checked="${r.on}" data-sw="${r.id}" aria-label="${esc(r.title)} on or off"><span class="track" aria-hidden="true"></span></button></span></li>`;
}

/* ---------- My Reminders (round 2) ---------- */
function renderList(now) {
  const nx = nextAny(now);
  const mine = sortedR().filter((r) => !r.who || !friendName(r.who));
  setHtml($("#allList"), mine.map((r) => cardHtml(r, now, nx, "list")).join(""));
  $("#allEmpty").hidden = mine.length > 0;
  $("#allCount").textContent = mine.length ? mine.length + (mine.length === 1 ? " reminder" : " reminders") : "";
}

/* ---------- Friends (round 2) ---------- */
let friendDel = null, friendDelT = null;
function renderFriends(now) {
  const nx = nextAny(now);
  const html = data.friends.map((f) => {
    const rs = sortedR().filter((r) => r.who === f.id);
    return `<li class="friend card">
      <div class="friend-head"><span class="friend-face" aria-hidden="true">${esc(f.name.slice(0, 1).toUpperCase())}</span><h3>${esc(f.name)}</h3>
      <button class="btn ghost small" type="button" data-fdel="${f.id}">${friendDel === f.id ? "Tap again to remove" : "Remove"}</button></div>
      ${rs.length ? `<ul class="rlist">${rs.map((r) => cardHtml(r, now, nx, "fr")).join("")}</ul>` : `<p class="hint">No treat reminder yet.</p>`}
      <button class="btn primary wide" type="button" data-fadd="${f.id}">＋ Add a treat for ${esc(f.name)}</button></li>`;
  }).join("");
  setHtml($("#friendList"), html);
  $("#friendEmpty").hidden = data.friends.length > 0;
}
$("#friendForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const i = $("#friendName"), name = i.value.trim().replace(/\s+/g, " ").slice(0, 20);
  if (!name) { toast("Type a name"); i.focus(); return; }
  if (data.friends.length >= 12) { toast("That's lots of friends! Remove one first."); return; }
  if (data.friends.some((f) => f.name.toLowerCase() === name.toLowerCase())) { toast(name + " is already here"); i.focus(); return; }
  data.friends.push({ id: "f" + Date.now().toString(36), name }); save(); i.value = ""; render(); toast(name + " added ✓");
});
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-fadd]"); if (a) { startEdit(null, a.dataset.fadd); return; }
  const d = e.target.closest("[data-fdel]"); if (!d) return;
  const id = d.dataset.fdel;
  if (friendDel !== id) { friendDel = id; clearTimeout(friendDelT); friendDelT = setTimeout(() => { friendDel = null; render(); }, 4000); render(); const b = $('[data-fdel="' + id + '"]'); if (b) b.focus(); return; }
  friendDel = null;
  const name = friendName(id);
  data.friends = data.friends.filter((f) => f.id !== id);
  data.reminders.filter((r) => r.who === id).forEach((r) => delete data.later[r.id]);
  data.reminders = data.reminders.filter((r) => r.who !== id);
  save(); render(); toast(name + " removed");
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".rlist")) return;
  const g = e.target.closest("[data-got]"); if (g) { gotIt(g.dataset.got, false); return; }
  const s = e.target.closest("[data-sw]");
  if (s) {
    const r = findR(s.dataset.sw); r.on = !r.on; delete data.later[r.id]; save(); render();
    toast(r.on ? "On ✓" : "Off");
    const nb = $('[data-sw="' + r.id + '"]'); if (nb) nb.focus();
    return;
  }
  const ed = e.target.closest("[data-edit]"); if (ed) startEdit(ed.dataset.edit);
});
$("#newBtn").addEventListener("click", () => startEdit(null));

/* ---------- add / edit ---------- */
let form = { art: "star", rep: ALL_DAYS.slice(), lastAuto: "", mode: "date", shop: "", who: "" };
function buildShops() {
  $("#shops").innerHTML = SHOPS.map((sh) => `<button class="dchip shop" type="button" data-shop="${sh}" aria-pressed="${form.shop === sh}">${sh === "Other" ? "Other shop" : sh}</button>`).join("");
}
function buildWho() {
  $("#fWho").innerHTML = `<option value="">Me</option>` + data.friends.map((f) => `<option value="${f.id}" ${form.who === f.id ? "selected" : ""}>${esc(f.name)}</option>`).join("");
  $("#fWho").value = form.who;
}
function showMode() {
  $$("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === form.mode)));
  $("#dateBox").hidden = form.mode !== "date"; $("#daysBox").hidden = form.mode !== "days";
}
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
function buildDays() {
  $("#days").innerHTML = DAY_ORDER.map((d) =>
    `<button class="dchip" type="button" data-day="${d}" aria-pressed="${form.rep.includes(d)}" aria-label="${DAY_NAME[d]}">${DAY_SHORT[d]}</button>`).join("");
}
function buildStickers() {
  $("#stickers").innerHTML = ART.map((a) =>
    `<button class="sticker" type="button" role="radio" aria-checked="${a.id === form.art}" data-art-pick="${a.id}" aria-label="${a.name}">${artSVG(a.id, "", "pick-" + a.id)}</button>`).join("");
  setHtml($("#editPreview"), artSVG(form.art, artInfo(form.art).name, "preview"));
}
function startEdit(id, forWho) {
  editing = id;
  const r = id ? findR(id) : null;
  if (id && !r) { editing = null; }
  const h = new Date(); h.setHours(h.getHours() + 1, 0, 0, 0);
  form = r ? { art: r.art, rep: r.rep.slice(), lastAuto: "", mode: r.date ? "date" : "days", shop: r.shop || "", who: r.who || "" }
           : { art: "choc", rep: ALL_DAYS.slice(), lastAuto: "", mode: "date", shop: "", who: forWho || "" };
  $("#hEdit").textContent = r ? "Edit reminder" : form.who ? "Add a treat for " + friendName(form.who) : "Add Reminder";
  $("#fTitle").value = r ? r.title : "";
  $("#fTitle").placeholder = artInfo(form.art).title;
  $("#fTime").value = r ? r.time : pad(h.getHours()) + ":00";
  $("#fChoc").value = r ? r.choc || "" : "";
  $("#fDate").value = r && r.date ? r.date : dayKey(h.getTime());
  $("#fDate").min = dayKey(Date.now());
  buildShops(); buildWho(); showMode();
  $("#deleteBtn").hidden = !r;
  resetDelete();
  buildStickers(); buildDays();
  go("edit");
}
$("#stickers").addEventListener("click", (e) => {
  const b = e.target.closest("[data-art-pick]"); if (!b) return;
  const t = $("#fTitle"), prevDefault = artInfo(form.art).title;
  form.art = b.dataset.artPick;
  if (!t.value.trim() || t.value === prevDefault) t.value = artInfo(form.art).title;     // fill the words for her (she can change them)
  t.placeholder = artInfo(form.art).title;
  buildStickers();
  const nb = $('[data-art-pick="' + form.art + '"]'); if (nb) nb.focus();
});
$("#days").addEventListener("click", (e) => {
  const b = e.target.closest("[data-day]"); if (!b) return;
  const d = Number(b.dataset.day);
  form.rep = form.rep.includes(d) ? form.rep.filter((x) => x !== d) : form.rep.concat(d);
  b.setAttribute("aria-pressed", String(form.rep.includes(d)));
});
$("#shops").addEventListener("click", (e) => {
  const b = e.target.closest("[data-shop]"); if (!b) return;
  form.shop = form.shop === b.dataset.shop ? "" : b.dataset.shop; buildShops();
  const nb = $('[data-shop="' + b.dataset.shop + '"]'); if (nb) nb.focus();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-mode]"); if (!b) return;
  form.mode = b.dataset.mode; showMode();
});
$("#fWho").addEventListener("change", (e) => { form.who = e.target.value; });
$("#saveBtn").addEventListener("click", () => {
  const time = $("#fTime").value;
  if (!/^\d\d:\d\d$/.test(time)) { toast("Pick a time"); $("#fTime").focus(); return; }
  const date = $("#fDate").value;
  if (form.mode === "date") {
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) { toast("Pick a date"); $("#fDate").focus(); return; }
    const [hh, mm] = time.split(":").map(Number), when = new Date(dateTs(date)); when.setHours(hh, mm, 0, 0);
    if (when.getTime() < Date.now() - 60e3) { toast("That time has gone. Pick a later one."); $("#fTime").focus(); return; }
  } else if (!form.rep.length) { toast("Pick a day"); $("#days button").focus(); return; }
  const choc = $("#fChoc").value.trim().slice(0, 40);
  const shop = form.shop && form.shop !== "Other" ? form.shop : form.shop === "Other" ? "a shop" : "";
  const auto = choc && shop ? "Get " + choc + " from " + shop : choc ? "Get " + choc : shop ? "Go to " + shop : artInfo(form.art).title;
  const title = $("#fTitle").value.trim().slice(0, 60) || auto;
  const extra = { shop: form.shop === "Other" ? "Other shop" : form.shop, choc, who: form.who || "", date: form.mode === "date" ? date : "" };
  let r = editing ? findR(editing) : null;
  if (r) { Object.assign(r, { title, time, art: form.art, rep: form.rep.slice() }, extra); }
  else { r = Object.assign({ id: "r" + Date.now().toString(36), title, label: "", time, art: form.art, rep: form.rep.slice(), on: true }, extra); data.reminders.push(r); }
  if (!r.date) delete r.date;
  delete data.later[r.id];
  delete data.fired[dayKey(Date.now()) + "|" + r.id];       // a new time later today can ring again
  save(); go(r.who ? "friends" : "list"); toast("Saved ✓");
});
$("#cancelBtn").addEventListener("click", () => go(form.who ? "friends" : "today"));
let delT = null;
function resetDelete() { clearTimeout(delT); $("#deleteBtn").textContent = "🗑️ Delete"; $("#deleteBtn").dataset.sure = ""; }
$("#deleteBtn").addEventListener("click", () => {
  const b = $("#deleteBtn");
  if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Tap again to delete"; delT = setTimeout(resetDelete, 4000); return; }
  resetDelete();
  data.reminders = data.reminders.filter((r) => r.id !== editing);
  delete data.later[editing];
  save(); go(form.who ? "friends" : "list"); toast("Deleted");
});

/* ---------- the reminder screen ---------- */
let ringing = null;       // { id, practice }
const queue = [];
const DEMO = { id: "demo", title: "This is a test", label: "", time: "00:00", art: "sun", rep: ALL_DAYS, on: true };
function ring(id, practice) {
  if (ringing) { if (!queue.some((q) => q.id === id)) queue.push({ id, practice }); return; }
  const r = id === "demo" ? DEMO : findR(id); if (!r) return;
  ringing = { id, practice };
  setHtml($("#ringArt"), artSVG(r.art, artInfo(r.art).name, "ring"));
  $("#ringTitle").textContent = r.title;
  $("#ringWhen").textContent = (practice ? "Practice · " : "") + (r.label ? r.label + " · " : "") + (id === "demo" ? "Pop-up test" : niceHM(r.time));
  $("#ringGot").textContent = r.art === "choc" ? "🍫 I got my chocolate" : "✓ Done";
  $("#ringMap").hidden = r.art !== "choc";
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
  const now = Date.now(), r = id === "demo" ? DEMO : findR(id); if (!r) return;
  if (!practice) {
    const k = dayKey(now); data.days[k] = data.days[k] || {}; data.days[k][id] = "done";
    delete data.later[id]; save(); closeNotif(id);
  }
  if (!ringing) ringing = { id, practice };
  const nx = nextAny(Date.now());
  $("#wellSub").textContent = r.art === "choc" ? "Enjoy your comfort food 🍫" : "";
  $("#wellNext").textContent = practice ? "That was a test. Nothing changed." : nx ? "Next: " + dayWord(nx.at, now) + " at " + nice(nx.at) : "";
  $("#ringAsk").hidden = true; $("#ringWell").hidden = false; $("#ring").hidden = false;
  $("#wellClose").focus();
  render();
}
function later(id, practice) {
  if (practice) { closeRing(); toast("That was a test. Nothing changed."); return; }
  data.later[id] = Date.now() + LATER_MIN * 60e3;
  save(); closeNotif(id);
  closeRing();
  toast("OK. Again at " + nice(data.later[id]));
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
  data.reminders.forEach((r) => {
    if (!r.on || !occursOn(r, now) || isDone(r.id, now)) return;
    if (data.later[r.id]) {
      if (now >= data.later[r.id]) { delete data.later[r.id]; save(); fire(r.id); }
      return;
    }
    const due = dueOn(r, now), fk = today + "|" + r.id;
    if (now >= due && now - due < MISS_AFTER && !data.fired[fk]) { data.fired[fk] = now; save(); fire(r.id); }
  });
  // tidy old days (keep one week)
  const cut = now - 7 * 864e5;
  Object.keys(data.days).forEach((k) => { if (new Date(k + "T12:00").getTime() < cut) delete data.days[k]; });
  Object.keys(data.fired).forEach((k) => { if (data.fired[k] < cut) delete data.fired[k]; });
  render();
}
function notifOpts(r) {
  return { body: (r.label ? r.label + " · " : "") + niceHM(r.time), icon: "art/" + r.art + ".png", image: "art/" + r.art + ".png", badge: "icon-192.png" };
}
function fire(id) {
  const r = findR(id); if (!r) return;
  ring(id, false);
  const o = notifOpts(r);
  notify(artInfo(r.art).emoji + " " + r.title, o.body, id, false, o);
}

/* ---------- pop-ups (notifications) ---------- */
const hasNotif = "Notification" in window;
const permission = () => (hasNotif ? Notification.permission : "unsupported");
function swReg() {
  if (!("serviceWorker" in navigator)) return Promise.resolve(null);
  return Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 3000))]);
}
async function notify(title, body, id, test, art) {
  if (permission() !== "granted") return false;
  const opts = Object.assign({ body, icon: "icon-192.png", badge: "icon-192.png" }, art || {}, {
    tag: test ? "after-test" : "after-r-" + id, requireInteraction: !test, renotify: true,
    vibrate: [300, 120, 300], data: { page: "after", kind: "r", id },
    actions: test ? [] : [{ action: "done", title: "Done" }, { action: "snooze", title: "Later (15 min)" }] });
  try {
    const reg = await swReg();
    if (reg && reg.showNotification) { await reg.showNotification(title, opts); return true; }
    delete opts.actions; new Notification(title, opts); return true;
  } catch (e) { console.warn("pop-up failed", e); return false; }
}
async function closeNotif(id) {
  try { const reg = await swReg(); if (reg) (await reg.getNotifications({ tag: "after-r-" + id })).forEach((n) => n.close()); } catch (e) { /* ignore */ }
}
async function askPermission() {
  if (!hasNotif) { toast("This browser cannot show pop-ups. The app still rings when open."); renderPerm(); return; }
  let r; try { r = await Notification.requestPermission(); } catch (e) { r = Notification.permission; }
  if (r === "granted") { toast("Pop-ups are on ✓"); registerPeriodic(); scheduleSync(); }
  else toast("OK. The app still rings when open.");
  renderPerm();
}
async function registerPeriodic() {
  try { const reg = await swReg(); if (reg && "periodicSync" in reg) await reg.periodicSync.register("remind-me-check", { minInterval: 15 * 60e3 }); } catch (e) { /* needs installed app */ }
}
function renderPerm() {
  const p = permission();
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  $("#alertPillText").textContent = p === "granted" ? "Pop-ups on" : p === "denied" ? "In-app only" : "Pop-ups off";
  $("#alertPill").classList.toggle("on", p === "granted");
  $("#permCard").hidden = !(p === "default" && !data.permLater && view === "today");
  $("#permState").textContent = { granted: "on ✓", denied: "blocked", default: "off", unsupported: "not on this browser" }[p];
  $("#permHelp").textContent = p === "granted" ? "Good. Your phone can pop up a reminder."
    : p === "denied" ? "Blocked. Allow notifications in this site's settings. The app still rings when open."
    : p === "unsupported" ? (isIOS ? "iPhone: Share, Add to Home Screen, then open it from there." : "Not on this browser. The app still rings when open.")
    : "Turn on pop-ups to hear from me in other apps.";
  $("#permBtn").hidden = p !== "default";
}
$("#permYes").addEventListener("click", askPermission);
$("#permBtn").addEventListener("click", askPermission);
$("#permLater").addEventListener("click", () => { data.permLater = true; save(); renderPerm(); toast("OK. Turn them on in Help."); });
$("#testBtn").addEventListener("click", () => {
  let n = 5; const st = $("#testStatus");
  st.textContent = "Sending in " + n + "…";
  const t = setInterval(async () => {
    n--; if (n > 0) { st.textContent = "Sending in " + n + "…"; return; }
    clearInterval(t);
    if (permission() === "granted" && await notify("☀️ Test from Remind me", "Pop-ups work ✓", "demo", true, { icon: "art/sun.png", image: "art/sun.png" })) st.textContent = "Sent ✓ Did you see it?";
    else { st.textContent = "Pop-ups are off, so here is the in-app one."; ring("demo", true); }
  }, 1000);
});

/* ---------- copy for the service worker (late pop-ups when the app is closed) ---------- */
let syncT = null;
function scheduleSync() { clearTimeout(syncT); syncT = setTimeout(syncSchedule, 300); }
async function syncSchedule() {
  if (!("caches" in window)) return;
  const now = Date.now(), list = [];
  data.reminders.forEach((r) => {
    const at = nextFor(r, now); if (!at) return;
    const o = notifOpts(r);
    list.push({ tag: "after-r-" + r.id, at, title: artInfo(r.art).emoji + " " + r.title, body: o.body, icon: o.icon, image: o.image,
      data: { page: "after", kind: "r", id: r.id }, actions: [{ action: "done", title: "Done" }, { action: "snooze", title: "Later (15 min)" }] });
  });
  try { const c = await caches.open("remind-me-data"); await c.put("schedule-after.json", new Response(JSON.stringify({ saved: now, list }), { headers: { "Content-Type": "application/json" } })); }
  catch (e) { /* storage blocked: fine */ }
}

/* ---------- actions from a tapped pop-up ---------- */
function handleAction(action, id) {
  if (!findR(id)) return;
  if (action === "done") gotIt(id, false);
  else if (action === "snooze") { if (ringing) closeRing(); later(id, false); }
  else if (["now", "later"].includes(status(findR(id), Date.now())) || action === "open") ring(id, false);
}

/* ---------- welcome ---------- */
$("#startBtn").addEventListener("click", () => { data.seen = true; save(); go("today"); toast("Your 3 chocolate reminders are ready ✓"); });
$("#replayWelcome").addEventListener("click", () => go("welcome"));

/* ---------- toast ---------- */
let toastT = null;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3200); }

/* ---------- start ---------- */
document.querySelectorAll("[data-art]").forEach((n) => { n.innerHTML = artSVG(n.dataset.art, n.dataset.label, "w-" + n.dataset.art); });
applyTheme(); buildThemes();
go(data.seen ? "today" : "welcome", false);
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(() => { if (permission() === "granted") registerPeriodic(); scheduleSync(); }).catch((e) => console.warn("sw failed", e));
  navigator.serviceWorker.addEventListener("message", (e) => { const m = e.data || {}; if (m.type === "notif" && m.page === "after" && m.id) handleAction(m.action, m.id); });
}
(function fromUrl() {
  const q = new URLSearchParams(location.search);
  if (q.get("id")) { data.seen = true; save(); go("today", false); handleAction(q.get("action"), q.get("id")); history.replaceState(null, "", location.pathname); }
})();
scheduleSync();
tick();
setInterval(tick, 1000);

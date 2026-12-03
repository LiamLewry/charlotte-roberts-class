// Gym Finder — all the app code. No accounts, no keys. Saved on this phone only.
// Easy things to change are at the top: SHOPS, KIT, MOVES, BOTTLE_SIZES.
"use strict";

// ---------- Shops (plain names, link-out search only, no logos, no affiliate links) ----------
const SHOPS = {
  argos:     { name: "Argos",         url: (q) => "https://www.argos.co.uk/search/" + encodeURIComponent(q) + "/" },
  decathlon: { name: "Decathlon",     url: (q) => "https://www.decathlon.co.uk/search?Ntt=" + encodeURIComponent(q) },
  sports:    { name: "Sports Direct", url: (q) => "https://www.sportsdirect.com/searchresults?descriptionfilter=" + encodeURIComponent(q) },
  amazon:    { name: "Amazon",        url: (q) => "https://www.amazon.co.uk/s?k=" + encodeURIComponent(q) },
};

// ---------- Gym kit. ALL PRICES ARE MADE-UP EXAMPLES (shown with "example" labels). ----------
const KIT = [
  { id: "dumbbells", name: "Dumbbells (pair, 5 kg each)", icon: "i-dumbbells", search: "5kg dumbbells pair", words: "weights hand",
    prices: { argos: 24.0, decathlon: 19.99, sports: 22.5, amazon: 21.49 } },
  { id: "kettlebell", name: "Kettlebell (8 kg)", icon: "i-kettlebell", search: "8kg kettlebell", words: "weight",
    prices: { argos: 20.0, decathlon: 16.99, sports: 18.0, amazon: 17.95 } },
  { id: "mat", name: "Exercise mat", icon: "i-mat", search: "exercise mat", words: "yoga floor",
    prices: { argos: 12.0, decathlon: 9.99, sports: 8.5, amazon: 11.99 } },
  { id: "bench", name: "Weight bench", icon: "i-bench", search: "weight bench", words: "barbell press",
    prices: { argos: 75.0, decathlon: 69.99, sports: 79.99, amazon: 64.99 } },
  { id: "bands", name: "Resistance bands (set of 3)", icon: "i-bands", search: "resistance bands set", words: "stretch elastic",
    prices: { argos: 10.0, decathlon: 7.99, sports: 9.0, amazon: 6.99 } },
  { id: "rope", name: "Skipping rope", icon: "i-rope", search: "skipping rope", words: "jump",
    prices: { argos: 6.0, decathlon: 4.99, sports: 5.0, amazon: 5.49 } },
  { id: "roller", name: "Foam roller", icon: "i-roller", search: "foam roller", words: "massage stretch",
    prices: { argos: 15.0, decathlon: 12.99, sports: 11.0, amazon: 13.49 } },
  { id: "bottle", name: "Gym water bottle (1 litre)", icon: "i-bottle", search: "1 litre gym water bottle", words: "drink",
    prices: { argos: 8.0, decathlon: 5.99, sports: 7.0, amazon: 6.49 } },
];

// ---------- Easy workouts (beginner-safe, written for this app) ----------
const MOVES = [
  { name: "March on the spot", sec: 60, amount: "1 minute",
    steps: ["Stand tall. Hold a chair if you like.", "Lift one knee, then the other.", "Swing your arms as you go."] },
  { name: "Wall push-ups", sec: 0, amount: "10 times",
    steps: ["Stand an arm's length from a wall.", "Put your hands flat on the wall.", "Bend your elbows, then push back slowly."] },
  { name: "Seated arm punches", sec: 30, amount: "30 seconds",
    steps: ["Sit up tall on a chair.", "Punch one arm forward, then the other.", "Keep it smooth, not too fast."] },
  { name: "Sit to stand", sec: 0, amount: "10 times",
    steps: ["Sit on a firm chair.", "Stand up slowly. Use your hands if you need to.", "Sit back down slowly."] },
  { name: "Arm circles", sec: 30, amount: "30 seconds",
    steps: ["Hold your arms out to the sides.", "Make small circles.", "Change direction half way."] },
  { name: "Calf raises", sec: 0, amount: "10 times",
    steps: ["Hold on to a chair or wall.", "Go up on your toes.", "Lower your heels slowly."] },
];

const KEY = "gym-finder-v1";
const $ = (s) => document.querySelector(s);
const money = (n) => "£" + n.toFixed(2);
const today = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }; // local day
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- Saved data ----------
function load() {
  try { return Object.assign({ recent: [], water: { date: today(), ml: 0, log: [] }, goal: 2000, bottle: 500 }, JSON.parse(localStorage.getItem(KEY) || "{}")); }
  catch { return { recent: [], water: { date: today(), ml: 0, log: [] }, goal: 2000, bottle: 500 }; }
}
const state = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked: app still works */ } }

// ---------- Tabs ----------
const VIEWS = ["kit", "gyms", "timer", "moves", "water"];
function show(view, focus) {
  if (!VIEWS.includes(view)) view = "kit";
  for (const v of VIEWS) $("#view-" + v).hidden = v !== view;
  document.querySelectorAll(".tab").forEach((t) => t.dataset.view === view ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current"));
  history.replaceState(null, "", "#" + view);
  if (view === "water") renderWater();
  if (focus) { const h = $("#view-" + view + " h2"); h.tabIndex = -1; h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => show(t.dataset.view, true)));

// ---------- 1. Kit: cheapest prices ----------
function cheapest(item) {
  return Object.entries(item.prices).sort((a, b) => a[1] - b[1])[0];
}
function renderKit() {
  const q = $("#kitSearch").value.trim().toLowerCase();
  let list = KIT.filter((k) => !q || (k.name + " " + k.words).toLowerCase().includes(q));
  if ($("#kitSort").value === "az") list.sort((a, b) => a.name.localeCompare(b.name));
  else list.sort((a, b) => cheapest(a)[1] - cheapest(b)[1]);
  $("#kitEmpty").hidden = list.length > 0;
  $("#kitList").innerHTML = list.map((k) => {
    const rows = Object.entries(k.prices).sort((a, b) => a[1] - b[1]);
    const low = rows[0][1];
    return `<li class="card">
      <div class="card-head">
        <svg aria-hidden="true"><use href="#${k.icon}"/></svg>
        <div><h3>${esc(k.name)}</h3>
        <p class="from">From <strong>${money(low)}</strong> <span class="badge example">example</span></p></div>
      </div>
      <ul class="prices" aria-label="Example prices for ${esc(k.name)}, cheapest first">
        ${rows.map(([id, p]) => `<li class="price${p === low ? " cheapest" : ""}">
          <span class="shop">${SHOPS[id].name}${p === low ? '<span class="badge best">Cheapest</span>' : ""}</span>
          <span class="amt">${money(p)}<span class="sr-only"> example price</span></span>
          <a href="${SHOPS[id].url(k.search)}" target="_blank" rel="noopener noreferrer">Check real price at ${SHOPS[id].name} (opens shop website)</a>
        </li>`).join("")}
      </ul>
    </li>`;
  }).join("");
}
$("#kitSearch").addEventListener("input", renderKit);
$("#kitSort").addEventListener("change", renderKit);
$("#kitClear").addEventListener("click", () => { $("#kitSearch").value = ""; renderKit(); $("#kitSearch").focus(); });

// ---------- 2. Gyms: Google Maps link-out ----------
const mapsFor = (place) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("gyms near " + place);
function openMaps(url, msgEl) {
  const w = window.open(url, "_blank");
  if (w) { try { w.opener = null; } catch { /* ignore */ } }
  msgEl.className = "msg ok";
  msgEl.innerHTML = `Opening Google Maps. Not opened? <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" id="mapsLink">Tap here</a>.`;
}
function cleanPlace(raw) { return raw.replace(/\s+/g, " ").trim(); }
$("#gymForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = $("#placeMsg");
  const place = cleanPlace($("#place").value);
  if (place.length < 2) { msg.className = "msg"; msg.textContent = "Please type a town or postcode first."; $("#place").focus(); return; }
  if (!/^[A-Za-z0-9 ,.'\-]+$/.test(place)) { msg.className = "msg"; msg.textContent = "Please use only letters and numbers, like Leeds or LS1 4AP."; $("#place").focus(); return; }
  state.recent = [place, ...state.recent.filter((p) => p.toLowerCase() !== place.toLowerCase())].slice(0, 5);
  save(); renderRecent();
  openMaps(mapsFor(place), msg);
});
function renderRecent() {
  $("#recentWrap").hidden = state.recent.length === 0;
  $("#recent").innerHTML = state.recent.map((p) => `<button type="button" class="chip" data-place="${esc(p)}">${esc(p)}</button>`).join("");
}
$("#recent").addEventListener("click", (e) => {
  const b = e.target.closest("[data-place]"); if (!b) return;
  $("#place").value = b.dataset.place; $("#gymForm").requestSubmit();
});
$("#clearRecent").addEventListener("click", () => { state.recent = []; save(); renderRecent(); $("#place").focus(); });

$("#useLoc").addEventListener("click", () => {
  const msg = $("#locMsg");
  msg.className = "msg ok";
  if (!("geolocation" in navigator)) { msg.className = "msg"; msg.textContent = "This phone can't share location here. That's OK: type your town above."; return; }
  msg.textContent = "Finding where you are...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude: la, longitude: lo } = pos.coords;
      const url = "https://www.google.com/maps/search/gyms/@" + la.toFixed(4) + "," + lo.toFixed(4) + ",14z";
      msg.className = "msg ok";
      msg.innerHTML = `Found you. <a class="btn" href="${url}" target="_blank" rel="noopener noreferrer" id="nearLink">Open gyms near me (Google Maps)</a>`;
    },
    (err) => {
      msg.className = "msg";
      msg.textContent = err.code === 1
        ? "Location is turned off for this app. That's OK: type your town or postcode above instead."
        : "Could not find your location just now. Please type your town or postcode above.";
    },
    { timeout: 10000, maximumAge: 60000 }
  );
});

// ---------- 3. Timer ----------
const RING = 553; // circle length (2 x pi x 88)
const timer = { total: 60, left: 60, running: false, endAt: 0, tick: 0 };
let audio = null;
const fmt = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
function drawTimer() {
  const shown = Math.ceil(timer.left);
  $("#clock").textContent = fmt(shown);
  $("#clock").setAttribute("aria-label", shown + " seconds left");
  $("#clock").classList.toggle("done", timer.left <= 0);
  $("#ringFg").style.strokeDashoffset = String(RING * (1 - timer.left / timer.total));
  $("#startBtn").textContent = timer.running ? "Pause" : (timer.left < timer.total && timer.left > 0 ? "Carry on" : "Start");
}
function setTimer(sec, forMove) {
  stopTimer();
  timer.total = timer.left = sec;
  document.querySelectorAll("#presets .chip").forEach((c) => c.setAttribute("aria-pressed", String(+c.dataset.sec === sec)));
  $("#tMin").value = Math.floor(sec / 60); $("#tSec").value = sec % 60;
  $("#timerFor").hidden = !forMove; $("#timerFor").textContent = forMove ? "For: " + forMove : "";
  $("#timerSay").textContent = "";
  drawTimer();
}
function stopTimer() { timer.running = false; clearInterval(timer.tick); }
function beep() {
  if (!$("#beepOn").checked) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach((t) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + t + 0.3);
      o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.3);
    });
  } catch { /* no sound on this device */ }
  if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
}
$("#startBtn").addEventListener("click", () => {
  if (timer.running) { stopTimer(); drawTimer(); $("#timerSay").textContent = "Paused"; return; }
  if (timer.left <= 0) timer.left = timer.total;
  // make sound allowed (phones need a tap first)
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* ignore */ }
  timer.running = true; timer.endAt = Date.now() + timer.left * 1000;
  $("#timerSay").textContent = "Started";
  timer.tick = setInterval(() => {
    timer.left = Math.max(0, (timer.endAt - Date.now()) / 1000);
    if (timer.left <= 0) { stopTimer(); $("#timerSay").textContent = "Time is up. Well done!"; beep(); }
    drawTimer();
  }, 200);
  drawTimer();
});
$("#resetBtn").addEventListener("click", () => { stopTimer(); timer.left = timer.total; $("#timerSay").textContent = "Reset"; drawTimer(); });
$("#presets").addEventListener("click", (e) => { const c = e.target.closest("[data-sec]"); if (c) setTimer(+c.dataset.sec); });
$("#setOwn").addEventListener("click", () => {
  const m = parseInt($("#tMin").value, 10) || 0, s = parseInt($("#tSec").value, 10) || 0;
  const msg = $("#tMsg");
  if (m < 0 || s < 0 || m > 59 || s > 59) { msg.className = "msg"; msg.textContent = "Use 0 to 59 for minutes and seconds."; return; }
  if (m * 60 + s < 5) { msg.className = "msg"; msg.textContent = "Please pick at least 5 seconds."; return; }
  msg.className = "msg ok"; msg.textContent = "Time set to " + fmt(m * 60 + s) + ".";
  setTimer(m * 60 + s);
});

// ---------- 4. Workouts ----------
function renderMoves() {
  $("#moveList").innerHTML = MOVES.map((m, i) => `<li class="card">
    <h3>${esc(m.name)}</h3>
    <ol class="move-steps">${m.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
    <p class="move-amount">Do it: ${esc(m.amount)}</p>
    ${m.sec ? `<button type="button" class="btn ghost" data-move="${i}">Start a ${m.sec < 60 ? m.sec + " second" : m.sec / 60 + " minute"} timer</button>` : ""}
  </li>`).join("");
}
$("#moveList").addEventListener("click", (e) => {
  const b = e.target.closest("[data-move]"); if (!b) return;
  const m = MOVES[+b.dataset.move];
  setTimer(m.sec, m.name); show("timer", true);
});

// ---------- 5. Water bottle measure ----------
function freshDay() { if (state.water.date !== today()) state.water = { date: today(), ml: 0, log: [] }; }
function renderWater() {
  freshDay();
  const { ml } = state.water, goal = state.goal;
  $("#waterMl").textContent = ml;
  $("#waterGoalShow").textContent = goal;
  $("#waterFill").style.height = Math.min(100, (ml / goal) * 100) + "%";
  $("#bottleSize").value = String(state.bottle);
  $("#waterGoal").value = goal;
  $("#undoWater").disabled = state.water.log.length === 0;
  const left = goal - ml;
  $("#waterSay").textContent = ml === 0 ? "" : left <= 0 ? "Goal reached. Nice one!" : left + " ml to go";
}
function addWater(amount) {
  freshDay();
  state.water.ml += amount; state.water.log.push(amount); save(); renderWater();
}
$("#addBottle").addEventListener("click", () => addWater(state.bottle));
$("#addHalf").addEventListener("click", () => addWater(Math.round(state.bottle / 2)));
$("#undoWater").addEventListener("click", () => {
  freshDay(); const last = state.water.log.pop(); if (last) state.water.ml = Math.max(0, state.water.ml - last); save(); renderWater();
});
$("#bottleSize").addEventListener("change", () => { state.bottle = +$("#bottleSize").value; save(); });
$("#saveGoal").addEventListener("click", () => {
  const g = parseInt($("#waterGoal").value, 10), msg = $("#goalMsg");
  if (!g || g < 250 || g > 6000) { msg.className = "msg"; msg.textContent = "Please pick a number from 250 to 6000."; return; }
  state.goal = g; save(); renderWater(); msg.className = "msg ok"; msg.textContent = "Goal saved.";
});

// ---------- Start ----------
renderKit(); renderRecent(); renderMoves(); drawTimer(); renderWater();
show(location.hash.slice(1) || "kit", false);
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

// ---------- Copy the better prompt (bottom of the page) ----------
(function () {
  const btn = document.querySelector("#copyBtn"); if (!btn) return;
  btn.addEventListener("click", async () => {
    const box = document.querySelector("#betterPrompt"), msg = document.querySelector("#copyMsg"), text = box.value;
    let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); ok = true; } } catch { /* try fallback */ }
    if (!ok) { try { box.focus(); box.select(); box.setSelectionRange(0, text.length); ok = document.execCommand("copy"); } catch { ok = false; } }
    msg.className = ok ? "msg ok" : "msg";
    msg.textContent = ok ? "Copied! You can paste it anywhere." : "Could not copy by itself. The words are selected: press and hold, then Copy.";
    if (!ok) { box.focus(); box.select(); }
  });
})();

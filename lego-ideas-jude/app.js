// Random Build Ideas - all ideas and tips are our own words. Data stays on this device.
"use strict";

// ---------- Idea bank (add more here) ----------
// shop = what we search for in the LEGO shop. builds = [name, level]
const THEMES = [
  { id: "space", name: "Space", shop: "space",
    builds: [["a small rocket", "easy"], ["a moon buggy", "easy"], ["a space station room", "medium"], ["an alien pet", "easy"], ["a satellite", "medium"], ["a moon base with three rooms", "hard"], ["a spaceship that opens up", "hard"]],
    tips: ["Use flat grey pieces for the moon ground.", "Make the rocket tall and thin, then add fins at the bottom.", "Clear or blue pieces look like windows and engines."] },
  { id: "castle", name: "Castle", shop: "castle",
    builds: [["a tower with a flag", "easy"], ["a drawbridge", "medium"], ["a knight's horse cart", "medium"], ["a treasure chest", "easy"], ["a castle wall with a gate", "medium"], ["a full castle with four towers", "hard"], ["a dragon's cave", "hard"]],
    tips: ["Build walls in a zig-zag brick pattern so they are strong.", "Leave gaps at the top of walls for the battlements.", "Grey and brown bricks look like stone and wood."] },
  { id: "city", name: "City", shop: "city",
    builds: [["a bus stop", "easy"], ["a pizza shop", "medium"], ["a fire station", "hard"], ["a park bench and tree", "easy"], ["a police car", "medium"], ["a two-floor house", "hard"], ["a traffic light", "easy"]],
    tips: ["Start with a flat base so the build does not wobble.", "Add a door and windows before you build the roof.", "Small details like signs make it feel real."] },
  { id: "animals", name: "Animals", shop: "animals",
    builds: [["a duck", "easy"], ["a dog in its kennel", "medium"], ["a giraffe", "medium"], ["a snail", "easy"], ["a zoo with three animals", "hard"], ["a fish in a bowl", "easy"], ["a farm with a barn", "hard"]],
    tips: ["Pick one main colour for the animal's body.", "Build the body first, then the head, then the legs.", "Round pieces are great for eyes."] },
  { id: "vehicles", name: "Cars and vehicles", shop: "car",
    builds: [["a go-kart", "easy"], ["a tractor", "medium"], ["a race car", "medium"], ["a boat", "easy"], ["a digger with a moving arm", "hard"], ["a train with two carriages", "hard"], ["a skateboard", "easy"]],
    tips: ["Put the wheels on first so it rolls straight.", "Keep it low and wide so it does not tip over.", "Use a hinge piece for parts that move."] },
  { id: "underwater", name: "Under the sea", shop: "ocean",
    builds: [["a submarine", "medium"], ["a crab", "easy"], ["a coral reef", "medium"], ["a pirate shipwreck", "hard"], ["an octopus", "easy"], ["a diver's base", "hard"], ["a treasure map rock", "easy"]],
    tips: ["Blue and green pieces make good water and seaweed.", "Build the sea floor first, then add the sea life.", "Wobbly, uneven shapes look like rocks."] },
  { id: "fantasy", name: "Fantasy", shop: "dragon",
    builds: [["a magic wand", "easy"], ["a wizard's hat", "easy"], ["a dragon", "hard"], ["a fairy house in a tree", "medium"], ["a unicorn", "medium"], ["a magic school tower", "hard"], ["a potion shelf", "easy"]],
    tips: ["Bright colours make things look magic.", "Clear pieces can be crystals or glowing potions.", "Make it up! There is no wrong way in fantasy."] },
  { id: "food", name: "Food", shop: "food",
    builds: [["a burger", "easy"], ["an ice cream", "easy"], ["a birthday cake", "medium"], ["a sushi plate", "medium"], ["a food truck", "hard"], ["a slice of pizza", "easy"], ["a cafe table with a full meal", "hard"]],
    tips: ["Stack flat pieces in layers, like a real burger.", "Use the colours the real food has.", "Bigger than life size is fun for food."] }
];

const TWISTS = [
  "Use only 3 colours.", "Make it tiny - fits in your hand.", "Make it as tall as you can.", "Add a secret door or hidden room.",
  "Give it a face.", "Use no red bricks.", "Make one part move.", "Build it with your eyes shut for the first 5 bricks!",
  "Add a minifigure who lives there.", "Make it look very old and broken.", "Make it the wrong colour on purpose.", "Make it from the future.",
  "Use one colour only.", "Add a pet.", "Make it upside down.", "Use at least 5 round pieces.",
  "Make it so it can stand on one leg or wheel.", "Build it with a friend - take turns with each brick."
];

const LEVELS = {
  easy: { name: "Easy", bricks: "About 20 to 50 bricks.", start: "Start small. You can always add more." },
  medium: { name: "Medium", bricks: "About 50 to 150 bricks.", start: "Plan it first: what are the main parts?" },
  hard: { name: "Hard", bricks: "150 bricks or more.", start: "Build it in parts, then join the parts together." }
};

const SHOP_BASE = "https://www.lego.com/en-gb/search?q=";
const KEY = "lego-ideas-v1";

// ---------- State ----------
const $ = (s) => document.querySelector(s);
let state = load();
let current = null;          // the idea on screen
let timer = { end: 0, left: 20 * 60, running: false, id: 0 };

function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.saved)) return s; } catch (e) {}
  return { saved: [], big: false };
}
function store() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast("Could not save on this device."); } }

const pick = (arr, not) => {
  if (arr.length < 2) return arr[0];
  let x; do { x = arr[Math.floor(Math.random() * arr.length)]; } while (x === not);
  return x;
};
const themeOf = (id) => THEMES.find((t) => t.id === id) || THEMES[0];
const ideaKey = (i) => i.theme + "|" + i.build + "|" + i.twist;

// ---------- Make an idea ----------
function makeIdea() {
  const level = document.querySelector('input[name="level"]:checked').value;
  const chosen = $("#themePick").value;
  let theme = chosen ? themeOf(chosen) : pick(THEMES);
  let builds = theme.builds.filter((b) => b[1] === level);
  if (!builds.length) builds = theme.builds;
  let build = pick(builds.map((b) => b[0]), current && current.build);
  return { theme: theme.id, level, build, twist: pick(TWISTS, current && current.twist) };
}

function showIdea(idea, animate) {
  current = idea;
  const t = themeOf(idea.theme), L = LEVELS[idea.level];
  $("#cTheme").textContent = t.name;
  $("#cLevel").textContent = L.name;
  $("#cBuild").textContent = "Build " + idea.build + "!";
  $("#cTwist").textContent = idea.twist;
  $("#cBricks").textContent = L.bricks;
  const tips = $("#cTips"); tips.innerHTML = "";
  [L.start].concat(t.tips).forEach((x) => { const li = document.createElement("li"); li.textContent = x; tips.appendChild(li); });
  $("#shopLink").href = SHOP_BASE + encodeURIComponent(t.shop);
  $("#shopLink").firstChild.textContent = "Buy " + t.name.toLowerCase() + " bricks ";
  $("#ideaEmpty").hidden = true;
  const card = $("#ideaCard"); card.hidden = false;
  if (animate) { card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop"); }
  updateSaveBtn();
}

function isSaved(i) { return state.saved.some((s) => ideaKey(s) === ideaKey(i)); }
function updateSaveBtn() {
  const on = current && isSaved(current);
  const b = $("#saveIdea"); b.setAttribute("aria-pressed", on ? "true" : "false");
  b.textContent = on ? "Saved ✓" : "Save idea";
}

// ---------- Saved ----------
function renderSaved() {
  const list = $("#savedList"); list.innerHTML = "";
  state.saved.forEach((i, n) => {
    const t = themeOf(i.theme), li = document.createElement("li");
    li.innerHTML = `<p class="tags"><span class="tag theme"></span><span class="tag level"></span></p><h3></h3><p class="twist"></p>
      <div class="actions"><button class="btn blue" type="button" data-open="${n}">Open</button><button class="btn plain" type="button" data-del="${n}">Delete</button></div>`;
    li.querySelector(".theme").textContent = t.name;
    li.querySelector(".level").textContent = LEVELS[i.level].name;
    li.querySelector("h3").textContent = "Build " + i.build;
    li.querySelector(".twist").textContent = "Twist: " + i.twist;
    li.querySelector("[data-open]").setAttribute("aria-label", "Open " + i.build);
    li.querySelector("[data-del]").setAttribute("aria-label", "Delete " + i.build);
    list.appendChild(li);
  });
  $("#savedEmpty").hidden = state.saved.length > 0;
  const c = $("#savedCount"); c.hidden = !state.saved.length; c.textContent = state.saved.length;
}

// ---------- Views ----------
function go(view) {
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== "view-" + view));
  document.querySelectorAll(".tab").forEach((t) => {
    if (t.dataset.view === view) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
  });
  if (view === "saved") renderSaved();
  window.scrollTo(0, 0);
}

// ---------- Timer ----------
const fmt = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
function chosenMins() { return +document.querySelector('input[name="mins"]:checked').value; }
function tick() {
  timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000));
  $("#clock").textContent = fmt(timer.left);
  if (timer.left === 0) {
    stopTimer();
    $("#clock").classList.add("done");
    $("#timerMsg").textContent = "Time is up! Great building!";
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
}
function stopTimer() { clearInterval(timer.id); timer.running = false; $("#tStart").textContent = timer.left > 0 && timer.left < chosenMins() * 60 ? "Carry on" : "Start"; }
function resetTimer() {
  clearInterval(timer.id); timer.running = false; timer.left = chosenMins() * 60;
  $("#clock").textContent = fmt(timer.left); $("#clock").classList.remove("done");
  $("#timerMsg").textContent = ""; $("#tStart").textContent = "Start";
}

// ---------- Toast ----------
let toastId = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastId); toastId = setTimeout(() => t.classList.remove("show"), 2200); }

// ---------- Wire up ----------
THEMES.forEach((t) => { const o = document.createElement("option"); o.value = t.id; o.textContent = t.name; $("#themePick").appendChild(o); });

$("#surprise").addEventListener("click", () => {
  const b = $("#surprise"); b.classList.remove("rolling"); void b.offsetWidth; b.classList.add("rolling");
  showIdea(makeIdea(), true);
  $("#ideaCard").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
});
$("#swapTwist").addEventListener("click", () => { if (!current) return; showIdea(Object.assign({}, current, { twist: pick(TWISTS, current.twist) }), true); });
$("#saveIdea").addEventListener("click", () => {
  if (!current) return;
  if (isSaved(current)) { state.saved = state.saved.filter((s) => ideaKey(s) !== ideaKey(current)); toast("Removed from saved."); }
  else { state.saved.unshift(Object.assign({}, current)); toast("Saved! Find it in Saved."); }
  store(); updateSaveBtn(); renderSaved();
});
$("#timeIdea").addEventListener("click", () => { $("#timerFor").textContent = current ? "Building: " + current.build + "." : "Pick a time and start building."; go("timer"); });

$("#savedList").addEventListener("click", (e) => {
  const o = e.target.closest("[data-open]"), d = e.target.closest("[data-del]");
  if (o) { showIdea(state.saved[+o.dataset.open], false); go("idea"); }
  if (d) { const i = state.saved[+d.dataset.del]; if (confirm("Delete \"" + i.build + "\"?")) { state.saved.splice(+d.dataset.del, 1); store(); renderSaved(); updateSaveBtn(); toast("Deleted."); } }
});
$("#clearSaved").addEventListener("click", () => {
  if (!state.saved.length) return toast("Nothing saved yet.");
  if (confirm("Delete all saved ideas?")) { state.saved = []; store(); renderSaved(); updateSaveBtn(); toast("All deleted."); }
});

document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => go(t.dataset.view)));
document.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"); if (g) go(g.dataset.go); });

$("#tStart").addEventListener("click", () => {
  if (timer.running) { stopTimer(); $("#tStart").textContent = "Carry on"; return; }
  if (timer.left === 0) resetTimer();
  $("#clock").classList.remove("done"); $("#timerMsg").textContent = "";
  timer.end = Date.now() + timer.left * 1000; timer.running = true; $("#tStart").textContent = "Pause";
  timer.id = setInterval(tick, 250); tick();
});
$("#tReset").addEventListener("click", resetTimer);
document.querySelectorAll('input[name="mins"]').forEach((r) => r.addEventListener("change", resetTimer));

function applySize() { document.documentElement.classList.toggle("big", !!state.big); $("#textSize").setAttribute("aria-pressed", state.big ? "true" : "false"); }
$("#textSize").addEventListener("click", () => { state.big = !state.big; store(); applySize(); toast(state.big ? "Bigger words on." : "Normal size words."); });

applySize(); renderSaved(); resetTimer();
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

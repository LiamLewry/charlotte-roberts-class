// Random Build Ideas - AFTER version. All ideas are our own. Data stays on this device.
"use strict";

// ---------- Brick colours: [fill, plain name] ----------
const COLOURS = {
  red: ["#c4161c", "red"], blue: ["#0057a8", "blue"], yellow: ["#ffd500", "yellow"], green: ["#1d7a35", "green"],
  white: ["#ffffff", "white"], black: ["#1b1b1b", "black"], grey: ["#8f8f8f", "grey"], brown: ["#7a4a1f", "brown"],
  orange: ["#f07c00", "orange"], tan: ["#d9a05b", "light brown"], pink: ["#ef6fa8", "pink"], lightblue: ["#7cc8ec", "light blue"]
};

const THEMES = {
  food: ["Food", "food"], space: ["Space", "space"], animals: ["Animals", "animals"], vehicles: ["Vehicles", "car"],
  castle: ["Castle", "castle"], sea: ["Under the sea", "ocean"], fantasy: ["Fantasy", "fantasy"], city: ["City", "house"]
};
const LEVEL_NAMES = { easy: "Easy", medium: "Medium", hard: "Hard" };

// ---------- Idea bank (add more here) ----------
// Every build is one brick thick, so it stands up like a picture.
// A brick is [x, y, studs long, colour]. y = 0 is the bottom row.
const IDEAS = [
  // ---- Round 2 (11 Nov 2026): Jude's easy starters for Cars, Towers and Houses ----
  { id: "racecar", name: "a racing car", theme: "vehicles", level: "easy", cat: "cars", steps: [
    { t: "Put down two black wheels, far apart.", b: [[1, 0, 2, "black"], [7, 0, 2, "black"]] },
    { t: "Lay a long red brick on the wheels.", b: [[0, 1, 10, "red"]] },
    { t: "Add a white number patch, a blue window and a red nose.", b: [[0, 2, 2, "red"], [2, 2, 2, "white"], [4, 2, 2, "lightblue"], [6, 2, 4, "red"]] },
    { t: "Add a black post and a yellow spoiler at the back. Zoom!", b: [[0, 3, 1, "black"], [0, 4, 3, "yellow"]] }] },
  { id: "talltower", name: "a tall tower", theme: "city", level: "easy", cat: "towers", steps: [
    { t: "Start with a blue brick at the bottom.", b: [[2, 0, 4, "blue"]] },
    { t: "Add a red brick, then a yellow one.", b: [[2, 1, 4, "red"], [2, 2, 4, "yellow"]] },
    { t: "Add green, then blue. It's getting tall!", b: [[2, 3, 4, "green"], [2, 4, 4, "blue"]] },
    { t: "Add red, then a small yellow top.", b: [[2, 5, 4, "red"], [3, 6, 2, "yellow"]] },
    { t: "Add a flag on top. You did it!", b: [[3, 7, 1, "black"], [3, 8, 1, "black"], [4, 8, 1, "red"]] }] },
  { id: "smallhouse", name: "a small house", theme: "city", level: "easy", cat: "houses", steps: [
    { t: "Yellow walls with a brown door in the middle.", b: [[1, 0, 2, "yellow"], [3, 0, 2, "brown"], [5, 0, 2, "yellow"]] },
    { t: "Add two blue windows next to the door.", b: [[1, 1, 1, "yellow"], [2, 1, 1, "lightblue"], [3, 1, 2, "brown"], [5, 1, 1, "lightblue"], [6, 1, 1, "yellow"]] },
    { t: "Close the top with one long brick.", b: [[1, 2, 6, "yellow"]] },
    { t: "Build a red roof. Each row is smaller.", b: [[0, 3, 8, "red"], [1, 4, 6, "red"], [2, 5, 4, "red"], [3, 6, 2, "red"]] }] },
  { id: "burger", name: "a burger", theme: "food", level: "easy", steps: [
    { t: "Lay a long light brown brick. This is the bottom bun.", b: [[2, 0, 6, "tan"]] },
    { t: "Add the brown burger. Then the yellow cheese on top, a bit wider.", b: [[2, 1, 6, "brown"], [1, 2, 8, "yellow"]] },
    { t: "Add green lettuce, then a red tomato.", b: [[2, 3, 6, "green"], [2, 4, 6, "red"]] },
    { t: "Finish with the top bun: one long brick, then a short one.", b: [[2, 5, 6, "tan"], [3, 6, 4, "tan"]] }] },
  { id: "icecream", name: "an ice cream", theme: "food", level: "easy", steps: [
    { t: "Build the cone: a small brick, then a wider one on top.", b: [[4, 0, 2, "tan"], [3, 1, 4, "tan"]] },
    { t: "Add a big pink scoop: two long bricks.", b: [[2, 2, 6, "pink"], [2, 3, 6, "pink"]] },
    { t: "Add a white scoop on top.", b: [[3, 4, 4, "white"]] },
    { t: "Put a red cherry on the very top.", b: [[4, 5, 2, "red"]] }] },
  { id: "rocket", name: "a small rocket", theme: "space", level: "easy", steps: [
    { t: "Start with the flame: a small orange brick.", b: [[4, 0, 2, "orange"]] },
    { t: "Add the red fins and the white body.", b: [[2, 1, 6, "red"], [2, 2, 1, "red"], [3, 2, 4, "white"], [7, 2, 1, "red"]] },
    { t: "Add a light blue window in the middle.", b: [[3, 3, 1, "white"], [4, 3, 2, "lightblue"], [6, 3, 1, "white"], [3, 4, 4, "white"]] },
    { t: "Put the red nose on top. Ready for take off!", b: [[3, 5, 4, "red"], [4, 6, 2, "red"]] }] },
  { id: "duck", name: "a duck", theme: "animals", level: "easy", steps: [
    { t: "Put down two orange feet, with a gap between them.", b: [[2, 0, 1, "orange"], [5, 0, 1, "orange"]] },
    { t: "Build the yellow body: two long bricks.", b: [[1, 1, 6, "yellow"], [1, 2, 6, "yellow"]] },
    { t: "Add the head on the right. Use a black brick for the eye.", b: [[4, 3, 2, "yellow"], [4, 4, 1, "yellow"], [5, 4, 1, "black"]] },
    { t: "Add an orange beak. Quack!", b: [[6, 3, 2, "orange"]] }] },
  { id: "gokart", name: "a go-kart", theme: "vehicles", level: "easy", cat: "cars", steps: [
    { t: "Put down two black wheels.", b: [[1, 0, 2, "black"], [6, 0, 2, "black"]] },
    { t: "Lay a long red brick on the wheels.", b: [[0, 1, 8, "red"]] },
    { t: "Add a blue seat and a steering wheel.", b: [[2, 2, 2, "blue"], [2, 3, 1, "blue"], [5, 2, 1, "grey"], [5, 3, 2, "black"]] },
    { t: "Add a red spoiler at the back to go fast.", b: [[0, 2, 1, "grey"], [0, 3, 2, "red"]] }] },
  { id: "tower", name: "a castle tower", theme: "castle", level: "medium", cat: "towers", steps: [
    { t: "Make the bottom row: grey, a brown door, grey.", b: [[1, 0, 2, "grey"], [3, 0, 2, "brown"], [5, 0, 2, "grey"]] },
    { t: "Do the same again, so the door is tall.", b: [[1, 1, 2, "grey"], [3, 1, 2, "brown"], [5, 1, 2, "grey"]] },
    { t: "Close the top of the door. Then add a black window.", b: [[1, 2, 3, "grey"], [4, 2, 3, "grey"], [1, 3, 2, "grey"], [3, 3, 2, "black"], [5, 3, 2, "grey"]] },
    { t: "Add a long brick, then the bumpy top with gaps.", b: [[1, 4, 6, "grey"], [1, 5, 1, "grey"], [3, 5, 2, "grey"], [6, 5, 1, "grey"]] },
    { t: "Add a flag pole and a red flag.", b: [[4, 6, 1, "brown"], [5, 6, 2, "red"], [4, 7, 1, "brown"]] }] },
  { id: "fish", name: "a fish in the sea", theme: "sea", level: "medium", steps: [
    { t: "Make the sandy sea floor with two light brown bricks.", b: [[0, 0, 4, "tan"], [4, 0, 6, "tan"]] },
    { t: "Grow green seaweed, and a light blue pole to hold the fish.", b: [[1, 1, 1, "green"], [1, 2, 1, "green"], [1, 3, 1, "green"], [8, 1, 1, "green"], [8, 2, 1, "green"], [4, 1, 1, "lightblue"], [4, 2, 1, "lightblue"]] },
    { t: "Build the orange fish body. Use a black brick for the eye.", b: [[2, 3, 4, "orange"], [1, 4, 1, "orange"], [2, 4, 1, "black"], [3, 4, 4, "orange"], [2, 5, 4, "orange"]] },
    { t: "Add a yellow tail at the back.", b: [[6, 3, 2, "yellow"], [6, 5, 2, "yellow"]] }] },
  { id: "robot", name: "a space robot", theme: "space", level: "medium", steps: [
    { t: "Build grey feet and blue legs.", b: [[1, 0, 2, "grey"], [5, 0, 2, "grey"], [1, 1, 2, "blue"], [5, 1, 2, "blue"]] },
    { t: "Build the body. Put a yellow button in the middle.", b: [[1, 2, 6, "blue"], [1, 3, 2, "blue"], [3, 3, 2, "yellow"], [5, 3, 2, "blue"], [0, 4, 8, "blue"]] },
    { t: "Add grey arms. They hang under the wide brick.", b: [[0, 3, 1, "grey"], [7, 3, 1, "grey"], [0, 2, 1, "grey"], [7, 2, 1, "grey"]] },
    { t: "Build the head with two light blue eyes.", b: [[2, 5, 4, "grey"], [2, 6, 1, "grey"], [3, 6, 1, "lightblue"], [4, 6, 1, "lightblue"], [5, 6, 1, "grey"], [2, 7, 4, "grey"]] },
    { t: "Add a red light on top. Beep beep!", b: [[4, 8, 1, "red"]] }] },
  { id: "mushroom", name: "a fairy mushroom house", theme: "fantasy", level: "medium", cat: "houses", steps: [
    { t: "Build white walls with a brown door.", b: [[3, 0, 1, "white"], [4, 0, 2, "brown"], [6, 0, 1, "white"], [3, 1, 1, "white"], [4, 1, 2, "brown"], [6, 1, 1, "white"]] },
    { t: "Close the top with a white brick.", b: [[3, 2, 4, "white"]] },
    { t: "Build the big red roof. Add white spots.", b: [[1, 3, 8, "red"], [2, 4, 1, "red"], [3, 4, 1, "white"], [4, 4, 2, "red"], [6, 4, 1, "white"], [7, 4, 1, "red"], [3, 5, 4, "red"]] },
    { t: "Put a little yellow top on. Magic!", b: [[4, 6, 2, "yellow"]] }] },
  { id: "house", name: "a two-floor house", theme: "city", level: "hard", cat: "houses", steps: [
    { t: "Ground floor: red walls with a brown door.", b: [[0, 0, 3, "red"], [3, 0, 2, "brown"], [5, 0, 3, "red"]] },
    { t: "Add two light blue windows. Then close the top.", b: [[0, 1, 1, "red"], [1, 1, 2, "lightblue"], [3, 1, 2, "brown"], [5, 1, 2, "lightblue"], [7, 1, 1, "red"], [0, 2, 4, "red"], [4, 2, 4, "red"]] },
    { t: "Upstairs: white walls with two more windows.", b: [[0, 3, 2, "white"], [2, 3, 4, "white"], [6, 3, 2, "white"], [0, 4, 1, "white"], [1, 4, 2, "lightblue"], [3, 4, 2, "white"], [5, 4, 2, "lightblue"], [7, 4, 1, "white"]] },
    { t: "Lay a long white brick across the top.", b: [[0, 5, 8, "white"]] },
    { t: "Build the blue roof. Each row is smaller.", b: [[1, 6, 6, "blue"], [2, 7, 4, "blue"], [3, 8, 2, "blue"]] },
    { t: "Add a grey chimney.", b: [[6, 7, 1, "grey"], [6, 8, 1, "grey"]] }] },
  { id: "firetruck", name: "a fire truck", theme: "vehicles", level: "hard", cat: "cars", steps: [
    { t: "Put down three black wheels.", b: [[1, 0, 2, "black"], [4, 0, 2, "black"], [9, 0, 2, "black"]] },
    { t: "Lay two long grey bricks on the wheels.", b: [[0, 1, 6, "grey"], [6, 1, 6, "grey"]] },
    { t: "Add two red bricks for the bottom of the truck.", b: [[0, 2, 8, "red"], [8, 2, 4, "red"]] },
    { t: "Add a grey box for the hoses and a window for the driver.", b: [[0, 3, 2, "red"], [2, 3, 4, "grey"], [6, 3, 2, "red"], [8, 3, 1, "red"], [9, 3, 2, "lightblue"], [11, 3, 1, "red"]] },
    { t: "Close the top with two red bricks.", b: [[0, 4, 8, "red"], [8, 4, 4, "red"]] },
    { t: "Add a long white ladder and the red roof.", b: [[0, 5, 8, "white"], [8, 5, 4, "red"]] },
    { t: "Add a yellow hose reel and blue lights. Nee naw!", b: [[2, 6, 2, "yellow"], [9, 6, 2, "blue"]] }] },
  { id: "gate", name: "a castle gate with two towers", theme: "castle", level: "hard", cat: "towers", steps: [
    { t: "Build the bottom of the two towers, far apart.", b: [[0, 0, 3, "grey"], [9, 0, 3, "grey"], [0, 1, 3, "grey"], [9, 1, 3, "grey"]] },
    { t: "Build a brown gate in the middle.", b: [[3, 0, 1, "grey"], [4, 0, 4, "brown"], [8, 0, 1, "grey"], [3, 1, 1, "grey"], [4, 1, 4, "brown"], [8, 1, 1, "grey"]] },
    { t: "Join it all with three long bricks.", b: [[0, 2, 4, "grey"], [4, 2, 4, "grey"], [8, 2, 4, "grey"]] },
    { t: "Make the towers taller, with black windows.", b: [[0, 3, 1, "grey"], [1, 3, 1, "black"], [2, 3, 1, "grey"], [3, 3, 6, "grey"], [9, 3, 1, "grey"], [10, 3, 1, "black"], [11, 3, 1, "grey"], [0, 4, 3, "grey"], [9, 4, 3, "grey"]] },
    { t: "Add the bumpy tops, with gaps.", b: [[3, 4, 1, "grey"], [5, 4, 2, "grey"], [8, 4, 1, "grey"], [0, 5, 1, "grey"], [2, 5, 1, "grey"], [9, 5, 1, "grey"], [11, 5, 1, "grey"]] },
    { t: "Add two flag poles and two flags.", b: [[1, 5, 1, "brown"], [10, 5, 1, "brown"], [1, 6, 1, "brown"], [10, 6, 1, "brown"], [2, 6, 1, "red"], [11, 6, 1, "blue"]] }] }
];

const TWISTS = [
  "Use only 3 colours.", "Make it tiny. It must fit in your hand.", "Make it as tall as you can.", "Add a secret door.",
  "Give it a face.", "Use no red bricks.", "Make one part move.", "Build the first 5 bricks with your eyes shut!",
  "Add a minifigure who lives there.", "Make it look very old.", "Make it the wrong colour on purpose.", "Make it from the future.",
  "Use one colour only.", "Add a pet.", "Build it with a friend. Take turns with each brick.", "Make it twice as big."
];

const SHOP_BASE = "https://www.lego.com/en-gb/search?q=";
const KEY = "lego-ideas-after-v1";

// ---------- Helpers ----------
const $ = (s) => document.querySelector(s);
const allBricks = (idea) => idea.steps.flatMap((s) => s.b);
const byId = (id) => IDEAS.find((i) => i.id === id);
const pick = (arr, not) => { if (arr.length < 2) return arr[0]; let x; do { x = arr[Math.floor(Math.random() * arr.length)]; } while (x === not); return x; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {} };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Group bricks by colour + length, for the "Bricks you need" list.
function groupBricks(bricks) {
  const m = new Map();
  bricks.forEach(([, , w, c]) => { const k = c + "|" + w; m.set(k, (m.get(k) || 0) + 1); });
  return [...m].map(([k, n]) => { const [c, w] = k.split("|"); return { c, w: +w, n }; })
    .sort((a, b) => a.c.localeCompare(b.c) || b.w - a.w);
}
const groupText = (g) => `${g.n} × ${COLOURS[g.c][1]}, ${g.w} stud${g.w > 1 ? "s" : ""} long`;

// ---------- State ----------
let st = load();
let cur = null;    // the idea on screen
let step = 0;      // build step (0-based). step === steps.length means "finished"
let twist = pick(TWISTS);
let timer = { end: 0, left: 10 * 60, running: false, id: 0 };

function load() {
  const base = { saved: [], built: {}, big: false, seen: false, ticks: {}, parts: [], pile: null, scans: { day: "", n: 0 } }; // ticks: { ideaId: ["colour|studs", ...] }
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.saved)) { const o = Object.assign(base, s); if (!o.ticks || typeof o.ticks !== "object") o.ticks = {}; if (!Array.isArray(o.parts)) o.parts = []; if (!o.scans || typeof o.scans !== "object") o.scans = { day: "", n: 0 }; return o; } } catch (e) {}
  return base;
}
function store() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { toast("Could not save on this device."); } }

// ---------- Picture of a build (SVG) ----------
// mode "all" = whole build. mode "build" = bricks before this step faded, this step bold, later steps dashed.
const NS = "http://www.w3.org/2000/svg";
function picture(idea, mode, upto) {
  const U = 26, R = 28, P = 8;
  const bricks = idea.steps.flatMap((s, i) => s.b.map((b) => b.concat(i))).sort((a, z) => a[1] - z[1]);
  const W = Math.max(...bricks.map((b) => b[0] + b[2])), H = Math.max(...bricks.map((b) => b[1])) + 1;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W * U + P * 2} ${H * R + P * 2}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", mode === "all"
    ? "Picture of " + idea.name + " made from " + bricks.length + " bricks."
    : "Picture of step " + (upto + 1) + ". New bricks have a thick line. Faded bricks are done. Dashed bricks come later.");
  // draw "todo" bricks first so solid bricks sit on top of them
  const order = mode === "build" ? bricks.filter((b) => b[4] > upto).concat(bricks.filter((b) => b[4] <= upto)) : bricks;
  order.forEach(([x, y, w, c, si]) => {
    const g = document.createElementNS(NS, "g");
    const kind = mode === "all" ? "full" : si < upto ? "done" : si === upto ? "new" : "todo";
    g.setAttribute("class", "b " + kind);
    const top = P + 6 + (H - 1 - y) * R;
    for (let k = 0; k < w; k++) {
      const s = document.createElementNS(NS, "rect");
      s.setAttribute("x", P + (x + k) * U + U / 2 - 6); s.setAttribute("y", top - 6);
      s.setAttribute("width", 12); s.setAttribute("height", 6); s.setAttribute("rx", 1.5);
      s.setAttribute("fill", COLOURS[c][0]); g.appendChild(s);
    }
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("x", P + x * U + 1); r.setAttribute("y", top); r.setAttribute("width", w * U - 2); r.setAttribute("height", R - 2);
    r.setAttribute("rx", 3); r.setAttribute("fill", COLOURS[c][0]); g.appendChild(r);
    svg.appendChild(g);
  });
  return svg;
}

function swatch(c) { const s = document.createElement("span"); s.className = "sw"; s.style.background = COLOURS[c][0]; s.setAttribute("aria-hidden", "true"); return s; }

// ---------- Ideas screen ----------
function newIdea() {
  const level = document.querySelector('input[name="level"]:checked').value;
  const pool = IDEAS.filter((i) => level === "any" || i.level === level);
  return pick(pool, cur);
}

function showIdea(idea, animate) {
  cur = idea; step = 0;
  $("#iTheme").textContent = THEMES[idea.theme][0];
  $("#iLevel").textContent = LEVEL_NAMES[idea.level];
  $("#iCount").textContent = allBricks(idea).length + " bricks · " + idea.steps.length + " steps";
  $("#iName").textContent = "Build " + idea.name + "!";
  $("#iPic").replaceChildren(picture(idea, "all"));

  const list = $("#iBricks"); list.replaceChildren();
  const have = st.ticks[idea.id] || [];
  groupBricks(allBricks(idea)).forEach((g, n) => {
    const li = document.createElement("li"), lab = document.createElement("label"), box = document.createElement("input"), txt = document.createElement("span");
    box.type = "checkbox"; box.id = "brick" + n; box.value = g.c + "|" + g.w; box.checked = have.includes(box.value);
    lab.htmlFor = box.id; txt.textContent = groupText(g);
    lab.append(box, swatch(g.c), txt); li.appendChild(lab); list.appendChild(li);
  });
  updateTicks();

  const steps = $("#iSteps"); steps.replaceChildren();
  idea.steps.forEach((s) => { const li = document.createElement("li"); li.textContent = s.t; steps.appendChild(li); });

  $("#shopLink").href = SHOP_BASE + encodeURIComponent(THEMES[idea.theme][1]);
  $("#shopText").textContent = "Buy " + THEMES[idea.theme][0].toLowerCase() + " bricks";
  $("#ideaEmpty").hidden = true;
  const card = $("#ideaCard"); card.hidden = false;
  if (animate) { card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop"); }
  updateSave(); renderBuild(); renderChallenge();
}

function updateSave() {
  const on = !!cur && st.saved.includes(cur.id), b = $("#saveIdea");
  b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "Saved ✓" : "Save";
}

// ---------- Build screen ----------
function renderBuild() {
  const has = !!cur, finished = has && step >= cur.steps.length;
  $("#buildEmpty").hidden = has;
  $("#buildBox").hidden = !has || finished;
  $("#buildDone").hidden = !finished;
  if (!has) return;
  if (finished) {
    $("#doneText").textContent = "You made " + cur.name + ".";
    return;
  }
  const n = cur.steps.length, s = cur.steps[step];
  $("#bName").textContent = cap(cur.name);
  $("#bStepNo").textContent = "Step " + (step + 1) + " of " + n;
  const bar = $("#bBar"); bar.setAttribute("aria-valuemax", n); bar.setAttribute("aria-valuenow", step + 1);
  bar.setAttribute("aria-valuetext", "Step " + (step + 1) + " of " + n); bar.firstElementChild.style.width = ((step + 1) / n * 100) + "%";
  $("#bPic").replaceChildren(picture(cur, "build", step));
  $("#bText").textContent = s.t;
  const list = $("#bBricks"); list.replaceChildren();
  groupBricks(s.b).forEach((g) => { const li = document.createElement("li"), t = document.createElement("span"); t.textContent = groupText(g); li.append(swatch(g.c), t); list.appendChild(li); });
  $("#bBack").disabled = step === 0;
  $("#bNext").textContent = step === n - 1 ? "Finish ★" : "Next Step →";
}

// ---------- Challenge screen ----------
function renderChallenge() {
  $("#chalFor").textContent = cur ? "Build " + cur.name : "Build anything you like";
  $("#chalTwist").textContent = twist;
}
const fmt = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
const chosenMins = () => +document.querySelector('input[name="mins"]:checked').value;
function tick() {
  timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000));
  $("#clock").textContent = fmt(timer.left);
  if (timer.left === 0) {
    clearInterval(timer.id); timer.running = false; $("#tStart").textContent = "Start";
    $("#clock").classList.add("done"); $("#timerMsg").textContent = "Time is up! Great building!";
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  }
}
function resetTimer() {
  clearInterval(timer.id); timer.running = false; timer.left = chosenMins() * 60;
  $("#clock").textContent = fmt(timer.left); $("#clock").classList.remove("done");
  $("#timerMsg").textContent = ""; $("#tStart").textContent = "Start";
}

// ---------- My builds ----------
function renderMine() {
  const ids = st.saved.concat(Object.keys(st.built).filter((id) => !st.saved.includes(id))).filter(byId);
  const list = $("#mineList"); list.replaceChildren();
  ids.forEach((id) => {
    const idea = byId(id), times = st.built[id] || 0, li = document.createElement("li");
    li.innerHTML = `<div class="row"><div class="thumb"></div><div><h3></h3><p class="tags"><span class="tag theme"></span><span class="tag"></span></p></div></div>
      <p class="${times ? "stars" : "not-yet"}"></p>
      <p class="have-line"></p>
      <div class="actions"><button class="btn blue" type="button" data-open="${id}">Open</button><button class="btn red" type="button" data-build="${id}">Build</button><button class="btn plain" type="button" data-del="${id}">Remove</button></div>`;
    li.querySelector(".thumb").appendChild(picture(idea, "all"));
    li.querySelector("h3").textContent = cap(idea.name);
    li.querySelector(".theme").textContent = THEMES[idea.theme][0];
    li.querySelector(".tag:not(.theme)").textContent = LEVEL_NAMES[idea.level];
    const [got, all] = tickCount(idea);
    li.querySelector(".have-line").textContent = "Bricks you have: " + got + " of " + all + " kinds";
    li.querySelector(".stars, .not-yet").textContent = times ? "★ Built " + (times === 1 ? "once" : times + " times") : "Not built yet";
    li.querySelector("[data-open]").setAttribute("aria-label", "Open " + idea.name);
    li.querySelector("[data-build]").setAttribute("aria-label", "Build " + idea.name);
    li.querySelector("[data-del]").setAttribute("aria-label", "Remove " + idea.name);
    list.appendChild(li);
  });
  const builtTotal = Object.values(st.built).reduce((a, b) => a + b, 0);
  $("#mineSummary").textContent = ids.length ? "You have finished " + builtTotal + " build" + (builtTotal === 1 ? "" : "s") + "." : "";
  $("#mineEmpty").hidden = ids.length > 0;
  const c = $("#mineCount"); c.hidden = !ids.length; c.textContent = ids.length;
}

// ---------- Views ----------
let here = "home", prev = "home";   // round 2: Home (Cars / Towers / Houses) is the first screen
function go(view) {
  if (view === "back") view = prev === here ? "home" : prev;
  if (view !== here) { prev = here; here = view; }
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== "view-" + view));
  if (view === "mine") renderMine();
  if (view === "scan" || view === "can" || view === "snap") renderBricks();
  if (view === "build") renderBuild();
  if (view === "challenge") renderChallenge();
  window.scrollTo(0, 0);
}

// ---------- Toast ----------
let toastId = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastId); toastId = setTimeout(() => t.classList.remove("show"), 2200); }

// ---------- Bricks: scan a piece (Brickognize), colours of a pile, what can I build ----------
// Scan a piece sends ONE photo to Brickognize (free, no key, CORS open). Photo your pile NEVER leaves the phone.
const BRICKOGNIZE = "https://api.brickognize.com/predict/parts/";
const DAILY_SCANS = 30;   // be kind to a free service: 30 piece scans per day on this device
const today = () => new Date().toISOString().slice(0, 10);
let scan = null;          // { items: [...], pick: 0 }

// Make a smaller JPEG (this also drops the photo's hidden location data).
async function smallImage(file, max, quality) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch (e) {
    src = await new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
  }
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight, k = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, "image/jpeg", quality));
}

// ----- Scan a piece -----
async function scanPhoto(file) {
  const msg = $("#scanMsg"); $("#scanResult").hidden = true; scan = null;
  if (!file) return;
  if (st.scans.day !== today()) st.scans = { day: today(), n: 0 };
  if (st.scans.n >= DAILY_SCANS) { msg.textContent = "That's " + DAILY_SCANS + " scans today. Try again tomorrow."; return; }
  msg.textContent = "Sending to Brickognize…";
  try {
    const blob = (await smallImage(file, 800, 0.85)) || file, fd = new FormData();
    fd.append("query_image", blob, "piece.jpg");
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 30000);
    let r; try { r = await fetch(BRICKOGNIZE + "?top_k_items=5&min_similarity_items=0.3", { method: "POST", body: fd, signal: ac.signal }); } finally { clearTimeout(t); }
    st.scans.n++; store();
    if (r.status === 429) { msg.textContent = "Too busy. Wait a minute, then try again."; return; }
    if (!r.ok) { msg.textContent = "Could not read that photo (error " + r.status + "). Try again."; return; }
    const data = await r.json(), items = (data.items || []).filter((x) => x && x.name).sort((a, b) => b.score - a.score);
    if (!items.length) { msg.textContent = "No piece found. Try one piece, close up, on a plain table."; return; }
    scan = { items: items.slice(0, 5), pick: 0 }; msg.textContent = ""; showScan();
  } catch (e) {
    msg.textContent = "Could not connect. Check your internet and try again.";
  }
}
const sure = (s) => (s >= 0.8 ? "Very likely" : s >= 0.5 ? "Probably" : "Not sure");
function showScan() {
  const it = scan.items[scan.pick];
  $("#scanResult").hidden = false;
  const img = $("#scanImg"); img.src = it.img_url || ""; img.alt = "Picture of " + it.name;
  $("#scanName").textContent = it.name;
  $("#scanConf").textContent = sure(it.score) + " · " + Math.round(it.score * 100) + "% sure";
  $("#scanId").textContent = "Part " + it.id;
  const w = $("#scanWarn"); w.hidden = it.score >= 0.5;
  w.textContent = "Not sure. Try a closer photo, or pick another.";
  const alts = scan.items.map((x, i) => [x, i]).filter(([, i]) => i !== scan.pick);
  $("#scanAlts").hidden = !alts.length;
  const box = $("#altList"); box.replaceChildren();
  alts.forEach(([x, i]) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "alt"; b.dataset.alt = i;
    const im = document.createElement("img"); im.alt = ""; im.width = 44; im.height = 44; im.src = x.img_url || "";
    const t = document.createElement("span"); t.textContent = x.name + " · " + Math.round(x.score * 100) + "%";
    b.append(im, t); box.appendChild(b);
  });
  $("#scanQty").value = 1;
}
function colourSelect(sel, value) {
  sel.replaceChildren();
  const o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Not sure"; sel.appendChild(o0);
  Object.keys(COLOURS).forEach((k) => { const o = document.createElement("option"); o.value = k; o.textContent = cap(COLOURS[k][1]); sel.appendChild(o); });
  sel.value = value || "";
}
const clampQty = (v) => Math.min(999, Math.max(1, Math.round(+v) || 1));
function addPart() {
  if (!scan) return;
  const it = scan.items[scan.pick], colour = $("#scanColour").value, qty = clampQty($("#scanQty").value);
  const same = st.parts.find((p) => p.id === it.id && p.colour === colour);
  if (same) same.qty = Math.min(999, same.qty + qty);
  else st.parts.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: it.id, name: it.name, img: it.img_url || "", colour, qty });
  store(); scan = null; $("#scanResult").hidden = true;
  $("#scanMsg").textContent = "Added!";
  toast("Added."); buzz(); renderParts(); renderCan();
  $("#listTitle").scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
}

// "Brick 2 x 4" counts as a 4-stud brick. Only bricks, plates and tiles are matched to builds.
function studLen(name) {
  const m = /^(brick|plate|tile)\b.*?(\d+)\s*x\s*(\d+)/i.exec(name || "");
  return m ? Math.max(+m[2], +m[3]) : 0;
}

// ----- My bricks list (editable) -----
function renderParts() {
  const list = $("#partsList"); list.replaceChildren();
  st.parts.forEach((p) => {
    const li = document.createElement("li"); li.dataset.uid = p.uid;
    const top = document.createElement("div"); top.className = "p-top";
    const im = document.createElement("img"); im.alt = ""; im.width = 56; im.height = 56; im.src = p.img || ""; im.className = "p-img";
    const tx = document.createElement("div"), nm = document.createElement("strong"), sub = document.createElement("span");
    nm.textContent = p.name; sub.className = "hint"; sub.textContent = studLen(p.name) ? studLen(p.name) + " studs long" : "Not used for ideas";
    tx.append(nm, document.createElement("br"), sub); top.append(im, tx);
    const row = document.createElement("div"); row.className = "p-row";
    const cl = document.createElement("label"), cs = document.createElement("select"), n = p.name;
    cs.className = "sel p-col"; cs.id = "pc-" + p.uid; cl.htmlFor = cs.id; cl.className = "sr-only"; cl.textContent = "Colour of " + n; colourSelect(cs, p.colour);
    const q = document.createElement("div"); q.className = "qty";
    const mi = document.createElement("button"), pl = document.createElement("button"), nu = document.createElement("input"), nl = document.createElement("label");
    mi.type = pl.type = "button"; mi.className = pl.className = "qbtn"; mi.dataset.q = "-1"; pl.dataset.q = "1";
    mi.textContent = "−"; pl.textContent = "+"; mi.setAttribute("aria-label", "One less " + n); pl.setAttribute("aria-label", "One more " + n);
    nu.type = "number"; nu.className = "qnum p-qty"; nu.min = 1; nu.max = 999; nu.value = p.qty; nu.inputMode = "numeric"; nu.id = "pq-" + p.uid;
    nl.htmlFor = nu.id; nl.className = "sr-only"; nl.textContent = "How many " + n;
    q.append(mi, nl, nu, pl);
    const del = document.createElement("button"); del.type = "button"; del.className = "btn plain p-del"; del.textContent = "Remove"; del.setAttribute("aria-label", "Take " + n + " off the list");
    row.append(cl, cs, q, del); li.append(top, row); list.appendChild(li);
  });
  const c = $("#partsCount"), tot = st.parts.reduce((a, p) => a + p.qty, 0);
  c.hidden = !st.parts.length; c.textContent = tot;
  $("#partsEmpty").hidden = st.parts.length > 0;
}
function editPart(uid, patch) {
  const p = st.parts.find((x) => x.uid === uid); if (!p) return;
  Object.assign(p, patch); store();
  $("#partsCount").textContent = st.parts.reduce((a, x) => a + x.qty, 0);
  renderCan();
}

// ----- Photo your pile: colours only, on this device -----
// Rough colour guess for one pixel (0-255 each).
function nameColour(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, s = mx ? (mx - mn) / mx : 0;
  let h = 0;
  if (mx !== mn) { const d = mx - mn; h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  if (v < 0.2) return "black";
  if (s < 0.2) return v > 0.8 ? "white" : "grey";
  if (h < 14 || h >= 340) return s < 0.5 && v > 0.75 ? "pink" : v < 0.45 ? "brown" : "red";
  if (h < 40) return v < 0.62 ? "brown" : s < 0.62 ? "tan" : "orange";
  if (h < 68) return s < 0.45 && v > 0.7 ? "tan" : "yellow";
  if (h < 170) return "green";
  if (h < 205) return "lightblue";
  if (h < 262) return s < 0.5 && v > 0.75 ? "lightblue" : "blue";
  if (h < 300) return "blue";
  return "pink";
}
// Look at the pixels (max 160px wide). Skip a plain background if the photo's edge is one even colour.
function pileMix(data, w, h) {
  const px = (x, y) => { const i = (y * w + x) * 4; return [data[i], data[i + 1], data[i + 2], data[i + 3]]; };
  const edge = Math.max(2, Math.round(Math.min(w, h) * 0.06)), ring = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < edge || y < edge || x >= w - edge || y >= h - edge) ring.push(px(x, y));
  const med = [0, 1, 2].map((k) => ring.map((p) => p[k]).sort((a, b) => a - b)[ring.length >> 1]);
  const far = (p) => Math.hypot(p[0] - med[0], p[1] - med[1], p[2] - med[2]);
  const plain = ring.filter((p) => far(p) < 55).length / ring.length > 0.6;
  const count = {}; let used = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = px(x, y); if (p[3] < 200) continue;
    if (plain && far(p) < 55) continue;
    const c = nameColour(p[0], p[1], p[2]); count[c] = (count[c] || 0) + 1; used++;
  }
  if (used < w * h * 0.03) return { used: 0, mix: [], plain };
  const mix = Object.entries(count).map(([c, n]) => ({ c, pct: Math.round(n / used * 100) })).filter((x) => x.pct >= 2).sort((a, b) => b.pct - a.pct);
  return { used, mix, plain };
}
// Read the colour mix of a photo. Everything happens on the phone. Returns { mix, plain } or null.
async function colourMix(file) {
  const blob = await smallImage(file, 160, 0.9), bmp = await createImageBitmap(blob);
  const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
  const cx = c.getContext("2d", { willReadFrequently: true }); cx.drawImage(bmp, 0, 0);
  const res = pileMix(cx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  return res.mix.length ? res : null;
}
// Only the middle 60% of the photo, as a small JPEG. This is all that can go to Brickognize.
async function centreCrop(file) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch (e) { src = await new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; }); }
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight, cw = Math.round(w0 * 0.6), ch = Math.round(h0 * 0.6);
  const k = Math.min(1, 640 / Math.max(cw, ch)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(cw * k)); c.height = Math.max(1, Math.round(ch * k));
  c.getContext("2d").drawImage(src, Math.round((w0 - cw) / 2), Math.round((h0 - ch) / 2), cw, ch, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
}
// Ask Brickognize (free, no key) to name the clearest piece. Returns { piece } or { why } in friendly words.
async function namePiece(file) {
  if (navigator.onLine === false) return { why: "No internet, so I used colours only." };
  if (st.scans.day !== today()) st.scans = { day: today(), n: 0 };
  if (st.scans.n >= DAILY_SCANS) return { why: "Piece naming is used up for today, so I used colours only." };
  try {
    const blob = await centreCrop(file), fd = new FormData();
    fd.append("query_image", blob, "piece.jpg");
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 20000);
    let r; try { r = await fetch(BRICKOGNIZE + "?top_k_items=5&min_similarity_items=0.3", { method: "POST", body: fd, signal: ac.signal }); } finally { clearTimeout(t); }
    st.scans.n++; store();
    if (!r.ok) return { why: "The piece namer is busy, so I used colours only." };
    const items = ((await r.json()).items || []).filter((x) => x && x.name).sort((a, b) => b.score - a.score);
    if (!items.length || items[0].score < 0.4) return { why: "I could not name a piece, so I used colours only." };
    const it = items[0];
    return { piece: { id: it.id, name: it.name, img: it.img_url || "", score: it.score } };
  } catch (e) { return { why: "I could not reach the piece namer, so I used colours only." }; }
}

let snap = null; // { piece } or { why } for the photo on screen
const EMOJI = { racecar: "🏎️", talltower: "🗼", smallhouse: "🏡", burger: "🍔", icecream: "🍦", rocket: "🚀", duck: "🦆", gokart: "🏎️", tower: "🏰", fish: "🐟", robot: "🤖", mushroom: "🍄", house: "🏠", firetruck: "🚒", gate: "🏯" };

// The main flow: one photo -> colour mix (on the phone) + piece name (Brickognize, optional) -> build cards.
async function snapPhoto(file) {
  const msg = $("#snapMsg"); if (!file) return;
  snap = null; $("#snapOut").hidden = true;
  msg.textContent = "Looking at your colours…";
  let res;
  try { res = await colourMix(file); } catch (e) { msg.textContent = "I could not read that photo. Try another."; return; }
  if (!res) { msg.textContent = "I could not see any bricks. Try from above, on a plain table."; return; }
  st.pile = { mix: res.mix.slice(0, 8), plain: res.plain, day: today() }; store();
  msg.textContent = "Looking for a piece…";
  snap = await namePiece(file);
  msg.textContent = "";
  renderPile(); renderSnap();
  $("#snapOutTitle").scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
  $("#snapOutTitle").focus({ preventScroll: true });
}

function renderSnap() {
  const out = $("#snapOut"), list = $("#snapList"); list.replaceChildren();
  if (!st.pile || !snap) { out.hidden = true; return; }
  out.hidden = false;
  const piece = snap.piece, parts = piece && studLen(piece.name) ? [{ name: piece.name, qty: 1, colour: "" }] : [];
  $("#snapPiece").textContent = piece ? "Clearest piece: " + piece.name + " (" + Math.round(piece.score * 100) + "% sure)" : snap.why;
  const top = st.pile.mix.slice(0, 3).map((m) => m.c);
  IDEAS.map((i) => fitFor(i, parts)).sort((a, b) => b.score - a.score || a.idea.steps.length - b.idea.steps.length).slice(0, 3).forEach((f) => {
    const id = f.idea, li = document.createElement("li");
    const head = document.createElement("h3"), emo = document.createElement("span"); emo.className = "emo"; emo.textContent = EMOJI[id.id] || "🧱"; emo.setAttribute("aria-hidden", "true");
    head.append(emo, document.createTextNode(" " + cap(id.name)));
    const tags = document.createElement("p"); tags.className = "tags";
    [LEVEL_NAMES[id.level], allBricks(id).length + " bricks", id.steps.length + " steps"].forEach((t) => { const s = document.createElement("span"); s.className = "tag"; s.textContent = t; tags.appendChild(s); });
    const mine = top.filter((c) => f.rows.some((g) => g.c === c)).map((c) => COLOURS[c][1]);
    const why = document.createElement("p"); why.className = "fit";
    why.textContent = mine.length ? "Uses your " + mine.join(" and ") : "A fun one to try";
    const pic = document.createElement("div"); pic.className = "pic small"; pic.appendChild(picture(id, "all"));
    const ph = document.createElement("h4"); ph.className = "part-label"; ph.textContent = "Parts";
    const ul = document.createElement("ul"); ul.className = "brick-list plain";
    f.rows.forEach((g) => { const b = document.createElement("li"), t = document.createElement("span"); t.textContent = groupText(g) + (g.have >= g.n ? " ✓" : ""); b.append(swatch(g.c), t); ul.appendChild(b); });
    const sh = document.createElement("h4"); sh.className = "part-label"; sh.textContent = "Easy steps";
    const ol = document.createElement("ol"); ol.className = "steps-list";
    id.steps.forEach((s) => { const x = document.createElement("li"); x.textContent = s.t; ol.appendChild(x); });
    const b2 = document.createElement("button"); b2.type = "button"; b2.className = "btn red wide"; b2.dataset.can = id.id; b2.textContent = "Build this →"; b2.setAttribute("aria-label", "Build " + id.name);
    li.append(head, tags, why, pic, ph, ul, sh, ol, b2); list.appendChild(li);
  });
}
function renderPile() {
  const box = $("#pileResult"), list = $("#pileBars"); list.replaceChildren();
  box.hidden = !st.pile || !snap;
  if (!st.pile || !snap) return;
  st.pile.mix.forEach(({ c, pct }) => {
    const li = document.createElement("li"), name = document.createElement("span"), bar = document.createElement("span"), fill = document.createElement("span"), n = document.createElement("b");
    name.className = "bar-name"; name.append(swatch(c), document.createTextNode(cap(COLOURS[c][1])));
    bar.className = "bar-track"; fill.className = "bar-fill"; fill.style.width = pct + "%"; fill.style.background = COLOURS[c][0]; bar.appendChild(fill);
    n.textContent = "about " + pct + "%";
    li.append(name, bar, n); list.appendChild(li);
  });
}

// ----- What can I build? -----
function fitFor(idea, parts = st.parts) {
  const need = groupBricks(allBricks(idea)), total = need.reduce((a, g) => a + g.n, 0);
  const rows = need.map((g) => {
    const have = parts.filter((p) => studLen(p.name) === g.w && (!p.colour || p.colour === g.c)).reduce((a, p) => a + p.qty, 0);
    return { ...g, have: Math.min(have, g.n) };
  });
  const got = rows.reduce((a, g) => a + g.have, 0);
  let colourPct = null;
  if (st.pile) {
    const share = {}, studs = need.reduce((a, g) => a + g.n * g.w, 0);
    need.forEach((g) => { share[g.c] = (share[g.c] || 0) + g.n * g.w / studs * 100; });
    colourPct = Math.round(Object.keys(share).reduce((a, c) => a + Math.min(share[c], (st.pile.mix.find((m) => m.c === c) || { pct: 0 }).pct), 0));
  }
  const pParts = parts.length ? got / total : null, pCol = colourPct === null ? null : colourPct / 100;
  const score = pParts !== null && pCol !== null ? 0.65 * pParts + 0.35 * pCol : pParts !== null ? pParts : pCol;
  return { idea, rows, got, total, colourPct, score };
}
function renderCan() {
  const list = $("#canList"); list.replaceChildren();
  const have = st.parts.length > 0 || !!st.pile;
  $("#canIntro").textContent = have
    ? (st.parts.length ? "Best fits first." : "Matched to your pile colours.")
    : "Scan a piece or photo your pile first.";
  if (!have) return;
  const fits = IDEAS.map((i) => fitFor(i)).sort((a, b) => b.score - a.score || a.idea.steps.length - b.idea.steps.length).slice(0, 5);
  fits.forEach((f) => {
    const li = document.createElement("li"), id = f.idea;
    const head = document.createElement("h4"); head.textContent = cap(id.name);
    const tags = document.createElement("p"); tags.className = "tags";
    [THEMES[id.theme][0], LEVEL_NAMES[id.level], allBricks(id).length + " bricks"].forEach((t, i) => { const s = document.createElement("span"); s.className = "tag" + (i === 0 ? " theme" : ""); s.textContent = t; tags.appendChild(s); });
    const fit = document.createElement("p"); fit.className = "fit";
    fit.textContent = [st.parts.length ? "You have " + f.got + " of " + f.total + " bricks" : "", f.colourPct !== null ? "Colours " + f.colourPct + "% fit" : ""].filter(Boolean).join(" · ");
    const pic = document.createElement("div"); pic.className = "pic small"; pic.appendChild(picture(id, "all"));
    const det = document.createElement("details"), sum = document.createElement("summary"); sum.textContent = "Parts and steps";
    const ul = document.createElement("ul"); ul.className = "brick-list plain";
    f.rows.forEach((g) => {
      const b = document.createElement("li"), t = document.createElement("span"), ok = st.parts.length && g.have >= g.n;
      t.textContent = groupText(g) + (!st.parts.length ? "" : ok ? " ✓" : g.have ? " · have " + g.have + ", need " + (g.n - g.have) + " more" : " · need");
      b.append(swatch(g.c), t); ul.appendChild(b);
    });
    const ol = document.createElement("ol"); ol.className = "steps-list";
    id.steps.forEach((s) => { const x = document.createElement("li"); x.textContent = s.t; ol.appendChild(x); });
    det.append(sum, ul, ol);
    const b2 = document.createElement("button"); b2.type = "button"; b2.className = "btn red wide"; b2.dataset.can = id.id; b2.textContent = "Build this →"; b2.setAttribute("aria-label", "Build " + id.name);
    li.append(head, tags, pic, fit, det, b2); list.appendChild(li);
  });
}
function renderBricks() { renderParts(); renderPile(); renderSnap(); renderCan(); }

document.addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (b) $("#" + b.dataset.pick).click(); });
["scanCam", "scanFile"].forEach((id) => $("#" + id).addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; scanPhoto(f); }));
["snapCam", "snapFile"].forEach((id) => $("#" + id).addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; snapPhoto(f); }));
$("#altList").addEventListener("click", (e) => { const b = e.target.closest("[data-alt]"); if (b && scan) { scan.pick = +b.dataset.alt; showScan(); $("#scanName").scrollIntoView({ block: "center" }); } });
$("#scanAdd").addEventListener("click", addPart);
$("#scanMinus").addEventListener("click", () => { $("#scanQty").value = clampQty(+$("#scanQty").value - 1); });
$("#scanPlus").addEventListener("click", () => { $("#scanQty").value = clampQty(+$("#scanQty").value + 1); });
$("#scanQty").addEventListener("change", (e) => { e.target.value = clampQty(e.target.value); });
$("#partsList").addEventListener("click", (e) => {
  const li = e.target.closest("li[data-uid]"); if (!li) return;
  const p = st.parts.find((x) => x.uid === li.dataset.uid), q = e.target.closest("[data-q]");
  if (q && p) { const v = clampQty(p.qty + +q.dataset.q); li.querySelector(".p-qty").value = v; editPart(p.uid, { qty: v }); }
  if (e.target.closest(".p-del") && p) { st.parts = st.parts.filter((x) => x !== p); store(); renderParts(); renderCan(); toast("Removed."); }
});
$("#partsList").addEventListener("change", (e) => {
  const li = e.target.closest("li[data-uid]"); if (!li) return;
  if (e.target.matches(".p-qty")) { const v = clampQty(e.target.value); e.target.value = v; editPart(li.dataset.uid, { qty: v }); }
  if (e.target.matches(".p-col")) editPart(li.dataset.uid, { colour: e.target.value });
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-can]"); if (!b) return;
  const idea = byId(b.dataset.can), keys = fitFor(idea).rows.filter((g) => st.parts.length && g.have >= g.n).map((g) => g.c + "|" + g.w);
  if (keys.length) st.ticks[idea.id] = keys;
  store(); showIdea(idea, false); step = 0; buzz(); go("build");
});

// ---------- Wire up ----------
$("#surprise").addEventListener("click", () => {
  buzz();
  const b = $("#surprise"); b.classList.remove("rolling"); void b.offsetWidth; b.classList.add("rolling");
  showIdea(newIdea(), true);
  $("#ideaCard").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
});
$("#saveIdea").addEventListener("click", () => {
  if (!cur) return; buzz();
  if (st.saved.includes(cur.id)) { st.saved = st.saved.filter((id) => id !== cur.id); toast("Removed from My builds."); }
  else { st.saved.unshift(cur.id); toast("Saved! Find it in My builds."); }
  store(); updateSave(); renderMine();
});
$("#startBuild").addEventListener("click", () => { step = 0; buzz(); go("build"); });
$("#toChallenge").addEventListener("click", () => go("challenge"));
// Ticks: "tick off the bricks you have". Saved per build on this device.
function tickCount(idea) {
  const keys = groupBricks(allBricks(idea)).map((g) => g.c + "|" + g.w), have = st.ticks[idea.id] || [];
  return [keys.filter((k) => have.includes(k)).length, keys.length];
}
function updateTicks() {
  if (!cur) return;
  const [got, all] = tickCount(cur);
  $("#haveCount").textContent = "You have " + got + " of " + all + " kinds";
  $("#gotAll").textContent = got === all ? "You have them all!" : "";
  $("#clearTicks").hidden = got === 0;
}
$("#iBricks").addEventListener("change", () => {
  if (!cur) return;
  const on = [...document.querySelectorAll("#iBricks input:checked")].map((b) => b.value);
  if (on.length) st.ticks[cur.id] = on; else delete st.ticks[cur.id];
  store(); updateTicks(); renderMine();
});
$("#clearTicks").addEventListener("click", () => {
  if (!cur) return;
  delete st.ticks[cur.id]; store();
  document.querySelectorAll("#iBricks input").forEach((b) => (b.checked = false));
  updateTicks(); renderMine(); toast("Ticks cleared."); $("#iBricks input") && $("#iBricks input").focus();
});
const toStepTop = () => $("#buildTitle").scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
$("#bNext").addEventListener("click", () => {
  buzz(); step++; renderBuild();
  if (step >= cur.steps.length) { $("#buildDone").scrollIntoView({ block: "start" }); $("#markBuilt").focus(); } else toStepTop();
});
$("#bBack").addEventListener("click", () => { if (step > 0) { step--; renderBuild(); toStepTop(); } });
$("#doneAgain").addEventListener("click", () => { step = 0; renderBuild(); });
$("#markBuilt").addEventListener("click", () => {
  if (!cur) return; buzz();
  st.built[cur.id] = (st.built[cur.id] || 0) + 1; store(); renderMine();
  toast("★ Added to My builds!");
});
$("#newTwist").addEventListener("click", () => { twist = pick(TWISTS, twist); renderChallenge(); buzz(); });
$("#tStart").addEventListener("click", () => {
  buzz();
  if (timer.running) { clearInterval(timer.id); timer.running = false; $("#tStart").textContent = "Carry on"; return; }
  if (timer.left === 0) resetTimer();
  $("#clock").classList.remove("done"); $("#timerMsg").textContent = "";
  timer.end = Date.now() + timer.left * 1000; timer.running = true; $("#tStart").textContent = "Pause";
  timer.id = setInterval(tick, 250); tick();
});
$("#tReset").addEventListener("click", resetTimer);
document.querySelectorAll('input[name="mins"]').forEach((r) => r.addEventListener("change", resetTimer));

$("#mineList").addEventListener("click", (e) => {
  const o = e.target.closest("[data-open]"), bd = e.target.closest("[data-build]"), d = e.target.closest("[data-del]");
  if (o) { showIdea(byId(o.dataset.open), false); go("ideas"); }
  if (bd) { showIdea(byId(bd.dataset.build), false); step = 0; go("build"); }
  if (d) {
    const idea = byId(d.dataset.del);
    if (confirm("Remove " + idea.name + " from My builds?")) {
      st.saved = st.saved.filter((id) => id !== idea.id); delete st.built[idea.id]; store(); renderMine(); updateSave(); toast("Removed.");
    }
  }
});

document.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"); if (g) go(g.dataset.go); });

function applySize() { document.documentElement.classList.toggle("big", !!st.big); $("#textSize").setAttribute("aria-pressed", st.big ? "true" : "false"); }
$("#textSize").addEventListener("click", () => { st.big = !st.big; store(); applySize(); toast(st.big ? "Bigger words on." : "Normal size words."); });

applySize(); renderMine(); renderBuild(); renderChallenge(); resetTimer(); renderParts(); colourSelect($("#scanColour"), "");
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

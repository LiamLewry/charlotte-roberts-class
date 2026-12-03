// Coast Bus Helper - bus timetables, sample map and journey planner.
// Honest rule from the prompt: never invent real-time bus locations or arrival times.
// Everything with a time on it is marked EXAMPLE and links to the real Stagecoach / Traveline sites.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Towns from west to east along the coast (real order). x/y = spot on the sample map.
  const TOWNS = [
    { name: "Chichester", x: 40, y: 120 },
    { name: "Bognor", x: 120, y: 170 },
    { name: "Littlehampton", x: 222, y: 145 },
    { name: "Worthing", x: 330, y: 137 },
    { name: "Lancing", x: 392, y: 134 },
    { name: "Shoreham", x: 450, y: 131 },
    { name: "Brighton", x: 530, y: 122 },
  ];
  const WEST = TOWNS[0].name, EAST = TOWNS[TOWNS.length - 1].name;
  const idx = (n) => TOWNS.findIndex((t) => t.name === n);

  // ---- Page switching (tabs + big Home buttons)
  function go(id) {
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== id));
    document.querySelectorAll(".tab").forEach((t) => (t.dataset.go === id ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
    scrollTo(0, 0);
    try { history.replaceState(null, "", "#" + id.slice(1).toLowerCase()); } catch {}
    const h = document.querySelector("#" + id + " h2"); if (h && id !== "vHome") { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));

  // ---- Timetables
  const pad = (n) => String(n).padStart(2, "0");
  function exampleTimes(start, every) { // a made-up pattern, clearly labelled as an example
    const out = []; for (let m = start; out.length < 5; m += every) out.push(pad(7 + Math.floor(m / 60)) + ":" + pad(m % 60));
    return out.join(" · ");
  }
  function showTimetable(name) {
    document.querySelectorAll("#townBtns button").forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === name)));
    const i = idx(name), rows = [];
    if (name !== EAST) rows.push(["East, towards " + EAST, exampleTimes(5 + i * 3, 20)]);
    if (name !== WEST) rows.push(["West, towards " + WEST, exampleTimes(12 + i * 2, 20)]);
    $("ttTitle").textContent = name + " (example)";
    $("ttBody").innerHTML = "";
    for (const [dir, times] of rows) {
      const tr = document.createElement("tr");
      tr.innerHTML = "<td></td><td></td>"; tr.children[0].textContent = dir; tr.children[1].textContent = times;
      $("ttBody").appendChild(tr);
    }
    $("ttReal").textContent = "Real " + name + " times on Stagecoach ↗";
    $("ttCard").hidden = false;
    $("ttCard").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }
  for (const t of TOWNS) {
    const b = document.createElement("button"); b.type = "button"; b.textContent = t.name; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => showTimetable(t.name)); $("townBtns").appendChild(b);
  }

  // ---- Sample map
  const NS = "http://www.w3.org/2000/svg";
  for (const t of TOWNS) {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "town"); g.setAttribute("tabindex", "0"); g.setAttribute("role", "button"); g.setAttribute("aria-label", t.name);
    g.innerHTML = `<circle cx="${t.x}" cy="${t.y}" r="11"/><text x="${t.x}" y="${t.y - 18}">${t.name}</text>`;
    const pick = () => {
      document.querySelectorAll(".town").forEach((x) => x.classList.toggle("on", x === g));
      $("mapPick").textContent = "📍 " + t.name + " (sample map)";
    };
    g.addEventListener("click", pick);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    $("towns").appendChild(g);
  }
  // the pretend bus moves along the road (stays still if the phone asks for less motion)
  const road = $("road"), bus = $("sampleBus"), len = road.getTotalLength();
  const place = (f) => { const pt = road.getPointAtLength(f * len); bus.setAttribute("transform", `translate(${pt.x} ${pt.y})`); };
  if (reduced) place(0.5);
  else { const t0 = performance.now(); (function move(now) { const f = ((now - t0) / 16000) % 2; place(f < 1 ? f : 2 - f); requestAnimationFrame(move); })(t0); }

  // ---- Plan My Journey
  for (const sel of [$("from"), $("to")]) for (const t of TOWNS) sel.add(new Option(t.name, t.name));
  $("from").value = "Worthing"; $("to").value = "Brighton";
  function plan(from, to, arrive) {
    $("planErr").hidden = true;
    if (from === to) { $("planErr").textContent = "Start and finish are the same town. Pick two different towns."; $("planErr").hidden = false; $("planCard").hidden = true; return; }
    if (!arrive) { $("planErr").textContent = "Please pick a time."; $("planErr").hidden = false; $("planCard").hidden = true; return; }
    const a = idx(from), b = idx(to), east = b > a;
    const between = TOWNS.slice(Math.min(a, b) + 1, Math.max(a, b)).map((t) => t.name);
    if (!east) between.reverse();
    const [h, m] = arrive.split(":").map(Number), early = (h * 60 + m - 10 + 1440) % 1440;
    const steps = [
      "Go to a bus stop in " + from + ".",
      "Take a bus going " + (east ? "east, towards " + EAST : "west, towards " + WEST) + ".",
      between.length ? "On the way you pass: " + between.join(", ") + "." : to + " is the next town.",
      "Get off in " + to + ".",
      "Aim to be there 10 minutes early: by " + pad(Math.floor(early / 60)) + ":" + pad(early % 60) + ".",
      "Check the real bus time before you go.",
    ];
    $("planTitle").textContent = from + " → " + to;
    $("planSteps").innerHTML = ""; for (const s of steps) { const li = document.createElement("li"); li.textContent = s; $("planSteps").appendChild(li); }
    $("planCard").hidden = false;
    $("planCard").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }
  $("planForm").addEventListener("submit", (e) => { e.preventDefault(); plan($("from").value, $("to").value, $("arrive").value); });
  for (const [f, t, time] of [["Worthing", "Brighton", "10:00"], ["Bognor", "Chichester", "14:30"], ["Shoreham", "Littlehampton", "09:15"]]) {
    const b = document.createElement("button"); b.type = "button"; b.textContent = "Example: " + f + " → " + t;
    b.addEventListener("click", () => { $("from").value = f; $("to").value = t; $("arrive").value = time; plan(f, t, time); });
    $("examples").appendChild(b);
  }

  // open the page named in the link, e.g. /after#plan
  const start = { "#times": "vTimes", "#map": "vMap", "#plan": "vPlan" }[location.hash];
  if (start) go(start);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();

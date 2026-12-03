// My Day - daily Reminders + Ideas (Ellie's improved prompt).
// Everything is saved on this device only. Reminders are a DEMONSTRATION: the phone will not ring;
// the app shows a reminder banner only while it is open (said clearly on Home).
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const KEY = "myday-v1";
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const today = () => ymd(new Date());
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---- Saved data (works even if storage is blocked; then it just isn't kept)
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch { data = null; }
  if (!data) {
    data = {
      theme: "sea", mood: {},
      tasks: [
        { id: uid(), text: "Buy a birthday card", date: today(), time: "16:00", done: false, sample: true },
        { id: uid(), text: "Take out the recycling", date: today(), time: "18:30", done: false, sample: true },
        { id: uid(), text: "Phone Grandma", date: addDays(1), time: "11:00", done: false, sample: true },
      ],
      ideas: [
        { id: uid(), text: "Christmas gift for a friend", occ: "Christmas", sample: true },
        { id: uid(), text: "Birthday cake with stars on top", occ: "Birthday", sample: true },
        { id: uid(), text: "Picnic in the park in spring", occ: "Other", sample: true },
      ],
    };
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };
  save();

  // ---- Pages
  function go(id) {
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== id));
    document.querySelectorAll(".tab").forEach((t) => (t.dataset.go === id ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
    scrollTo(0, 0);
  }
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));
  $("hAdd").addEventListener("click", () => { go("vRem"); $("taskText").focus(); });
  $("hToday").addEventListener("click", () => { setFilter("today"); go("vRem"); });
  $("hIdea").addEventListener("click", () => { go("vIdeas"); $("ideaText").focus(); });
  $("hTheme").addEventListener("click", () => go("vThemes"));

  // ---- Home: greeting, check-in, today summary
  function greet() {
    const h = new Date().getHours();
    $("hHello").textContent = h < 12 ? "Good morning!" : h < 18 ? "Good afternoon!" : "Good evening!";
    $("dateLine").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  }
  const REPLY = {
    good: "Great! Have a lovely day.",
    ok: "Thanks for telling me. One small thing at a time.",
    low: "Sorry you feel that way. Be kind to yourself today. Maybe talk to someone you trust.",
  };
  function paintMood() {
    const m = data.mood[today()];
    document.querySelectorAll("[data-mood]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mood === m)));
    $("moodReply").textContent = m ? REPLY[m] : "";
  }
  document.querySelectorAll("[data-mood]").forEach((b) => b.addEventListener("click", () => { data.mood[today()] = b.dataset.mood; save(); paintMood(); }));

  const sortTasks = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
  function summary() {
    const left = data.tasks.filter((t) => t.date === today() && !t.done).sort(sortTasks);
    $("todaySummary").textContent = left.length
      ? `${left.length} task${left.length > 1 ? "s" : ""} left today. Next: ${left[0].text} at ${left[0].time}.`
      : "Nothing left today. Well done!";
  }

  // ---- Reminders
  let filter = "today";
  function setFilter(f) {
    filter = f; $("fToday").setAttribute("aria-pressed", String(f === "today")); $("fAll").setAttribute("aria-pressed", String(f === "all")); drawTasks();
  }
  $("fToday").addEventListener("click", () => setFilter("today"));
  $("fAll").addEventListener("click", () => setFilter("all"));
  function whenText(t) {
    if (t.date === today()) return "Today, " + t.time;
    if (t.date === addDays(1)) return "Tomorrow, " + t.time;
    const [y, m, d] = t.date.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + ", " + t.time;
  }
  function drawTasks() {
    const list = $("taskList"); list.innerHTML = "";
    const shown = data.tasks.filter((t) => filter === "all" || t.date === today()).sort(sortTasks);
    if (!shown.length) { const li = document.createElement("li"); li.className = "empty"; li.textContent = filter === "today" ? "No tasks today. Add one above." : "No tasks yet. Add one above."; list.appendChild(li); }
    for (const t of shown) {
      const li = document.createElement("li"); li.className = "item" + (t.done ? " done" : ""); li.dataset.id = t.id;
      li.innerHTML = `<span class="what"></span><span class="when"></span><span class="acts"><button class="icon-btn ok" type="button"></button><button class="icon-btn del" type="button">🗑</button></span>`;
      li.querySelector(".what").textContent = t.text;
      if (t.sample) { const s = document.createElement("span"); s.className = "sample"; s.textContent = "SAMPLE"; li.querySelector(".what").append(s); }
      li.querySelector(".when").textContent = whenText(t);
      const ok = li.querySelector(".ok"); ok.textContent = "✓"; ok.setAttribute("aria-pressed", String(t.done)); ok.setAttribute("aria-label", (t.done ? "Finished: " : "Mark finished: ") + t.text);
      ok.addEventListener("click", () => { t.done = !t.done; save(); refresh(); });
      const del = li.querySelector(".del"); del.setAttribute("aria-label", "Delete: " + t.text);
      del.addEventListener("click", () => { data.tasks = data.tasks.filter((x) => x.id !== t.id); save(); refresh(); });
      list.appendChild(li);
    }
  }
  function resetTaskForm() {
    $("taskText").value = ""; $("taskDate").value = today();
    const d = new Date(); d.setHours(d.getHours() + 1, 0, 0, 0); $("taskTime").value = pad(d.getHours()) + ":00";
  }
  $("taskForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("taskText").value.trim(), date = $("taskDate").value, time = $("taskTime").value;
    const err = !text ? "Please type what you need to do." : !date ? "Please pick a date." : !time ? "Please pick a time." : "";
    $("taskErr").textContent = err; $("taskErr").hidden = !err;
    if (err) return;
    data.tasks.push({ id: uid(), text, date, time, done: false });
    save(); resetTaskForm();
    setFilter(date === today() ? "today" : "all"); refresh();
    $("taskText").focus();
  });

  // ---- Ideas
  let occ = "All";
  document.querySelectorAll("[data-occ]").forEach((b) => b.addEventListener("click", () => {
    occ = b.dataset.occ; document.querySelectorAll("[data-occ]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); drawIdeas();
  }));
  const OCC_ICON = { Christmas: "🎄", Birthday: "🎂", Other: "✨" };
  function drawIdeas() {
    const list = $("ideaList"); list.innerHTML = "";
    const shown = data.ideas.filter((i) => occ === "All" || i.occ === occ);
    if (!shown.length) { const li = document.createElement("li"); li.className = "empty"; li.textContent = "No ideas here yet. Save one above."; list.appendChild(li); }
    for (const i of shown.slice().reverse()) {
      const li = document.createElement("li"); li.className = "item";
      li.innerHTML = `<span class="what"></span><span class="when"></span><span class="acts"><button class="icon-btn del" type="button">🗑</button></span>`;
      li.querySelector(".what").textContent = i.text;
      if (i.sample) { const s = document.createElement("span"); s.className = "sample"; s.textContent = "SAMPLE"; li.querySelector(".what").append(s); }
      li.querySelector(".when").textContent = OCC_ICON[i.occ] + " " + i.occ;
      const del = li.querySelector(".del"); del.setAttribute("aria-label", "Delete idea: " + i.text);
      del.addEventListener("click", () => { data.ideas = data.ideas.filter((x) => x.id !== i.id); save(); drawIdeas(); });
      list.appendChild(li);
    }
  }
  $("ideaForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("ideaText").value.trim();
    $("ideaErr").textContent = text ? "" : "Please type your idea."; $("ideaErr").hidden = !!text;
    if (!text) return;
    data.ideas.push({ id: uid(), text, occ: $("ideaFor").value }); save();
    $("ideaText").value = ""; drawIdeas(); $("ideaText").focus();
  });

  // ---- Themes
  const THEMES = [
    { id: "sea", name: "Calm Sea", bg: "#d8ebe7", ink: "#17302d" },
    { id: "sage", name: "Sage Garden", bg: "#dfe8d3", ink: "#24301b" },
    { id: "lavender", name: "Lavender", bg: "#e3def5", ink: "#251f3d" },
    { id: "sand", name: "Warm Sand", bg: "#f0e3cf", ink: "#33240f" },
    { id: "night", name: "Night", bg: "#1b2830", ink: "#e7f2f0" },
  ];
  function applyTheme(id) {
    document.documentElement.dataset.theme = id;
    const meta = document.querySelector("meta[name=theme-color]");
    meta.content = getComputedStyle(document.documentElement).getPropertyValue("--main").trim() || "#2f6f6a";
    document.querySelectorAll(".theme").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theme === id)));
  }
  for (const th of THEMES) {
    const b = document.createElement("button"); b.type = "button"; b.className = "theme"; b.dataset.theme = th.id;
    b.style.background = th.bg; b.style.color = th.ink;
    b.innerHTML = `<span></span><small>Tap to use</small>`; b.querySelector("span").textContent = th.name;
    b.addEventListener("click", () => { data.theme = th.id; save(); applyTheme(th.id); });
    $("themeList").appendChild(b);
  }

  // ---- In-app reminder banner (demonstration: only while the app is open)
  const shownDue = new Set();
  let dueId = null;
  function checkDue() {
    const now = new Date(), nowKey = ymd(now) + pad(now.getHours()) + ":" + pad(now.getMinutes());
    const due = data.tasks.filter((t) => !t.done && !shownDue.has(t.id) && t.date === today() && t.date + t.time <= nowKey).sort(sortTasks)[0];
    if (!due) return;
    shownDue.add(due.id); dueId = due.id;
    $("dueText").textContent = "⏰ Time for: " + due.text;
    $("dueBanner").hidden = false;
  }
  $("dueDone").addEventListener("click", () => { const t = data.tasks.find((x) => x.id === dueId); if (t) { t.done = true; save(); refresh(); } $("dueBanner").hidden = true; });
  $("dueClose").addEventListener("click", () => { $("dueBanner").hidden = true; });
  window.__myday = { data, checkDue }; // used by the test

  function refresh() { summary(); drawTasks(); }
  greet(); paintMood(); applyTheme(data.theme); resetTaskForm(); refresh(); drawIdeas();
  checkDue(); setInterval(checkDue, 20000);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();

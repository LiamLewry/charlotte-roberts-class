// Voice Game Finder (Toby's improved prompt).
// Honest rule from the prompt: do not make up real voice-acting information.
// So every game below is a MADE-UP SAMPLE, and some are "Not confirmed" on purpose to show how unchecked games look.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);

  const VOICE = {
    full: { label: "🗣 Full voices", text: "Most of the talking is spoken out loud." },
    some: { label: "💬 Some voices", text: "Only some scenes are spoken. The rest is text." },
    none: { label: "📝 No voices", text: "Text only. Nobody speaks." },
    unk: { label: "❓ Not confirmed", text: "Not checked yet. We will not guess." },
  };
  const GENRES = ["Adventure", "Action", "Role-playing", "Puzzle", "Racing", "Sports"];

  // Made-up sample games (not real games).
  const GAMES = [
    { id: "star-harbour", name: "Star Harbour Tales", genre: "Adventure", voice: "full", art: "⚓", bg: "#dbeafe", about: "Sail between islands and help the harbour town." },
    { id: "moss-detective", name: "Moss Detective", genre: "Adventure", voice: "some", art: "🔎", bg: "#dcfce7", about: "Solve small mysteries in a forest village." },
    { id: "lantern-path", name: "Lantern Path", genre: "Adventure", voice: "unk", art: "🏮", bg: "#fef3c7", about: "Light lanterns to find the way home." },
    { id: "turbo-knights", name: "Turbo Knights", genre: "Action", voice: "full", art: "⚔️", bg: "#fee2e2", about: "Fast sword battles with a team of knights." },
    { id: "rocket-rumble", name: "Rocket Rumble", genre: "Action", voice: "none", art: "🚀", bg: "#ede9fe", about: "Dodge and blast in space arenas." },
    { id: "ninja-noodle", name: "Ninja Noodle", genre: "Action", voice: "unk", art: "🥷", bg: "#f1f5f9", about: "Sneak through a noodle factory." },
    { id: "crystal-quest", name: "Crystal Quest Legends", genre: "Role-playing", voice: "full", art: "💎", bg: "#e0f2fe", about: "Build a team and save the crystal kingdom." },
    { id: "dragon-diary", name: "Dragon Diary", genre: "Role-playing", voice: "some", art: "🐉", bg: "#dcfce7", about: "Raise a baby dragon and go on quests." },
    { id: "pocket-hero", name: "Pocket Hero Story", genre: "Role-playing", voice: "unk", art: "🛡️", bg: "#fef9c3", about: "A small hero with a big map." },
    { id: "block-garden", name: "Block Garden", genre: "Puzzle", voice: "none", art: "🧩", bg: "#fce7f3", about: "Slide blocks to grow flowers." },
    { id: "kart-comets", name: "Kart Comets", genre: "Racing", voice: "some", art: "🏎", bg: "#ffedd5", about: "Race on tracks in the sky." },
    { id: "goal-stars", name: "Goal Stars", genre: "Sports", voice: "full", art: "⚽", bg: "#dcfce7", about: "Five-a-side football with a live commentator." },
  ];

  let lastView = "vHome";
  function go(id) {
    if (id !== "vDetails") lastView = id;
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== id));
    document.querySelectorAll(".tab").forEach((t) => (t.dataset.go === id ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
    scrollTo(0, 0);
  }
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => { go(b.dataset.go); if (b.dataset.go === "vSearch") $("q").focus(); }));

  function card(g) {
    const li = document.createElement("li"); li.className = "game";
    li.innerHTML = `<div class="art" aria-hidden="true"></div><div><h3></h3><p class="meta"></p><span class="pill"></span></div><button class="big red view-btn" type="button">View Game</button>`;
    li.querySelector(".art").textContent = g.art; li.querySelector(".art").style.background = g.bg;
    li.querySelector("h3").innerHTML = ""; li.querySelector("h3").append(g.name + " ");
    const s = document.createElement("span"); s.className = "mini"; s.textContent = "SAMPLE"; li.querySelector("h3").append(s);
    li.querySelector(".meta").textContent = g.genre;
    const pill = li.querySelector(".pill"); pill.classList.add(g.voice); pill.textContent = VOICE[g.voice].label;
    const btn = li.querySelector(".view-btn"); btn.setAttribute("aria-label", "View Game: " + g.name);
    btn.addEventListener("click", () => showGame(g.id));
    return li;
  }
  function fill(list, games, countEl, emptyText) {
    list.innerHTML = "";
    if (!games.length) { const li = document.createElement("li"); li.className = "empty"; li.textContent = emptyText; list.appendChild(li); }
    for (const g of games) list.appendChild(card(g));
    countEl.textContent = games.length === 1 ? "1 game" : games.length + " games";
  }

  // ---- Search
  function search() {
    const q = $("q").value.trim().toLowerCase(), only = $("voiceOnly").checked;
    const res = GAMES.filter((g) => (!q || g.name.toLowerCase().includes(q)) && (!only || g.voice === "full" || g.voice === "some"));
    fill($("searchList"), res, $("searchCount"), q ? `No sample games match "${$("q").value.trim()}". Try another word.` : "No games found.");
  }
  $("searchForm").addEventListener("submit", (e) => { e.preventDefault(); search(); });
  $("q").addEventListener("input", search);
  $("voiceOnly").addEventListener("change", search);

  // ---- Genres
  function pickGenre(name) {
    document.querySelectorAll("#genreBtns button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.genre === name)));
    fill($("genreList"), GAMES.filter((g) => g.genre === name), $("genreCount"), "No sample games in this genre yet.");
    $("genreCount").textContent = name + ": " + $("genreCount").textContent;
  }
  for (const g of GENRES) {
    const b = document.createElement("button"); b.type = "button"; b.dataset.genre = g; b.textContent = g; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => pickGenre(g)); $("genreBtns").appendChild(b);
  }

  // ---- Game details
  function showGame(id) {
    const g = GAMES.find((x) => x.id === id); if (!g) return;
    $("dArt").textContent = g.art; $("dArt").style.background = g.bg;
    $("dName").textContent = g.name; $("dGenre").textContent = g.genre;
    $("dVoice").className = "pill " + g.voice; $("dVoice").textContent = VOICE[g.voice].label;
    $("dVoiceText").textContent = VOICE[g.voice].text; $("dAbout").textContent = g.about;
    go("vDetails"); $("backBtn").focus();
  }
  $("backBtn").addEventListener("click", () => go(lastView));

  search(); // show all games on the Search page to start
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();

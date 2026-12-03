// Hear & Help: read text aloud, live captions, big words, real help. No AI, no keys, no server.
// Uses the phone's own voice (speechSynthesis) and speech-to-text (SpeechRecognition) where available.
(function () {
  "use strict";
  const KEY = "hear-help-v1";
  const $ = (id) => document.getElementById(id);
  const DEFAULT_PHRASES = [
    "I am deaf or hard of hearing",
    "Please speak slowly",
    "Please face me when you talk",
    "Can you write it down, please?",
    "Can you say that again, please?",
  ];

  // ---------- saved settings (this phone only) ----------
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === "object") return d; } catch (e) {}
    return {};
  }
  const state = Object.assign({ rate: 1, size: 18, mine: [], text: "" }, load());
  if (!Array.isArray(state.mine)) state.mine = [];
  state.mine = state.mine.filter((s) => typeof s === "string").slice(0, 20);
  if (![0.7, 1, 1.3].includes(state.rate)) state.rate = 1;
  if (!(state.size >= 18 && state.size <= 26)) state.size = 18;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  // ---------- screens ----------
  const screens = ["home", "read", "captions", "words", "help"];
  function go(name, first) {
    if (!screens.includes(name)) name = "home";
    screens.forEach((s) => { $(s).hidden = s !== name; });
    $("homeBtn").hidden = name === "home";
    if (name !== "read") stopReading();
    if (name !== "captions") stopListening();
    const h = $(name).querySelector("h2"); if (h && !first) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
    if (location.hash !== "#" + name) history.replaceState(null, "", name === "home" ? location.pathname : "#" + name);
  }
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));
  $("homeBtn").addEventListener("click", () => go("home"));

  // ---------- text size ----------
  function applySize() {
    document.documentElement.style.setProperty("--size", state.size + "px");
    $("sizeBtn").textContent = state.size >= 26 ? "A−" : "A+";
    $("sizeBtn").setAttribute("aria-label", state.size >= 26 ? "Make the writing smaller" : "Make the writing bigger");
  }
  $("sizeBtn").addEventListener("click", () => { state.size = state.size >= 26 ? 18 : state.size + 4; applySize(); save(); });

  // ---------- READ IT TO ME ----------
  const synth = window.speechSynthesis;
  const readText = $("readText"), readMsg = $("readMsg"), reading = $("reading");
  readText.value = typeof state.text === "string" ? state.text : "";
  readText.addEventListener("input", () => { state.text = readText.value.slice(0, 5000); save(); });

  function setRate(r) {
    state.rate = r; save();
    document.querySelectorAll("[data-rate]").forEach((c) => c.setAttribute("aria-pressed", String(Number(c.dataset.rate) === r)));
  }
  document.querySelectorAll("[data-rate]").forEach((c) => c.addEventListener("click", () => setRate(Number(c.dataset.rate))));
  setRate(state.rate);

  function pickVoice() {
    if (!synth || !synth.getVoices) return null;
    const v = synth.getVoices();
    return v.find((x) => /en-GB/i.test(x.lang)) || v.find((x) => /^en/i.test(x.lang)) || null;
  }
  function showReading(text, start, len) {
    reading.textContent = "";
    if (start == null) { reading.textContent = text; return; }
    reading.append(document.createTextNode(text.slice(0, start)));
    const m = document.createElement("mark"); m.textContent = text.slice(start, start + len); reading.append(m);
    reading.append(document.createTextNode(text.slice(start + len)));
  }
  function stopReading() {
    if (synth) synth.cancel();
    $("playBtn").disabled = false; $("stopBtn").disabled = true;
    reading.textContent = "";
  }
  $("playBtn").addEventListener("click", () => {
    readMsg.className = "msg"; readMsg.textContent = "";
    const text = readText.value.trim();
    if (!text) { readMsg.textContent = "Type or paste some writing first."; readText.focus(); return; }
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
      readMsg.textContent = "Sorry, this browser can't read out loud. Try Chrome or Safari.";
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = state.rate; u.lang = "en-GB";
    const v = pickVoice(); if (v) u.voice = v;
    u.onboundary = (e) => { if (e.name === "word" || e.charLength) { const len = e.charLength || (text.slice(e.charIndex).match(/^\S+/) || [""])[0].length; showReading(text, e.charIndex, len); } };
    u.onend = () => { $("playBtn").disabled = false; $("stopBtn").disabled = true; readMsg.className = "msg ok"; readMsg.textContent = "Finished."; reading.textContent = ""; };
    u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") { readMsg.textContent = "Sorry, it couldn't read that out. Check your sound is on."; } $("playBtn").disabled = false; $("stopBtn").disabled = true; };
    showReading(text);
    $("playBtn").disabled = true; $("stopBtn").disabled = false;
    synth.speak(u);
    readMsg.className = "msg ok"; readMsg.textContent = "Reading… turn your sound up.";
  });
  $("stopBtn").addEventListener("click", () => { stopReading(); readMsg.className = "msg"; readMsg.textContent = "Stopped."; });
  $("clearRead").addEventListener("click", () => { stopReading(); readText.value = ""; state.text = ""; save(); readMsg.textContent = ""; readText.focus(); });
  $("pasteBtn").addEventListener("click", async () => {
    readMsg.className = "msg"; readMsg.textContent = "";
    try {
      const t = await navigator.clipboard.readText();
      if (!t) { readMsg.textContent = "Nothing to paste. Copy some writing first."; return; }
      readText.value = t.slice(0, 5000); state.text = readText.value; save();
      readMsg.className = "msg ok"; readMsg.textContent = "Pasted.";
    } catch (e) {
      readMsg.textContent = "Press and hold in the box, then tap Paste.";
      readText.focus();
    }
  });

  // ---------- SHOW ME WHAT'S SAID (captions) ----------
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const box = $("captionBox"), capMsg = $("capMsg");
  let rec = null, listening = false, finalText = "", capSize = 1.6;
  function renderCaptions(live) {
    box.textContent = "";
    if (!finalText && !live) { const s = document.createElement("span"); s.className = "placeholder"; s.textContent = "Words will show here."; box.append(s); return; }
    box.append(document.createTextNode(finalText));
    if (live) { const s = document.createElement("span"); s.className = "live"; s.textContent = live; box.append(s); }
    box.scrollTop = box.scrollHeight;
  }
  function stopListening() {
    listening = false;
    if (rec) { try { rec.stop(); } catch (e) {} }
    $("listenBtn").disabled = false; $("unlistenBtn").disabled = true;
  }
  $("listenBtn").addEventListener("click", () => {
    capMsg.className = "msg"; capMsg.textContent = "";
    if (!Rec) { capMsg.textContent = "Sorry, this browser can't turn speech into words. Try Chrome on Android, or Safari on iPhone."; return; }
    rec = new Rec();
    rec.lang = "en-GB"; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t.trim() + ". "; else live += t;
      }
      finalText = finalText.slice(-4000);
      renderCaptions(live);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") capMsg.textContent = "The app needs your microphone. Allow it in your phone's settings, then try again.";
      else if (e.error === "no-speech") capMsg.textContent = "No talking heard yet. Move the phone closer.";
      else if (e.error === "network") capMsg.textContent = "This needs the internet. Check your connection.";
      else if (e.error !== "aborted") capMsg.textContent = "Something went wrong. Press Start again.";
    };
    rec.onend = () => { if (listening) { try { rec.start(); } catch (e) { stopListening(); } } };
    try { rec.start(); } catch (e) { capMsg.textContent = "Couldn't start. Press Start again."; return; }
    listening = true;
    $("listenBtn").disabled = true; $("unlistenBtn").disabled = false;
    capMsg.className = "msg ok"; capMsg.textContent = "Listening…";
  });
  $("unlistenBtn").addEventListener("click", () => { stopListening(); capMsg.className = "msg"; capMsg.textContent = "Stopped."; });
  $("clearCap").addEventListener("click", () => { finalText = ""; renderCaptions(""); });
  $("capBigger").addEventListener("click", () => {
    capSize = capSize >= 2.8 ? 1.6 : capSize + 0.6;
    box.style.fontSize = capSize + "rem";
    $("capBigger").textContent = capSize >= 2.8 ? "A− Smaller" : "A+ Bigger";
  });

  // ---------- BIG WORDS ----------
  const wordsMsg = $("wordsMsg");
  let lastFocus = null;
  function showBig(text) {
    lastFocus = document.activeElement;
    $("showText").textContent = text;
    $("show").hidden = false;
    $("closeShow").focus();
  }
  function closeBig() { $("show").hidden = true; if (lastFocus) lastFocus.focus(); }
  $("closeShow").addEventListener("click", closeBig);
  $("show").addEventListener("click", (e) => { if (e.target === $("show") || e.target === $("showText")) closeBig(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("show").hidden) closeBig(); });

  function renderPhrases() {
    const list = $("phrases"); list.textContent = "";
    DEFAULT_PHRASES.concat(state.mine).forEach((p, i) => {
      const row = document.createElement("div"); row.className = "phrase";
      const b = document.createElement("button"); b.type = "button"; b.className = "say"; b.textContent = p;
      b.addEventListener("click", () => showBig(p)); row.append(b);
      if (i >= DEFAULT_PHRASES.length) {
        const d = document.createElement("button"); d.type = "button"; d.className = "del"; d.textContent = "✕";
        d.setAttribute("aria-label", "Remove: " + p);
        d.addEventListener("click", () => { state.mine.splice(i - DEFAULT_PHRASES.length, 1); save(); renderPhrases(); wordsMsg.className = "msg"; wordsMsg.textContent = "Removed."; });
        row.append(d);
      }
      list.append(row);
    });
  }
  $("showOwn").addEventListener("click", () => {
    const t = $("ownWords").value.trim();
    wordsMsg.className = "msg"; wordsMsg.textContent = "";
    if (!t) { wordsMsg.textContent = "Type a message first."; $("ownWords").focus(); return; }
    showBig(t);
  });
  $("ownWords").addEventListener("keydown", (e) => { if (e.key === "Enter") $("showOwn").click(); });
  $("saveOwn").addEventListener("click", () => {
    const t = $("ownWords").value.trim();
    wordsMsg.className = "msg";
    if (!t) { wordsMsg.textContent = "Type a message first."; return; }
    if (DEFAULT_PHRASES.concat(state.mine).includes(t)) { wordsMsg.textContent = "That one is already saved."; return; }
    if (state.mine.length >= 20) { wordsMsg.textContent = "You have 20 saved. Remove one first."; return; }
    state.mine.push(t); save(); renderPhrases(); $("ownWords").value = "";
    wordsMsg.className = "msg ok"; wordsMsg.textContent = "Saved on this phone.";
  });

  // ---------- start ----------
  applySize();
  renderPhrases();
  renderCaptions("");
  go((location.hash || "").slice(1) || "home", true);
  window.addEventListener("hashchange", () => go((location.hash || "").slice(1) || "home"));
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();

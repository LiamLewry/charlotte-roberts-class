// Shape Jump - an original shape-jumping game (Alex's improved prompt).
// Logical world is 800 x 400; the canvas scales to fit the screen.
// Levels + physics live in levels.js (shared with check-levels.js, which proves every level can be beaten).
// 5 Dec 2026: Hard mode added (5 new levels, instant retry, attempt counter). Easy = the original 3 levels.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cv = $("cv"), ctx = cv.getContext("2d");
  const { GROUND, SIZE, PX, GRAV, DT, EASY, HARD } = SJ;
  const W = innerWidth < 600 ? 560 : 800, H = 400;
  cv.width = W; // phones: zoom in so the shapes are bigger
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MODES = { easy: EASY, hard: HARD };

  // ---- Saved bests (works even if storage is blocked).
  const store = {
    get(k) { try { return +localStorage.getItem(k) || 0; } catch { return 0; } },
    set(k, v) { try { localStorage.setItem(k, String(v)); } catch {} },
    sound() { try { return localStorage.getItem("sj-sound") !== "off"; } catch { return true; } },
    setSound(on) { try { localStorage.setItem("sj-sound", on ? "on" : "off"); } catch {} },
  };
  const bestKey = () => (S.mode === "hard" ? "sj-best-hard" : "sj-best");

  // ---- Original sounds made with the Web Audio API (no sound files).
  let ac = null, soundOn = store.sound();
  function beep(f1, f2, dur, type = "square", vol = 0.08) {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch {}
  }
  const sfx = {
    jump: () => beep(480, 820, 0.12),
    crash: () => beep(220, 50, 0.35, "sawtooth", 0.1),
    level: () => { beep(523, 523, 0.1); setTimeout(() => beep(659, 659, 0.1), 110); setTimeout(() => beep(784, 1046, 0.22), 220); },
  };

  // ---- Game state
  const S = { state: "home", mode: "easy", level: 0, score: 0, levelStartScore: 0, passed: 0, attempts: 1, totalAttempts: 0,
    phys: SJ.start(), angle: 0, held: false, buffer: 0, banner: 0, sparks: [], acc: 0, steps: 0 };
  Object.defineProperty(S, "worldX", { get: () => S.phys.worldX }); // used by the test
  Object.defineProperty(S, "player", { get: () => S.phys });
  window.__sj = S;
  const levels = () => MODES[S.mode];
  const lvl = () => levels()[S.level];

  function show(id) { for (const s of ["home", "game", "over"]) $(s).hidden = s !== id; }
  function setBanner(text, secs) { $("banner").textContent = text; $("banner").hidden = false; S.banner = secs; }

  function startLevel(i, retry) {
    S.level = i; window.__sjObs = lvl().obs; S.passed = 0; S.levelStartScore = S.score;
    if (!retry) S.attempts = 1;
    S.phys = SJ.start(); S.angle = 0; S.buffer = 0; S.sparks = []; S.acc = 0; S.steps = 0; S.held = false;
    $("lvl").textContent = i + 1; $("lvlCount").textContent = levels().length; $("score").textContent = S.score;
    $("lvlName").textContent = S.mode === "hard" ? lvl().name : "";
    $("attempt").textContent = S.attempts; $("attemptWrap").hidden = S.mode !== "hard";
    setBanner(retry ? "Attempt " + S.attempts : i === 0 && S.mode === "easy" ? "Go!" : (S.mode === "hard" ? lvl().name : "Level " + (i + 1)) + "!", retry ? 0.6 : 1.1);
    S.state = "play"; show("game"); last = 0; if (!running) { running = true; requestAnimationFrame(loop); }
  }
  function newGame(mode) { S.mode = mode || S.mode; S.score = 0; S.totalAttempts = 1; startLevel(0); }

  function gameOver(win) {
    S.state = "over";
    const best = Math.max(store.get(bestKey()), S.score); store.set(bestKey(), best);
    $("finalScore").textContent = S.score; $("bestOver").textContent = best; paintBests();
    $("hOver").textContent = win ? "You win! 🎉" : "Game over";
    $("overMsg").textContent = win
      ? (S.mode === "hard" ? `You beat Hard mode in ${S.totalAttempts} attempts. Legend.` : "You finished all 3 levels. Ready for Hard mode?")
      : "You hit an obstacle. Try again!";
    $("restartBtn").dataset.win = win ? "1" : "";
    $("hardFromOver").hidden = !(win && S.mode === "easy");
    show("over"); $("restartBtn").focus();
  }

  function press() {
    if (S.phys.onGround) S.buffer = 0.001; // jump on the next physics step
    else S.buffer = 0.13;                  // pressed just before landing: jump as soon as we land
  }

  function crash() {
    sfx.crash();
    if (!reduced) for (let i = 0; i < 18; i++) S.sparks.push({ x: PX + SIZE / 2, y: S.phys.y + SIZE / 2, vx: (Math.random() - 0.5) * 500, vy: (Math.random() - 0.8) * 500, t: 0.6 });
    S.state = "crashing";
    if (S.mode === "hard") {
      // Hard mode: straight back in, same level, attempt +1
      setTimeout(() => { if (S.state !== "crashing") return; S.attempts++; S.totalAttempts++; S.score = S.levelStartScore; startLevel(S.level, true); }, reduced ? 200 : 600);
    } else setTimeout(() => gameOver(false), reduced ? 150 : 550);
  }

  // ---- Main loop: draw every frame, physics in fixed 1/120 s steps
  let last = 0, running = false;
  function loop(ts) {
    if (S.state !== "play" && S.state !== "crashing") { running = false; return; }
    const dt = last ? Math.min((ts - last) / 1000, 1 / 20) : 0; last = ts;
    if (S.state === "play") { S.acc += dt; while (S.acc >= DT && S.state === "play") { S.acc -= DT; update(); } }
    S.sparks.forEach((k) => { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += GRAV * 0.5 * dt; k.t -= dt; });
    S.sparks = S.sparks.filter((k) => k.t > 0);
    if (S.banner > 0) { S.banner -= dt; if (S.banner <= 0) $("banner").hidden = true; }
    draw();
    requestAnimationFrame(loop);
  }

  function update() {
    const L = lvl(), p = S.phys;
    // test hook: a perfect run from check-levels.js (step numbers to jump on)
    const auto = window.__sjAuto && window.__sjAuto[S.level];
    const want = auto ? auto.includes(S.steps) : (S.held || S.buffer > 0);
    SJ.step(p, L, want);
    S.steps++;
    if (p.jumped) { S.buffer = 0; sfx.jump(); }
    else if (S.buffer > 0) S.buffer -= DT;
    if (p.dead) return crash();
    S.angle = p.onGround ? Math.round(S.angle / 90) * 90 : S.angle + (reduced ? 0 : 420 * DT);

    // points for every obstacle passed
    const left = p.worldX + PX;
    const passedNow = L.obs.filter((o) => o.x + o.w < left).length;
    if (passedNow > S.passed) { S.score += passedNow - S.passed; S.passed = passedNow; $("score").textContent = S.score; }
    $("bar").style.width = Math.min(100, (p.worldX / L.end) * 100) + "%";

    if (p.won) {
      S.score += S.mode === "hard" ? 25 : 10; sfx.level();
      if (S.level + 1 < levels().length) startLevel(S.level + 1);
      else gameOver(true);
    }
  }

  // ---- Drawing (all original shapes)
  const stars = Array.from({ length: 40 }, (_, i) => ({ x: (i * 137) % W, y: (i * 61) % 260, r: 1 + (i % 3) }));
  function glow(c, b) { ctx.shadowColor = c; ctx.shadowBlur = b; }
  function draw() {
    const L = lvl(), wx = S.phys.worldX, hard = S.mode === "hard";
    const floorC = hard ? "#ff3d7f" : "#39ff88", spikeC = hard ? "#ffb020" : "#b04bff", spikeEdge = hard ? "#ffe2a8" : "#e3b8ff";
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = hard ? "#8a2b5c" : "#6c4bbf";
    for (const s of stars) { const x = ((s.x - wx * 0.1) % W + W) % W; ctx.fillRect(x, s.y, s.r, s.r); }
    ctx.strokeStyle = hard ? "#4a0f2e" : "#2a1260"; ctx.lineWidth = 2;
    for (let gx = -((wx * 0.6) % 50); gx < W; gx += 50) { ctx.beginPath(); ctx.moveTo(gx, GROUND); ctx.lineTo(gx - 40, H); ctx.stroke(); }
    ctx.fillStyle = hard ? "#2a0718" : "#1a0b3d"; ctx.fillRect(0, GROUND, W, H - GROUND);
    glow(floorC, 12); ctx.strokeStyle = floorC; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();

    for (const o of L.obs) {
      const x = o.x - wx;
      if (x + o.w < -60 || x > W + 60) continue;
      if (o.type === "spike") {
        const base = GROUND - o.lift;
        glow(spikeC, 14); ctx.fillStyle = spikeC; ctx.strokeStyle = spikeEdge; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + o.w / 2, base - o.h); ctx.lineTo(x + o.w, base); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        const top = GROUND - o.lift - o.h;
        if (o.ceiling) {
          glow("#ff3d3d", 10); ctx.fillStyle = "#3d0a0a"; ctx.strokeStyle = "#ff3d3d"; ctx.lineWidth = 3;
          ctx.fillRect(x, top, o.w, o.h); ctx.strokeRect(x + 1.5, top + 1.5, o.w - 3, o.h - 3);
          // hanging chains so it reads as "roof, don't jump"
          ctx.shadowBlur = 0; ctx.strokeStyle = "#ff3d3d55"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x + 8, 0); ctx.lineTo(x + 8, top); ctx.moveTo(x + o.w - 8, 0); ctx.lineTo(x + o.w - 8, top); ctx.stroke();
        } else {
          glow(floorC, 10); ctx.fillStyle = hard ? "#3d1230" : "#123d2a"; ctx.strokeStyle = floorC; ctx.lineWidth = 3;
          ctx.fillRect(x, top, o.w, o.h); ctx.strokeRect(x + 1.5, top + 1.5, o.w - 3, o.h - 3);
        }
      }
    }
    // finish flag
    const fx = L.end - wx + PX;
    if (fx < W + 40) {
      glow("#39ff88", 10); ctx.fillStyle = "#39ff88"; ctx.fillRect(fx, GROUND - 110, 6, 110);
      ctx.beginPath(); ctx.moveTo(fx + 6, GROUND - 110); ctx.lineTo(fx + 52, GROUND - 92); ctx.lineTo(fx + 6, GROUND - 74); ctx.fill();
    }
    // player square
    if (S.state === "play") {
      const p = S.phys;
      ctx.save(); ctx.translate(PX + SIZE / 2, p.y + SIZE / 2); ctx.rotate((S.angle * Math.PI) / 180);
      glow("#18d4ff", 18); ctx.fillStyle = "#18d4ff"; ctx.fillRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE);
      ctx.shadowBlur = 0; ctx.fillStyle = "#0a0118"; ctx.fillRect(-10, -8, 7, 7); ctx.fillRect(4, -8, 7, 7); ctx.fillRect(-9, 6, 18, 4);
      ctx.restore();
    }
    for (const k of S.sparks) { glow("#18d4ff", 8); ctx.fillStyle = k.t > 0.3 ? "#18d4ff" : spikeC; ctx.fillRect(k.x, k.y, 6, 6); }
    ctx.shadowBlur = 0;
  }

  // ---- Controls
  const down = (e) => { if (S.state !== "play") return; if (e) e.preventDefault(); S.held = true; press(); };
  const release = () => { S.held = false; };
  addEventListener("keydown", (e) => {
    if (["Space", "ArrowUp", "KeyW"].includes(e.code)) { if (S.state === "play") { if (!e.repeat) down(e); else e.preventDefault(); } }
  });
  addEventListener("keyup", (e) => { if (["Space", "ArrowUp", "KeyW"].includes(e.code)) release(); });
  for (const el of [cv, $("jumpBtn")]) {
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", release); el.addEventListener("pointercancel", release); el.addEventListener("pointerleave", release);
  }
  $("jumpBtn").addEventListener("click", (e) => e.preventDefault()); // keyboard Enter on the button
  $("jumpBtn").addEventListener("keydown", (e) => { if (e.key === "Enter") { down(e); setTimeout(release, 80); } });

  $("playBtn").addEventListener("click", () => newGame("easy"));
  $("hardBtn").addEventListener("click", () => newGame("hard"));
  $("hardFromOver").addEventListener("click", () => newGame("hard"));
  $("restartBtn").addEventListener("click", () => {
    if ($("restartBtn").dataset.win) return newGame();
    S.score = S.levelStartScore; startLevel(S.level); // try the same level again
  });
  const paintBests = () => { $("bestHome").textContent = store.get("sj-best"); $("bestHard").textContent = store.get("sj-best-hard"); };
  const goHome = () => { S.state = "home"; paintBests(); show("home"); $("playBtn").focus(); };
  $("homeBtn").addEventListener("click", goHome);
  $("homeFromGame").addEventListener("click", goHome);
  const paintSound = () => { $("soundBtn").textContent = soundOn ? "🔊 Sound on" : "🔇 Sound off"; $("soundBtn").setAttribute("aria-pressed", String(soundOn)); };
  $("soundBtn").addEventListener("click", () => { soundOn = !soundOn; store.setSound(soundOn); paintSound(); });
  document.addEventListener("visibilitychange", () => { last = 0; }); // no big jump in time after the tab comes back

  paintBests(); paintSound();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();

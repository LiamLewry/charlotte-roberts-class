// Shape Jump - an original shape-jumping game (Alex's improved prompt).
// Logical world is 800 x 400; the canvas scales to fit the screen.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cv = $("cv"), ctx = cv.getContext("2d");
  const W = innerWidth < 600 ? 560 : 800, H = 400, GROUND = 330, SIZE = 36, PX = 150;
  cv.width = W; // phones: zoom in so the shapes are bigger
  const GRAV = 2200, JUMP_V = -700;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Levels: s = spike (triangle), b = block you can land on. x = distance from the start.
  const LEVELS = [
    { speed: 300, items: "s700 s1100 b1500 s1900 s2300 s2336 b2700 s3100 s3500 s3536", end: 3900 },
    { speed: 360, items: "s700 s1050 s1086 b1400 b1444 s1800 s2150 s2186 b2500 s2760 s3050 s3086 s3122 s3450", end: 3850 },
    { speed: 420, items: "s700 s1000 s1036 b1300 s1600 s1900 s1936 s1972 b2250 b2294 s2650 s2950 s2986 s3250 s3550 s3586 s3622 b3900 s4250", end: 4650 },
  ].map((l) => ({ ...l, obs: l.items.split(" ").map((t) => {
    const type = t[0] === "s" ? "spike" : "block", x = +t.slice(1);
    return type === "spike" ? { type, x, w: 36, h: 36 } : { type, x, w: 44, h: 44 };
  }) }));

  // ---- Saved best score (works even if storage is blocked).
  const store = {
    get() { try { return +localStorage.getItem("sj-best") || 0; } catch { return 0; } },
    set(v) { try { localStorage.setItem("sj-best", String(v)); } catch {} },
    sound() { try { return localStorage.getItem("sj-sound") !== "off"; } catch { return true; } },
    setSound(on) { try { localStorage.setItem("sj-sound", on ? "on" : "off"); } catch {} },
  };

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
  const S = { state: "home", level: 0, score: 0, levelStartScore: 0, worldX: 0, passed: 0,
    player: { y: GROUND - SIZE, vy: 0, onGround: true, angle: 0 }, held: false, buffer: 0, banner: 0, sparks: [] };
  window.__sj = S; window.__sjObs = LEVELS[0].obs; // used by the test

  function show(id) {
    for (const s of ["home", "game", "over"]) $(s).hidden = s !== id;
  }
  function setBanner(text, secs) { $("banner").textContent = text; $("banner").hidden = false; S.banner = secs; }

  function startLevel(i) {
    S.level = i; window.__sjObs = LEVELS[i].obs; S.worldX = 0; S.passed = 0; S.levelStartScore = S.score;
    Object.assign(S.player, { y: GROUND - SIZE, vy: 0, onGround: true, angle: 0 });
    S.buffer = 0; S.sparks = [];
    $("lvl").textContent = i + 1; $("score").textContent = S.score;
    setBanner(i === 0 ? "Go!" : "Level " + (i + 1) + "!", 1.1);
    S.state = "play"; show("game"); last = 0; if (!running) { running = true; requestAnimationFrame(loop); }
  }
  function newGame() { S.score = 0; startLevel(0); }

  function gameOver(win) {
    S.state = "over";
    const best = Math.max(store.get(), S.score); store.set(best);
    $("finalScore").textContent = S.score; $("bestOver").textContent = best; $("bestHome").textContent = best;
    $("hOver").textContent = win ? "You win! 🎉" : "Game over";
    $("overMsg").textContent = win ? "You finished all 3 levels." : "You hit an obstacle. Try again!";
    $("restartBtn").dataset.win = win ? "1" : "";
    show("over"); $("restartBtn").focus();
  }

  function jump() {
    const p = S.player;
    if (p.onGround) { p.vy = JUMP_V; p.onGround = false; S.buffer = 0; sfx.jump(); }
    else S.buffer = 0.13; // pressed just before landing: jump as soon as we land
  }

  function crash() {
    sfx.crash();
    if (!reduced) for (let i = 0; i < 18; i++) S.sparks.push({ x: PX + SIZE / 2, y: S.player.y + SIZE / 2, vx: (Math.random() - 0.5) * 500, vy: (Math.random() - 0.8) * 500, t: 0.6 });
    S.state = "crashing"; setTimeout(() => gameOver(false), reduced ? 150 : 550);
  }

  // ---- Main loop
  let last = 0, running = false;
  function loop(ts) {
    if (S.state !== "play" && S.state !== "crashing") { running = false; return; }
    const dt = last ? Math.min((ts - last) / 1000, 1 / 30) : 0; last = ts;
    if (S.state === "play") update(dt);
    S.sparks.forEach((k) => { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += GRAV * 0.5 * dt; k.t -= dt; });
    S.sparks = S.sparks.filter((k) => k.t > 0);
    if (S.banner > 0) { S.banner -= dt; if (S.banner <= 0) $("banner").hidden = true; }
    draw();
    requestAnimationFrame(loop);
  }

  function update(dt) {
    const L = LEVELS[S.level], p = S.player;
    S.worldX += L.speed * dt;
    const prevBottom = p.y + SIZE;
    p.vy += GRAV * dt; p.y += p.vy * dt; p.onGround = false;
    if (p.y + SIZE >= GROUND) { p.y = GROUND - SIZE; p.vy = 0; p.onGround = true; }
    if (S.buffer > 0) S.buffer -= dt;

    const left = S.worldX + PX, right = left + SIZE;
    for (const o of L.obs) {
      if (o.x > right + 2 || o.x + o.w < left - 2) continue;
      if (o.type === "block") {
        const top = GROUND - o.h, bottom = p.y + SIZE;
        if (right > o.x + 2 && left < o.x + o.w - 2) {
          if (prevBottom <= top + 2 && bottom >= top && p.vy >= 0) { p.y = top - SIZE; p.vy = 0; p.onGround = true; }
          else if (bottom > top + 6) return crash(); // hit the side of the block
        }
      } else {
        // spike: a smaller box inside the triangle, so near-misses feel fair
        const sx1 = o.x + 11, sx2 = o.x + o.w - 11, sTop = GROUND - o.h + 14;
        if (right > sx1 && left < sx2 && p.y + SIZE > sTop) return crash();
      }
    }
    if (p.onGround && (S.held || S.buffer > 0)) jump();
    p.angle = p.onGround ? Math.round(p.angle / 90) * 90 : p.angle + (reduced ? 0 : 420 * dt);

    // points for every obstacle passed
    const passedNow = L.obs.filter((o) => o.x + o.w < left).length;
    if (passedNow > S.passed) { S.score += passedNow - S.passed; S.passed = passedNow; $("score").textContent = S.score; }
    $("bar").style.width = Math.min(100, (S.worldX / L.end) * 100) + "%";

    if (S.worldX >= L.end) {
      S.score += 10; sfx.level();
      if (S.level + 1 < LEVELS.length) startLevel(S.level + 1);
      else gameOver(true);
    }
  }

  // ---- Drawing (all original shapes)
  const stars = Array.from({ length: 40 }, (_, i) => ({ x: (i * 137) % W, y: (i * 61) % 260, r: 1 + (i % 3) }));
  function glow(c, b) { ctx.shadowColor = c; ctx.shadowBlur = b; }
  function draw() {
    const L = LEVELS[S.level];
    ctx.clearRect(0, 0, W, H);
    // stars drift slowly (parallax)
    ctx.fillStyle = "#6c4bbf";
    for (const s of stars) { const x = ((s.x - S.worldX * 0.1) % W + W) % W; ctx.fillRect(x, s.y, s.r, s.r); }
    // grid lines on the floor
    ctx.strokeStyle = "#2a1260"; ctx.lineWidth = 2;
    for (let gx = -((S.worldX * 0.6) % 50); gx < W; gx += 50) { ctx.beginPath(); ctx.moveTo(gx, GROUND); ctx.lineTo(gx - 40, H); ctx.stroke(); }
    ctx.fillStyle = "#1a0b3d"; ctx.fillRect(0, GROUND, W, H - GROUND);
    glow("#39ff88", 12); ctx.strokeStyle = "#39ff88"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();

    // obstacles
    for (const o of L.obs) {
      const x = o.x - S.worldX;
      if (x < -60 || x > W + 60) continue;
      if (o.type === "spike") {
        glow("#b04bff", 14); ctx.fillStyle = "#b04bff"; ctx.strokeStyle = "#e3b8ff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x + o.w / 2, GROUND - o.h); ctx.lineTo(x + o.w, GROUND); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        glow("#39ff88", 10); ctx.fillStyle = "#123d2a"; ctx.strokeStyle = "#39ff88"; ctx.lineWidth = 3;
        ctx.fillRect(x, GROUND - o.h, o.w, o.h); ctx.strokeRect(x + 1.5, GROUND - o.h + 1.5, o.w - 3, o.h - 3);
      }
    }
    // finish flag
    const fx = L.end - S.worldX + PX;
    if (fx < W + 40) {
      glow("#39ff88", 10); ctx.fillStyle = "#39ff88"; ctx.fillRect(fx, GROUND - 110, 6, 110);
      ctx.beginPath(); ctx.moveTo(fx + 6, GROUND - 110); ctx.lineTo(fx + 52, GROUND - 92); ctx.lineTo(fx + 6, GROUND - 74); ctx.fill();
    }
    // player square
    if (S.state === "play") {
      const p = S.player;
      ctx.save(); ctx.translate(PX + SIZE / 2, p.y + SIZE / 2); ctx.rotate((p.angle * Math.PI) / 180);
      glow("#18d4ff", 18); ctx.fillStyle = "#18d4ff"; ctx.fillRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE);
      ctx.shadowBlur = 0; ctx.fillStyle = "#0a0118"; ctx.fillRect(-10, -8, 7, 7); ctx.fillRect(4, -8, 7, 7); ctx.fillRect(-9, 6, 18, 4);
      ctx.restore();
    }
    // crash sparks
    for (const k of S.sparks) { glow("#18d4ff", 8); ctx.fillStyle = k.t > 0.3 ? "#18d4ff" : "#b04bff"; ctx.fillRect(k.x, k.y, 6, 6); }
    ctx.shadowBlur = 0;
  }

  // ---- Controls
  const press = (e) => { if (S.state !== "play") return; if (e) e.preventDefault(); S.held = true; jump(); };
  const release = () => { S.held = false; };
  addEventListener("keydown", (e) => {
    if (["Space", "ArrowUp", "KeyW"].includes(e.code)) { if (S.state === "play") { if (!e.repeat) press(e); else e.preventDefault(); } }
  });
  addEventListener("keyup", (e) => { if (["Space", "ArrowUp", "KeyW"].includes(e.code)) release(); });
  for (const el of [cv, $("jumpBtn")]) {
    el.addEventListener("pointerdown", press);
    el.addEventListener("pointerup", release); el.addEventListener("pointercancel", release); el.addEventListener("pointerleave", release);
  }
  $("jumpBtn").addEventListener("click", (e) => e.preventDefault()); // keyboard Enter on the button
  $("jumpBtn").addEventListener("keydown", (e) => { if (e.key === "Enter") { press(e); setTimeout(release, 80); } });

  $("playBtn").addEventListener("click", newGame);
  $("restartBtn").addEventListener("click", () => {
    if ($("restartBtn").dataset.win) return newGame();
    S.score = S.levelStartScore; startLevel(S.level); // try the same level again
  });
  const goHome = () => { S.state = "home"; $("bestHome").textContent = store.get(); show("home"); $("playBtn").focus(); };
  $("homeBtn").addEventListener("click", goHome);
  $("homeFromGame").addEventListener("click", goHome);
  const paintSound = () => { $("soundBtn").textContent = soundOn ? "🔊 Sound on" : "🔇 Sound off"; $("soundBtn").setAttribute("aria-pressed", String(soundOn)); };
  $("soundBtn").addEventListener("click", () => { soundOn = !soundOn; store.setSound(soundOn); paintSound(); });
  document.addEventListener("visibilitychange", () => { last = 0; }); // no big jump in time after the tab comes back

  $("bestHome").textContent = store.get(); paintSound();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();

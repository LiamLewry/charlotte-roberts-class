// Level checker. node check-levels.js
// Tries every jump timing on every level (same physics as the game) and proves each level can be beaten.
// Also measures each jump's "window": how long you have to press. Smaller = harder.
// Writes level-plans.json (the perfect run), which test.js uses to play the levels for real in a browser.
const SJ = require("./levels.js");
const fs = require("fs"), path = require("path");

const clone = (s) => ({ ...s });
const MIN_WINDOW_MS = 40; // anything tighter than this is unfair on a phone

function solveLevel(lvl) {
  const memo = new Map();
  const maxSteps = Math.ceil(lvl.end / (lvl.speed * SJ.DT)) + 5;
  // Can we still win from this state (on the ground, at step n)?
  function canWin(st, n) {
    // fly through the air with no choices
    while (!st.onGround) {
      SJ.step(st, lvl, false); n++;
      if (st.dead) return false; if (st.won) return true;
    }
    const key = n + "|" + st.y.toFixed(2);
    if (memo.has(key)) return memo.get(key);
    memo.set(key, false); // guard
    let ok = false;
    const a = SJ.step(clone(st), lvl, true);
    if (a.won) ok = true; else if (!a.dead && canWin(a, n + 1)) ok = true;
    if (!ok) { const b = SJ.step(clone(st), lvl, false); if (b.won) ok = true; else if (!b.dead && canWin(b, n + 1)) ok = true; }
    memo.set(key, ok);
    return ok;
  }

  // Walk the level. At each run along the ground find every step where jumping still lets you win.
  let st = SJ.start(), n = 0;
  const plan = [], windows = [];
  if (!canWin(clone(st), 0)) return { ok: false, plan, windows };
  while (!st.won) {
    if (n > maxSteps) return { ok: false, plan, windows, why: "ran too long" };
    if (!st.onGround) { SJ.step(st, lvl, false); n++; if (st.dead) return { ok: false, plan, windows, why: "died in the air at " + Math.round(st.worldX) }; continue; }
    // scan forward along the ground without jumping
    // Keep running without jumping for as long as that can still win. The jump you NEED is the
    // last run of good jump moments before that point (no pointless early hops).
    let good = [], run = [];
    let probe = clone(st), k = n, noJumpWins = false, offEdge = false;
    while (true) {
      const j = SJ.step(clone(probe), lvl, true);
      if (j.won || (!j.dead && canWin(j, k + 1))) run.push({ k, s: clone(probe) });
      else if (run.length) { good = run; run = []; }
      const next = SJ.step(clone(probe), lvl, false);
      if (next.won) { noJumpWins = true; break; }
      if (next.dead || !canWin(clone(next), k + 1)) break;
      probe = next; k++;
      if (!probe.onGround) { offEdge = true; break; } // ran off a block: no jump needed here
    }
    if (run.length) good = run;
    if (noJumpWins) break;
    if (offEdge) { st = probe; n = k; continue; }
    if (!good.length) return { ok: false, plan, windows, why: "no jump works near x=" + Math.round(st.worldX + SJ.PX) };
    const mid = good[Math.floor(good.length / 2)];
    windows.push({ x: Math.round(mid.s.worldX + SJ.PX), ms: Math.round(good.length * SJ.DT * 1000) });
    plan.push(mid.k);
    st = mid.s; n = mid.k;
    SJ.step(st, lvl, true); n++;
    if (st.dead) return { ok: false, plan, windows, why: "planned jump died" };
  }
  return { ok: true, plan, windows };
}

let bad = 0;
const plans = {};
for (const [mode, levels] of [["easy", SJ.EASY], ["hard", SJ.HARD]]) {
  plans[mode] = [];
  levels.forEach((lvl, i) => {
    const r = solveLevel(lvl);
    plans[mode].push(r.plan);
    const ms = r.windows.map((w) => w.ms), min = ms.length ? Math.min(...ms) : 0;
    const avg = ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : 0;
    const tight = r.windows.filter((w) => w.ms < MIN_WINDOW_MS);
    const pass = r.ok && !tight.length;
    if (!pass) bad++;
    console.log(`${pass ? "PASS" : "FAIL"} ${mode} ${i + 1} "${lvl.name}" speed ${lvl.speed}: ${r.ok ? "can be beaten" : "CANNOT be beaten (" + (r.why || "") + ")"}, ` +
      `${r.windows.length} jumps, tightest ${min} ms, average ${avg} ms` + (tight.length ? `, too tight at x=${tight.map((w) => w.x).join(",")}` : ""));
    if (process.env.VERBOSE) console.log("   " + r.windows.map((w) => w.x + ":" + w.ms).join("  "));
  });
}
fs.writeFileSync(path.join(__dirname, "level-plans.json"), JSON.stringify(plans));
console.log(bad ? `\n${bad} level(s) need fixing` : "\nALL LEVELS CAN BE BEATEN");
process.exit(bad ? 1 : 0);

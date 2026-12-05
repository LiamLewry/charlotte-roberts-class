// Shape Jump levels + physics, shared by the game (after.js) and the level checker (check-levels.js).
// Physics runs in fixed steps of 1/120 s, so the game plays the same on every computer and phone.
//
// Level code, one obstacle per word:
//   s700        spike (triangle) at x = 700
//   b1500       block 44 x 44 on the ground (you can land on it)
//   B1500       tall block 44 wide, 88 high
//   p2000:160@70  floating platform 160 wide, its bottom 70 above the ground (land on top, don't hit the bottom)
//   c2000:80@46   ceiling block 80 wide, bottom 46 above the ground: stay low and run under it
//   s700@44     a spike sitting on top of a block (lifted 44)
(function (root) {
  "use strict";
  const GROUND = 330, SIZE = 36, PX = 150, GRAV = 2200, JUMP_V = -700, DT = 1 / 120;

  function parse(items) {
    return items.trim().split(/\s+/).map((t) => {
      const m = /^([sbBpc])(\d+)(?::(\d+))?(?:@(\d+))?$/.exec(t);
      if (!m) throw new Error("Bad level word: " + t);
      const k = m[1], x = +m[2], lift = +(m[4] || 0);
      if (k === "s") return { type: "spike", x, w: 36, h: 36, lift };
      if (k === "b") return { type: "block", x, w: 44, h: 44, lift: 0 };
      if (k === "B") return { type: "block", x, w: 44, h: 88, lift: 0 };
      return { type: "block", x, w: +(m[3] || 120), h: k === "c" ? 40 : 16, lift, ceiling: k === "c" };
    }).sort((a, b) => a.x - b.x);
  }

  const L = (name, speed, end, items) => ({ name, speed, end, obs: parse(items) });

  const EASY = [
    L("Level 1", 300, 3900, "s700 s1100 b1500 s1900 s2300 s2336 b2700 s3100 s3500 s3536"),
    L("Level 2", 360, 3850, "s700 s1050 s1086 b1400 b1444 s1800 s2150 s2186 b2500 s2760 s3050 s3086 s3122 s3450"),
    L("Level 3", 420, 4650, "s700 s1000 s1036 b1300 s1600 s1900 s1936 s1972 b2250 b2294 s2650 s2950 s2986 s3250 s3550 s3586 s3622 b3900 s4250"),
  ];

  const HARD = [
    // 1. Fast triples and blocks with spikes straight after them
    L("Neon Rush", 480, 6200,
      "s800 s836 s872 s1350 s1386 b1800 s1844 s1880 s2350 s2386 s2422 b2900 b2944 s2988 s3024 s3500 s3800 s3836 s3872 " +
      "b4300 s4344 s4380 s4416 s4900 s4936 s5300 s5336 s5372"),
    // 2. Stairs: small block, tall block, spikes between the steps
    L("Stairway", 500, 6600,
      "s800 s836 b1300 B1500 s1544 s1580 s1616 b2100 B2300 B2344 s2388 s2424 s2460 s2900 s2936 s2972 " +
      "b3400 B3600 s3644 s3680 b4150 b4194 B4300 s4344 s4380 s4416 s4900 s4936 s4972 s5008 s5500 s5536"),
    // 3. Floating platforms over spike pits
    L("Sky Bridges", 520, 7000,
      "s800 s836 p1200:180@60 s1200 s1236 s1272 s1308 s1344 s1380 s1700 s1736 " +
      "p2200:140@70 p2520:140@110 s2200 s2236 s2272 s2308 s2344 s2380 s2416 s2452 s2488 s2524 s2560 s2596 s2632 " +
      "s3100 s3136 s3172 b3600 s3644 p3900:160@80 s3900 s3936 s3972 s4008 s4044 s4080 s4116 " +
      "s4500 s4536 b5000 B5044 s5088 s5124 s5160 s5800 s5836 s5872"),
    // 4. Ceilings: don't jump too early, then jump straight after
    L("Low Roof", 540, 7200,
      "s800 s836 c1200:160@46 s1420 s1456 s1900 s1936 s1972 c2400:240@46 s2700 s2736 s2772 " +
      "b3200 s3244 s3280 c3700:120@46 s3880 s3916 b4300 B4344 s4388 s4424 c5000:200@46 s5260 s5296 s5332 " +
      "s5800 s5836 s5872 s5908 s6400 s6436"),
    // 5. Everything, faster
    L("Final Run", 580, 8400,
      "s800 s836 s872 b1300 B1500 s1544 s1580 s1616 c2100:160@46 s2320 s2356 " +
      "p2800:160@70 s2800 s2836 s2872 s2908 s2944 s2980 s3016 s3052 s3500 s3536 s3572 " +
      "b4000 s4044 s4080 B4330 s4374 s4410 s4446 c4900:200@46 s5160 s5196 s5232 " +
      "p5700:150@70 p6050:150@110 s5700 s5736 s5772 s5808 s5844 s5880 s5916 s5952 s5988 s6024 s6060 s6096 s6132 s6168 " +
      "s6700 s6736 s6772 s6808 b7300 B7500 s7544 s7580 s7616 s8000 s8036"),
  ];

  // Fresh player state at the start of a level
  const start = () => ({ worldX: 0, y: GROUND - SIZE, vy: 0, onGround: true, dead: false, won: false });

  // One physics step. wantJump = jump is held or was just pressed. Returns the same object, changed.
  function step(st, lvl, wantJump) {
    if (st.dead || st.won) return st;
    if (st.onGround && wantJump) { st.vy = JUMP_V; st.onGround = false; st.jumped = true; } else st.jumped = false;
    const prevBottom = st.y + SIZE;
    st.worldX += lvl.speed * DT;
    st.vy += GRAV * DT; st.y += st.vy * DT; st.onGround = false;
    if (st.y + SIZE >= GROUND) { st.y = GROUND - SIZE; st.vy = 0; st.onGround = true; }
    const left = st.worldX + PX, right = left + SIZE;
    for (const o of lvl.obs) {
      if (o.x > right + 2) break;               // sorted by x: nothing further can touch us
      if (o.x + o.w < left - 2) continue;
      if (o.type === "block") {
        const top = GROUND - o.lift - o.h, under = GROUND - o.lift;
        if (right > o.x + 2 && left < o.x + o.w - 2) {
          const bottom = st.y + SIZE;
          if (!o.ceiling && prevBottom <= top + 2 && bottom >= top && st.vy >= 0) { st.y = top - SIZE; st.vy = 0; st.onGround = true; }
          else if (bottom > top + 6 && st.y < under - 4) { st.dead = true; return st; } // hit its side or underneath
        }
      } else {
        // spike: a smaller box inside the triangle, so near-misses feel fair
        const base = GROUND - o.lift, sx1 = o.x + 11, sx2 = o.x + o.w - 11, sTop = base - o.h + 14;
        if (right > sx1 && left < sx2 && st.y + SIZE > sTop && st.y < base) { st.dead = true; return st; }
      }
    }
    if (st.worldX >= lvl.end) st.won = true;
    return st;
  }

  const api = { GROUND, SIZE, PX, GRAV, JUMP_V, DT, EASY, HARD, start, step, parse };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SJ = api;
})(this);

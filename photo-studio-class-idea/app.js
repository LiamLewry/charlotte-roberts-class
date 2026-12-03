// Photo Studio — simple photo editor. Everything happens on this device.
// The photo is drawn on a <canvas>. It is never uploaded and never saved by the app.
"use strict";
(() => {
  const MAX_SIDE = 2000;      // big photos are made smaller than this (keeps phones fast)
  const PREVIEW_SIDE = 1200;  // size of the on-screen preview
  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const TEXT_FONT = getComputedStyle(document.documentElement).getPropertyValue("--font") || "sans-serif";

  const CROPS = { original: "Original", square: "Square", portrait: "Portrait", wide: "Wide" };
  const FILTERS = [
    { id: "none", name: "None" }, { id: "mono", name: "Mono" }, { id: "warm", name: "Warm" },
    { id: "cool", name: "Cool" }, { id: "vintage", name: "Vintage" }, { id: "pop", name: "Pop" },
    { id: "soft", name: "Soft" }, { id: "fade", name: "Fade" },
  ];
  const COLOURS = [
    { c: "#ffffff", n: "White" }, { c: "#111111", n: "Black" }, { c: "#ffcf5a", n: "Yellow" },
    { c: "#ff5a6e", n: "Red" }, { c: "#5ac8ff", n: "Blue" }, { c: "#6ee06e", n: "Green" }, { c: "#ff8ae0", n: "Pink" },
  ];
  const STICKERS = ["😎", "😂", "❤️", "⭐", "🔥", "🎉", "👍", "🌈", "☀️", "🐱", "🐶", "🍕", "⚽", "🎮", "👑", "💯", "✨", "🌸"];

  const fresh = () => ({ crop: "original", rot: 0, flip: false, b: 0, c: 0, s: 0, filter: "none", items: [] });

  // ---------- app state ----------
  let src = null;          // the (maybe made smaller) photo, as a canvas
  let srcVersion = 0;
  let state = fresh();
  let hist = [clone(state)], hi = 0;
  let selected = null;     // id of the picked word / sticker
  let nextId = 1;
  let tool = "crop";
  let textColour = COLOURS[0].c;
  let textSize = 0.08;     // fraction of the photo width
  let boxes = [];          // where each item sits on the preview (for tapping)
  let baseCache = { key: "", canvas: null };

  const view = $("view"), vctx = view.getContext("2d");

  // ---------- small helpers ----------
  let toastTimer;
  function toast(msg, isError) {
    const t = $("toast");
    t.textContent = msg; t.className = "toast show" + (isError ? " error" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = "toast"; }, 3200);
  }
  const findItem = (id) => state.items.find((i) => i.id === id);

  // ---------- history (undo / redo) ----------
  function commit() {
    hist = hist.slice(0, hi + 1);
    hist.push(clone(state));
    if (hist.length > 80) hist.shift();
    hi = hist.length - 1;
    syncUI();
  }
  function undo() {
    if (hi === 0) { toast("Nothing more to undo."); return; }
    hi--; state = clone(hist[hi]); afterJump();
  }
  function redo() {
    if (hi >= hist.length - 1) { toast("Nothing to redo."); return; }
    hi++; state = clone(hist[hi]); afterJump();
  }
  function afterJump() {
    if (selected && !findItem(selected)) selected = null;
    syncUI(); render();
  }

  // ---------- colour maths ----------
  // Change every pixel: brightness, contrast, colour, then the filter.
  function applyPixels(ctx, w, h, st, filterId) {
    const f = filterId || st.filter;
    if (!st.b && !st.c && !st.s && f === "none") return;
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    const bAdd = st.b * 1.2;
    const C = st.c * 1.28, cf = (259 * (C + 255)) / (255 * (259 - C));
    const sk = 1 + st.s / 100;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2], y;
      if (bAdd) { r += bAdd; g += bAdd; b += bAdd; }
      if (C) { r = cf * (r - 128) + 128; g = cf * (g - 128) + 128; b = cf * (b - 128) + 128; }
      if (sk !== 1) { y = 0.299 * r + 0.587 * g + 0.114 * b; r = y + (r - y) * sk; g = y + (g - y) * sk; b = y + (b - y) * sk; }
      switch (f) {
        case "mono": y = 0.299 * r + 0.587 * g + 0.114 * b; r = g = b = y; break;
        case "warm": r = r * 1.08 + 14; g = g * 1.02 + 4; b = b * 0.86; break;
        case "cool": r = r * 0.88; g = g * 0.99 + 4; b = b * 1.1 + 16; break;
        case "vintage": {
          const tr = 0.393 * r + 0.769 * g + 0.189 * b, tg = 0.349 * r + 0.686 * g + 0.168 * b, tb = 0.272 * r + 0.534 * g + 0.131 * b;
          r = (r * 0.3 + tr * 0.7) * 0.86 + 22; g = (g * 0.3 + tg * 0.7) * 0.86 + 18; b = (b * 0.3 + tb * 0.7) * 0.86 + 14; break;
        }
        case "pop":
          y = 0.299 * r + 0.587 * g + 0.114 * b; r = y + (r - y) * 1.6; g = y + (g - y) * 1.6; b = y + (b - y) * 1.6;
          r = 1.2 * (r - 128) + 128; g = 1.2 * (g - 128) + 128; b = 1.2 * (b - 128) + 128; break;
        case "soft":
          y = 0.299 * r + 0.587 * g + 0.114 * b; r = y + (r - y) * 0.9; g = y + (g - y) * 0.9; b = y + (b - y) * 0.9;
          r = 0.82 * (r - 128) + 140; g = 0.82 * (g - 128) + 138; b = 0.82 * (b - 128) + 140; break;
        case "fade":
          y = 0.299 * r + 0.587 * g + 0.114 * b; r = y + (r - y) * 0.6; g = y + (g - y) * 0.6; b = y + (b - y) * 0.6;
          r = r * 0.78 + 50; g = g * 0.78 + 48; b = b * 0.78 + 52; break;
      }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; // Uint8ClampedArray keeps 0..255
    }
    ctx.putImageData(img, 0, 0);
  }

  // ---------- drawing ----------
  function geom(maxSide, st) {
    const turned = st.rot % 180 !== 0;
    const rw = turned ? src.height : src.width, rh = turned ? src.width : src.height;
    const aspect = { original: rw / rh, square: 1, portrait: 4 / 5, wide: 16 / 9 }[st.crop];
    let cw = rw, ch = rh;
    if (rw / rh > aspect) cw = rh * aspect; else ch = rw / aspect;
    const scale = Math.min(1, maxSide / Math.max(cw, ch));
    return { ow: Math.max(1, Math.round(cw * scale)), oh: Math.max(1, Math.round(ch * scale)), scale };
  }

  // The photo with crop, turn, flip, light and filter (no words or stickers yet).
  function makeBase(maxSide, st, filterId) {
    const g = geom(maxSide, st);
    const c = document.createElement("canvas"); c.width = g.ow; c.height = g.oh;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.save();
    ctx.translate(g.ow / 2, g.oh / 2);
    ctx.scale(g.scale, g.scale);
    if (st.flip) ctx.scale(-1, 1);
    ctx.rotate((st.rot * Math.PI) / 180);
    ctx.drawImage(src, -src.width / 2, -src.height / 2);
    ctx.restore();
    applyPixels(ctx, g.ow, g.oh, st, filterId);
    return c;
  }

  function drawItems(ctx, w, h, st, collect) {
    const out = [];
    for (const it of st.items) {
      const px = it.x * w, py = it.y * h, size = Math.max(6, it.size * w);
      ctx.save();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      let bw, bh;
      if (it.kind === "text") {
        ctx.font = "800 " + size + "px " + TEXT_FONT;
        const dark = isDark(it.color);
        ctx.lineJoin = "round"; ctx.lineWidth = Math.max(2, size * 0.14);
        ctx.strokeStyle = dark ? "rgba(255,255,255,.9)" : "rgba(0,0,0,.75)";
        ctx.strokeText(it.text, px, py);
        ctx.fillStyle = it.color; ctx.fillText(it.text, px, py);
        bw = ctx.measureText(it.text).width + size * 0.3; bh = size * 1.25;
      } else {
        ctx.font = size + "px " + EMOJI_FONT;
        ctx.fillText(it.text, px, py + size * 0.05);
        bw = Math.max(ctx.measureText(it.text).width, size) * 1.1; bh = size * 1.2;
      }
      ctx.restore();
      out.push({ id: it.id, x: (px - bw / 2) / w, y: (py - bh / 2) / h, w: bw / w, h: bh / h });
    }
    if (collect) boxes = out;
    return out;
  }
  function isDark(hex) {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 110;
  }

  function render() {
    if (!src) return;
    const key = JSON.stringify([srcVersion, state.crop, state.rot, state.flip, state.b, state.c, state.s, state.filter]);
    if (key !== baseCache.key) baseCache = { key, canvas: makeBase(PREVIEW_SIDE, state) };
    const base = baseCache.canvas;
    if (view.width !== base.width || view.height !== base.height) { view.width = base.width; view.height = base.height; }
    vctx.clearRect(0, 0, view.width, view.height);
    vctx.drawImage(base, 0, 0);
    drawItems(vctx, view.width, view.height, state, true);
    const sb = boxes.find((b) => b.id === selected);
    if (sb) {
      const lw = Math.max(2, view.width / 300);
      vctx.save(); vctx.lineWidth = lw * 2; vctx.strokeStyle = "rgba(0,0,0,.7)";
      vctx.strokeRect(sb.x * view.width, sb.y * view.height, sb.w * view.width, sb.h * view.height);
      vctx.setLineDash([lw * 5, lw * 4]); vctx.lineWidth = lw; vctx.strokeStyle = "#8fd4ff";
      vctx.strokeRect(sb.x * view.width, sb.y * view.height, sb.w * view.width, sb.h * view.height);
      vctx.restore();
    }
    view.classList.toggle("can-drag", state.items.length > 0);
    const words = state.items.filter((i) => i.kind === "text").length, stick = state.items.length - words;
    const fname = FILTERS.find((f) => f.id === state.filter).name;
    view.setAttribute("aria-label", "Your photo. Shape: " + CROPS[state.crop] + ". Filter: " + fname + ". " +
      words + (words === 1 ? " word box" : " word boxes") + ", " + stick + (stick === 1 ? " sticker." : " stickers.") +
      (selected ? " One item is picked: use arrow keys to move it." : ""));
    if (tool === "filters") drawThumbs();
  }

  // Small preview for each filter button.
  let thumbKey = "";
  function drawThumbs() {
    const key = JSON.stringify([srcVersion, state.crop, state.rot, state.flip, state.b, state.c, state.s]);
    if (key === thumbKey) return;
    thumbKey = key;
    for (const f of FILTERS) {
      const t = makeBase(140, state, f.id);
      const c = document.querySelector('.filter[data-filter="' + f.id + '"] canvas');
      c.width = t.width; c.height = t.height; c.getContext("2d").drawImage(t, 0, 0);
    }
  }

  // Full size picture, for saving.
  function makeFinal() {
    const c = makeBase(MAX_SIDE, state);
    drawItems(c.getContext("2d"), c.width, c.height, state, false);
    return c;
  }

  // ---------- opening a photo ----------
  async function decode(file) {
    if (window.createImageBitmap) {
      try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { /* try the old way */ }
    }
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("bad image")); };
      img.src = url;
    });
  }

  async function openFile(file) {
    if (!file) { toast("No photo picked. That's okay."); return; }
    const looksLikeImage = (file.type || "").startsWith("image/") || /\.(jpe?g|png|gif|webp|bmp|avif|heic|heif)$/i.test(file.name || "");
    if (!looksLikeImage) { toast("That file is not a photo. Try a JPG or PNG.", true); return; }
    toast("Opening your photo…");
    let img;
    try { img = await decode(file); } catch (e) { toast("Sorry, that photo would not open. Try a different one.", true); return; }
    useImage(img);
    if (img.close) img.close();
  }

  function useImage(img) {
    const w = img.width, h = img.height;
    if (!w || !h) { toast("Sorry, that photo would not open. Try a different one.", true); return; }
    const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.round(w * scale); c.height = Math.round(h * scale);
    const ctx = c.getContext("2d"); ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, c.width, c.height);
    src = c; srcVersion++; thumbKey = "";
    const note = $("sizeNote");
    if (scale < 1) {
      note.textContent = "Big photo made smaller so it runs smoothly: " + w + " × " + h + " → " + c.width + " × " + c.height + ".";
      note.hidden = false;
    } else note.hidden = true;
    state = fresh(); hist = [clone(state)]; hi = 0; selected = null;
    showEditor();
    setTool("crop");
    syncUI(); render();
    toast(scale < 1 ? "Photo ready. It was very big, so we made it smaller." : "Photo ready. Have fun!");
  }

  // A made-up picture (no real photo): sunset over hills.
  function makeSample() {
    const c = document.createElement("canvas"); c.width = 1600; c.height = 1200;
    const x = c.getContext("2d");
    const sky = x.createLinearGradient(0, 0, 0, 800);
    sky.addColorStop(0, "#3b5bdb"); sky.addColorStop(0.55, "#f783ac"); sky.addColorStop(1, "#ffd43b");
    x.fillStyle = sky; x.fillRect(0, 0, 1600, 1200);
    x.fillStyle = "#fff3bf"; x.beginPath(); x.arc(1100, 640, 170, 0, Math.PI * 2); x.fill();
    x.fillStyle = "rgba(255,255,255,.8)";
    [[300, 220, 1], [800, 160, 0.8], [1350, 260, 0.9]].forEach(([cx, cy, s]) => {
      for (const [dx, dy, r] of [[0, 0, 60], [60, -20, 70], [130, 0, 55], [65, 25, 60]]) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); x.fill(); }
    });
    x.fillStyle = "#2b8a3e"; x.beginPath(); x.moveTo(0, 820); x.quadraticCurveTo(450, 600, 900, 820); x.lineTo(900, 1200); x.lineTo(0, 1200); x.fill();
    x.fillStyle = "#2f9e44"; x.beginPath(); x.moveTo(500, 900); x.quadraticCurveTo(1150, 640, 1600, 860); x.lineTo(1600, 1200); x.lineTo(500, 1200); x.fill();
    x.fillStyle = "#1e6b30"; x.fillRect(0, 1050, 1600, 150);
    x.fillStyle = "#e8590c"; x.fillRect(260, 780, 220, 170);
    x.fillStyle = "#862e9c"; x.beginPath(); x.moveTo(240, 790); x.lineTo(370, 680); x.lineTo(500, 790); x.fill();
    x.fillStyle = "#ffe066"; x.fillRect(300, 820, 60, 60); x.fillRect(395, 860, 55, 90);
    return c;
  }

  // ---------- screens and tools ----------
  function showEditor() {
    $("start").hidden = true; $("editor").hidden = false; $("backBtn").hidden = true;
  }
  function showStart() {
    selected = null;
    $("editor").hidden = true; $("start").hidden = false; $("backBtn").hidden = !src;
    $("pickBtn").focus();
  }
  function setTool(name) {
    tool = name;
    document.querySelectorAll(".tool").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === name)));
    document.querySelectorAll(".panel").forEach((p) => { p.hidden = p.dataset.panel !== name; });
    if (name === "filters") drawThumbs();
  }

  function syncUI() {
    $("undoBtn").disabled = hi === 0;
    $("redoBtn").disabled = hi >= hist.length - 1;
    document.querySelectorAll("[data-crop]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.crop === state.crop)));
    document.querySelectorAll(".filter").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === state.filter)));
    $("flipBtn").setAttribute("aria-pressed", String(state.flip));
    for (const k of ["brightness", "contrast", "saturation"]) {
      const v = state[k[0]];
      $(k).value = v; $(k + "Out").textContent = (v > 0 ? "+" : "") + v;
    }
    const it = selected && findItem(selected);
    $("selbar").hidden = !it;
    if (it) {
      $("selName").textContent = it.kind === "text" ? "“" + it.text + "”" : it.text + " sticker";
      if (it.kind === "text") {
        textColour = it.color; textSize = it.size;
        if (document.activeElement !== $("textInput")) $("textInput").value = it.text;
      }
    }
    $("textSize").value = Math.round(textSize * 100); $("textSizeOut").textContent = Math.round(textSize * 100);
    document.querySelectorAll(".swatch").forEach((s) => s.setAttribute("aria-pressed", String(s.dataset.colour === textColour)));
  }

  function select(id) { selected = id; syncUI(); render(); }

  function addItem(kind, text, extra) {
    const n = state.items.length;
    const it = Object.assign({ id: "i" + nextId++, kind, text, x: 0.5 + ((n % 3) - 1) * 0.08, y: 0.5 + ((n % 3) - 1) * 0.08 }, extra);
    state.items.push(it);
    selected = it.id;
    commit(); render();
  }

  // ---------- build the buttons ----------
  const filterList = $("filterList");
  for (const f of FILTERS) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "filter"; b.dataset.filter = f.id; b.setAttribute("aria-pressed", "false");
    b.innerHTML = '<canvas aria-hidden="true" width="1" height="1"></canvas><span></span>';
    b.querySelector("span").textContent = f.name;
    b.addEventListener("click", () => {
      if (state.filter === f.id) return;
      state.filter = f.id; commit(); render();
      toast(f.id === "none" ? "Filter off." : f.name + " filter on.");
    });
    filterList.appendChild(b);
  }
  const sw = $("swatches");
  for (const col of COLOURS) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "swatch"; b.style.background = col.c; b.dataset.colour = col.c;
    b.setAttribute("aria-label", col.n); b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      textColour = col.c;
      const it = selected && findItem(selected);
      if (it && it.kind === "text") { it.color = col.c; commit(); render(); } else syncUI();
    });
    sw.appendChild(b);
  }
  const sl = $("stickerList");
  for (const e of STICKERS) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "sticker"; b.textContent = e; b.setAttribute("aria-label", "Add sticker " + e);
    b.addEventListener("click", () => { addItem("sticker", e, { size: 0.2 }); toast("Sticker added. Drag it to move it."); });
    sl.appendChild(b);
  }

  // ---------- wire up controls ----------
  $("pickBtn").addEventListener("click", () => $("pickFile").click());
  $("cameraBtn").addEventListener("click", () => $("pickCamera").click());
  for (const id of ["pickFile", "pickCamera"]) {
    const inp = $(id);
    inp.addEventListener("change", () => { const f = inp.files && inp.files[0]; inp.value = ""; openFile(f); });
    inp.addEventListener("cancel", () => toast("No photo picked. That's okay."));
  }
  $("sampleBtn").addEventListener("click", () => useImage(makeSample()));
  $("backBtn").addEventListener("click", () => { showEditor(); render(); });
  $("newBtn").addEventListener("click", showStart);
  $("undoBtn").addEventListener("click", undo);
  $("redoBtn").addEventListener("click", redo);
  $("resetBtn").addEventListener("click", () => {
    if (JSON.stringify(state) === JSON.stringify(fresh())) { toast("This is already the original photo."); return; }
    state = fresh(); selected = null; commit(); render();
    toast("Back to the original. Tap Undo to get your changes back.");
  });
  document.querySelectorAll(".tool").forEach((b) => b.addEventListener("click", () => setTool(b.dataset.tool)));

  document.querySelectorAll("[data-crop]").forEach((b) => b.addEventListener("click", () => {
    if (state.crop === b.dataset.crop) return;
    state.crop = b.dataset.crop; commit(); render();
  }));
  const turn = (d) => { state.rot = (state.rot + (state.flip ? -d : d) + 360) % 360; commit(); render(); };
  $("rotL").addEventListener("click", () => turn(-90));
  $("rotR").addEventListener("click", () => turn(90));
  $("flipBtn").addEventListener("click", () => { state.flip = !state.flip; commit(); render(); });

  for (const k of ["brightness", "contrast", "saturation"]) {
    const inp = $(k);
    let raf = 0;
    inp.addEventListener("input", () => {
      state[k[0]] = Number(inp.value);
      $(k + "Out").textContent = (state[k[0]] > 0 ? "+" : "") + state[k[0]];
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); });
    });
    inp.addEventListener("change", () => { state[k[0]] = Number(inp.value); if (JSON.stringify(state) !== JSON.stringify(hist[hi])) commit(); render(); });
  }

  // Words
  const textInput = $("textInput");
  $("addTextBtn").addEventListener("click", () => {
    const t = textInput.value.trim();
    if (!t) { toast("Type some words first.", true); textInput.focus(); return; }
    addItem("text", t, { color: textColour, size: textSize });
    toast("Words added. Drag them to move them.");
  });
  textInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("addTextBtn").click(); } });
  textInput.addEventListener("input", () => {
    const it = selected && findItem(selected);
    if (it && it.kind === "text" && textInput.value.trim()) { it.text = textInput.value; $("selName").textContent = "“" + it.text + "”"; render(); }
  });
  textInput.addEventListener("change", () => { const it = selected && findItem(selected); if (it && it.kind === "text" && JSON.stringify(state) !== JSON.stringify(hist[hi])) commit(); });
  const ts = $("textSize");
  ts.addEventListener("input", () => {
    textSize = Number(ts.value) / 100; $("textSizeOut").textContent = ts.value;
    const it = selected && findItem(selected);
    if (it && it.kind === "text") { it.size = textSize; render(); }
  });
  ts.addEventListener("change", () => { if (JSON.stringify(state) !== JSON.stringify(hist[hi])) commit(); });

  // Picked item bar
  const resize = (f) => { const it = findItem(selected); if (!it) return; it.size = clamp(it.size * f, 0.03, 0.9); commit(); render(); };
  $("smallerBtn").addEventListener("click", () => resize(0.85));
  $("biggerBtn").addEventListener("click", () => resize(1.18));
  $("deleteBtn").addEventListener("click", () => {
    state.items = state.items.filter((i) => i.id !== selected); selected = null; commit(); render(); toast("Deleted. Tap Undo to bring it back.");
  });
  $("doneBtn").addEventListener("click", () => { select(null); textInput.value = ""; });

  // ---------- drag words and stickers ----------
  let drag = null;
  function pointAt(e) {
    const r = view.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  }
  view.addEventListener("pointerdown", (e) => {
    const p = pointAt(e);
    const hit = [...boxes].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (!hit) { if (selected) select(null); return; }
    const it = findItem(hit.id);
    drag = { id: it.id, dx: it.x - p.x, dy: it.y - p.y, moved: false };
    view.setPointerCapture(e.pointerId); view.classList.add("dragging");
    select(it.id);
    e.preventDefault();
  });
  view.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const it = findItem(drag.id); if (!it) return;
    const p = pointAt(e);
    it.x = clamp(p.x + drag.dx, 0, 1); it.y = clamp(p.y + drag.dy, 0, 1); drag.moved = true;
    render();
  });
  const endDrag = () => { if (!drag) return; if (drag.moved) commit(); drag = null; view.classList.remove("dragging"); };
  view.addEventListener("pointerup", endDrag);
  view.addEventListener("pointercancel", endDrag);

  // Keyboard: arrows move the picked item, + and - resize, Delete removes.
  view.addEventListener("keydown", (e) => {
    const it = selected && findItem(selected);
    if (!it) {
      if (e.key === "Tab" || !state.items.length) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(state.items[state.items.length - 1].id); }
      return;
    }
    const step = e.shiftKey ? 0.1 : 0.02;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) { it.x = clamp(it.x + moves[e.key][0], 0, 1); it.y = clamp(it.y + moves[e.key][1], 0, 1); commit(); render(); }
    else if (e.key === "+" || e.key === "=") resize(1.18);
    else if (e.key === "-") resize(0.85);
    else if (e.key === "Delete" || e.key === "Backspace") $("deleteBtn").click();
    else if (e.key === "Escape") select(null);
    else return;
    e.preventDefault();
  });
  document.addEventListener("keydown", (e) => {
    if (!src || $("editor").hidden || e.target.tagName === "INPUT") return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
    else if ((e.ctrlKey || e.metaKey) && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); redo(); }
  });

  // ---------- save and share ----------
  const toBlob = (c, type) => new Promise((res) => c.toBlob(res, type, 0.92));
  const fileName = (ext) => {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    return "photo-studio-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + "." + ext;
  };
  async function save(type, ext) {
    selected = null; syncUI(); render();
    const blob = await toBlob(makeFinal(), type);
    if (!blob) { toast("Sorry, saving did not work. Try again.", true); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = fileName(ext);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("Saved! Look in your Downloads or Photos.");
  }
  $("savePng").addEventListener("click", () => save("image/png", "png"));
  $("saveJpg").addEventListener("click", () => save("image/jpeg", "jpg"));
  try {
    if (navigator.canShare && navigator.canShare({ files: [new File(["x"], "t.png", { type: "image/png" })] })) $("shareBtn").hidden = false;
  } catch (e) { /* no sharing on this browser */ }
  $("shareBtn").addEventListener("click", async () => {
    selected = null; syncUI(); render();
    const blob = await toBlob(makeFinal(), "image/png");
    try {
      await navigator.share({ files: [new File([blob], fileName("png"), { type: "image/png" })], title: "My photo" });
    } catch (e) {
      if (e && e.name !== "AbortError") toast("Sharing did not work. Try Save instead.", true);
    }
  });

  // Read-only peek for the automatic tests (test.js). Holds no photo data.
  window.__photoStudio = { state: () => clone(state), source: () => (src ? [src.width, src.height] : null), history: () => [hi, hist.length] };

  // ---------- offline ----------
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();

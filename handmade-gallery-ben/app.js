// Handmade Gallery - a calm art wall. No AI, no tracking, no servers.
// Art is stored on this device only (IndexedDB). Settings in localStorage.
"use strict";
(() => {
  const $ = (s) => document.querySelector(s);
  const MEDIUMS = ["Pencil", "Paint", "Ink", "Pen", "Digital (drawn by hand)", "Craft", "Collage", "Clay", "Mixed", "Other"];
  const MAX_SIDE = 1600;                 // longest side after resizing (pixels)
  const MAX_BYTES = 40 * 1024 * 1024;    // refuse files bigger than 40 MB
  const LS = { name: "hg-studio", theme: "hg-theme", seeded: "hg-seeded" };
  const DEFAULT_NAME = "My Studio";
  const HAND = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V5.5a1.5 1.5 0 0 1 3 0V12M17 9.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8l-3.1-3.8a1.6 1.6 0 0 1 2.5-2L8 15.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const badgeHTML = '<span class="badge">' + HAND + "Made by hand — no AI</span>";

  let art = [];            // every piece: {id,title,medium,year,note,fav,order,example,w,h,created,blob}
  const urls = new Map();  // id -> object URL for its picture
  let filter = "All", arranging = false;
  let lbList = [], lbIndex = 0, lastFocus = null;
  let editingId = null, pending = null, previewUrl = null;

  /* ---------------- Storage (IndexedDB) ---------------- */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open("handmade-gallery", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("art", { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction("art", mode), out = fn(t.objectStore("art"));
      t.oncomplete = () => res(out instanceof IDBRequest ? out.result : undefined);
      t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
  const getAll = () => tx("readonly", (s) => s.getAll());
  const putMany = (items) => tx("readwrite", (s) => { items.forEach((i) => s.put(i)); });
  const delMany = (ids) => tx("readwrite", (s) => { ids.forEach((id) => s.delete(id)); });
  const saveErr = (e) => (e && e.name === "QuotaExceededError")
    ? "Your device is full. Delete some pieces or free up space, then try again."
    : "Sorry, that did not save. Please try again.";

  /* ---------------- Small helpers ---------------- */
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const sorted = () => [...art].sort((a, b) => (b.fav - a.fav) || (a.order - b.order));
  const visible = () => sorted().filter((a) => filter === "All" || a.medium === filter);
  const metaText = (a) => [a.medium, a.year].filter(Boolean).join(" · ");
  function url(a) { if (!urls.has(a.id)) urls.set(a.id, URL.createObjectURL(a.blob)); return urls.get(a.id); }
  function dropUrl(id) { if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } }
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3200); }
  function renumber() { sorted().forEach((a, i) => { a.order = i; }); }

  /* ---------------- Studio name + theme ---------------- */
  const getName = () => localStorage.getItem(LS.name) || DEFAULT_NAME;
  function applyName() {
    const n = getName();
    $("#studioName").textContent = n;
    document.title = n + " · Handmade Gallery";
  }
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    const dark = t === "dark";
    $("#themeBtn").setAttribute("aria-pressed", String(dark));
    $("#themeIcon").textContent = dark ? "☀" : "☾";
    $("#themeText").textContent = dark ? "Light" : "Dark";
    $("#themeBtn").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", bg));
  }
  $("#themeBtn").addEventListener("click", () => {
    const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem(LS.theme, t); applyTheme(t);
  });

  /* ---------------- Gallery ---------------- */
  function renderChips() {
    const present = new Set(art.map((a) => a.medium));
    const list = ["All", ...MEDIUMS.filter((m) => present.has(m)), ...[...present].filter((m) => !MEDIUMS.includes(m))];
    if (!list.includes(filter)) filter = "All";
    const box = $("#chips"); box.textContent = "";
    if (list.length <= 2) return; // only one medium - no need to filter
    list.forEach((m) => {
      const b = el("button", "chip", m); b.type = "button"; b.dataset.medium = m;
      b.setAttribute("aria-pressed", String(m === filter));
      b.addEventListener("click", () => { filter = m; render(); });
      box.append(b);
    });
  }

  function card(a, i, list) {
    const wrap = el("article", "piece"); wrap.dataset.id = a.id;
    const open = el("button", "piece-open"); open.type = "button";
    open.setAttribute("aria-label", "Open " + a.title);
    const img = new Image(); img.src = url(a); img.alt = a.title + (a.medium ? ", " + a.medium : "");
    img.loading = "lazy"; if (a.w && a.h) { img.width = a.w; img.height = a.h; }
    open.append(img);
    open.addEventListener("click", () => { if (!arranging) openLightbox(a.id, open); });
    const cap = el("div", "piece-cap");
    const h = el("h2", "piece-title");
    if (a.fav) { const s = el("span", "fav-star", "★"); s.setAttribute("aria-label", "Favourite"); s.setAttribute("role", "img"); h.append(s); }
    h.append(document.createTextNode(a.title));
    cap.append(h, el("p", "piece-meta", metaText(a)));
    cap.insertAdjacentHTML("beforeend", badgeHTML);
    if (a.example) cap.append(el("p", "tag-example", "Example — replace me"));
    if (arranging) {
      const row = el("div", "arrange-row");
      const mk = (label, aria, fn, dis, key) => {
        const b = el("button", "btn", label); b.type = "button"; b.setAttribute("aria-label", aria + " " + a.title);
        b.dataset.act = key; b.disabled = dis; b.addEventListener("click", fn); row.append(b); return b;
      };
      const prev = list[i - 1], next = list[i + 1];
      mk("‹ Earlier", "Move earlier:", () => move(a.id, -1), !prev || prev.fav !== a.fav, "up");
      mk("Later ›", "Move later:", () => move(a.id, 1), !next || next.fav !== a.fav, "down");
      const f = mk(a.fav ? "★ Favourite" : "☆ Favourite", "Favourite:", () => toggleFav(a.id), false, "fav");
      f.setAttribute("aria-pressed", String(!!a.fav));
      cap.append(row);
    }
    wrap.append(open, cap);
    return wrap;
  }

  function render() {
    renderChips();
    const grid = $("#grid"), list = visible();
    grid.textContent = "";
    grid.classList.toggle("arranging", arranging);
    list.forEach((a, i) => grid.append(card(a, i, list)));
    pack();
    const none = art.length === 0;
    $("#empty").hidden = !none;
    $(".toolbar").hidden = none;
    $("#arrangeHelp").hidden = !arranging || none;
    const ab = $("#arrangeBtn"); ab.textContent = arranging ? "Done" : "Arrange"; ab.setAttribute("aria-pressed", String(arranging));
    $("#clearExamples").disabled = !art.some((a) => a.example);
  }

  // Masonry packing: each piece spans as many 4px rows as it is tall (+ a gap).
  function pack() {
    const grid = $("#grid"); if (!grid.offsetParent) return;
    const row = 4, gap = parseFloat(getComputedStyle(grid).columnGap) + 10;
    grid.querySelectorAll(".piece").forEach((p) => { p.style.gridRowEnd = "span " + Math.ceil((p.getBoundingClientRect().height + gap) / row); });
  }
  if ("ResizeObserver" in window) {
    let lastW = 0;
    new ResizeObserver(() => { const w = $("#grid").clientWidth; if (w !== lastW) { lastW = w; pack(); } }).observe($("#grid"));
  } else window.addEventListener("resize", pack);
  document.fonts && document.fonts.ready.then(pack);

  $("#arrangeBtn").addEventListener("click", () => { arranging = !arranging; render(); });

  async function move(id, dir) {
    const list = visible(), i = list.findIndex((a) => a.id === id), j = i + dir;
    if (j < 0 || j >= list.length || list[j].fav !== list[i].fav) return;
    renumber();
    const a = list[i], b = list[j];[a.order, b.order] = [b.order, a.order];
    try { await putMany([a, b]); } catch (e) { toast(saveErr(e)); }
    render();
    const key = dir < 0 ? "up" : "down";
    const btn = document.querySelector(`.piece[data-id="${id}"] [data-act="${key}"]`);
    (btn && !btn.disabled ? btn : document.querySelector(`.piece[data-id="${id}"] [data-act="fav"]`)).focus();
  }

  async function toggleFav(id, fromLightbox) {
    const a = art.find((x) => x.id === id); if (!a) return;
    a.fav = !a.fav;
    if (!a.fav) a.order = Math.max(-1, ...art.filter((x) => !x.fav).map((x) => x.order)) + 1;
    try { await putMany([a]); } catch (e) { toast(saveErr(e)); }
    toast(a.fav ? "Added to favourites. It now shows first." : "Removed from favourites.");
    render();
    if (fromLightbox) showLightbox();
    else { const b = document.querySelector(`.piece[data-id="${id}"] [data-act="fav"]`); if (b) b.focus(); }
  }

  /* ---------------- Lightbox ---------------- */
  const lb = $("#lightbox");
  function openLightbox(id, from) {
    lbList = visible().map((a) => a.id); lbIndex = Math.max(0, lbList.indexOf(id)); lastFocus = from || null;
    showLightbox(); lb.showModal(); $("#lbClose").focus();
  }
  function showLightbox() {
    const a = art.find((x) => x.id === lbList[lbIndex]); if (!a) { lb.close(); return; }
    const img = $("#lbImg"); img.src = url(a); img.alt = a.title + (a.medium ? ", " + a.medium : "");
    $("#lbTitle").textContent = a.title;
    $("#lbMeta").textContent = metaText(a);
    $("#lbNote").textContent = a.note || "";
    const bd = $("#lbBadges"); bd.innerHTML = badgeHTML;
    if (a.example) bd.append(el("span", "tag-example", "Example — replace me"));
    $("#lbCount").textContent = (lbIndex + 1) + " of " + lbList.length;
    const many = lbList.length > 1; $("#lbPrev").hidden = !many; $("#lbNext").hidden = !many;
    const f = $("#lbFav"); f.textContent = a.fav ? "★ Favourite" : "☆ Favourite"; f.setAttribute("aria-pressed", String(!!a.fav));
    $("#lbBig").hidden = !many;
    const pr = $("#lbPrice"); pr.hidden = !a.price; pr.textContent = a.price ? "For sale: £" + a.price + " · Ask the artist to buy" : "";
    document.dispatchEvent(new CustomEvent("hg:show", { detail: { id: a.id, title: a.title } }));   // round 2: stars + comments
  }
  const step = (d) => { if (lbList.length < 2) return; lbIndex = (lbIndex + d + lbList.length) % lbList.length; showLightbox(); };
  $("#lbPrev").addEventListener("click", () => step(-1));
  $("#lbNext").addEventListener("click", () => step(1));
  $("#lbLeft").addEventListener("click", () => step(-1));
  $("#lbRight").addEventListener("click", () => step(1));
  $("#lbClose").addEventListener("click", () => lb.close());
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  });
  lb.addEventListener("close", () => {
    if (lastFocus === null) return;
    const back = document.body.contains(lastFocus) ? lastFocus : document.querySelector(`.piece[data-id="${lbList[lbIndex]}"] .piece-open`);
    if (back) back.focus();
  });
  let touchX = null;
  $("#lbImg").addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  $("#lbImg").addEventListener("touchend", (e) => {
    if (touchX == null) return; const dx = e.changedTouches[0].clientX - touchX; touchX = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });
  $("#lbFav").addEventListener("click", () => toggleFav(lbList[lbIndex], true));
  $("#lbEdit").addEventListener("click", () => { const id = lbList[lbIndex]; lastFocus = null; lb.close(); location.hash = "#edit/" + id; });
  $("#lbDelete").addEventListener("click", async () => {
    const id = lbList[lbIndex], a = art.find((x) => x.id === id); if (!a) return;
    if (!(await ask("Delete this piece?", `"${a.title}" will be removed from your gallery. This cannot be undone.`, "Yes, delete"))) return;
    try { await delMany([id]); } catch (e) { toast(saveErr(e)); return; }
    art = art.filter((x) => x.id !== id); dropUrl(id);
    lbList = lbList.filter((x) => x !== id);
    toast("Deleted.");
    render();
    if (!lbList.length) { lastFocus = null; lb.close(); $("#main").focus(); return; }
    lbIndex = Math.min(lbIndex, lbList.length - 1); showLightbox();
    const card = document.querySelector(`.piece[data-id="${lbList[lbIndex]}"] .piece-open`); lastFocus = card;
  });

  /* ---------------- Confirm box ---------------- */
  const cf = $("#confirm");
  function ask(title, text, yes) {
    return new Promise((res) => {
      $("#cfTitle").textContent = title; $("#cfText").textContent = text; $("#cfYes").textContent = yes;
      cf.returnValue = "";
      cf.addEventListener("close", () => res(cf.returnValue === "yes"), { once: true });
      cf.showModal(); $("#cfNo").focus();
    });
  }
  $("#cfYes").addEventListener("click", () => cf.close("yes"));
  $("#cfNo").addEventListener("click", () => cf.close("no"));

  /* ---------------- Add / edit form ---------------- */
  const medSel = $("#medium");
  MEDIUMS.forEach((m) => medSel.append(new Option(m, m)));
  const fileMsg = (t) => { $("#fileMsg").textContent = t || ""; };

  function setPreview(src) {
    const p = $("#preview");
    if (src) { p.src = src; p.hidden = false; $("#dropText").hidden = true; }
    else { p.removeAttribute("src"); p.hidden = true; $("#dropText").hidden = false; }
  }

  function startForm(id) {
    const a = id ? art.find((x) => x.id === id) : null;
    editingId = a ? a.id : null; pending = null;
    if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
    $("#artForm").reset(); fileMsg("");
    $("#formTitle").textContent = a ? "Edit art" : "Add art";
    $("#saveBtn").textContent = a ? "Save changes" : "Save to gallery";
    $("#dropText").innerHTML = a ? "Tap to choose a new photo<br><small>or keep this one</small>" : "Tap to choose a photo<br><small>JPG, PNG, WEBP or GIF</small>";
    $("#title").value = a ? a.title : "";
    medSel.value = a && MEDIUMS.includes(a.medium) ? a.medium : (a ? "Other" : "Pencil");
    $("#year").value = a ? (a.year || "") : String(new Date().getFullYear());
    $("#note").value = a ? (a.note || "") : "";
    $("#price").value = a ? (a.price || "") : "";
    setPreview(a ? url(a) : null);
  }

  // Turn any picture into a small JPEG (longest side MAX_SIDE). Throws a friendly message.
  async function prepareImage(file) {
    if (!file) throw "Please choose a picture.";
    if (!file.type || !file.type.startsWith("image/")) throw "That file is not a picture. Please choose a photo (JPG, PNG, WEBP or GIF).";
    if (file.size > MAX_BYTES) throw "That picture is too big (over 40 MB). Please choose a smaller one.";
    const src = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => {
        const i = new Image(), t = setTimeout(() => rej(), 20000);
        i.onload = () => { clearTimeout(t); res(i); }; i.onerror = () => { clearTimeout(t); rej(); };
        i.src = src;
      }).catch(() => { throw "Sorry, that picture could not be opened. Try a JPG or PNG."; });
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) throw "Sorry, that picture could not be opened. Try a JPG or PNG.";
      const s = Math.min(1, MAX_SIDE / Math.max(w, h));
      const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
      const g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
      if (!blob) throw "Sorry, that picture could not be opened. Try a JPG or PNG.";
      return { blob, w: c.width, h: c.height };
    } finally { URL.revokeObjectURL(src); }
  }

  async function takeFile(file) {
    fileMsg(""); const save = $("#saveBtn"); save.disabled = true;
    $("#dropText").textContent = "Getting your picture ready…"; setPreview(null);
    try {
      pending = await prepareImage(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(pending.blob); setPreview(previewUrl);
    } catch (msg) {
      pending = null; fileMsg(typeof msg === "string" ? msg : "Sorry, that picture could not be opened.");
      $("#file").value = "";
      const a = editingId && art.find((x) => x.id === editingId);
      $("#dropText").innerHTML = "Tap to choose a photo<br><small>JPG, PNG, WEBP or GIF</small>";
      setPreview(a ? url(a) : null);
    } finally { save.disabled = false; }
  }
  $("#file").addEventListener("change", (e) => { const f = e.target.files[0]; if (f) takeFile(f); });
  $("#file").addEventListener("focus", () => $("#drop").classList.add("focus"));
  $("#file").addEventListener("blur", () => $("#drop").classList.remove("focus"));
  const drop = $("#drop");
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("focus"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("focus"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("focus"); const f = e.dataTransfer.files[0]; if (f) takeFile(f); });

  $("#artForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = $("#title").value.trim(), year = $("#year").value.trim();
    const a0 = editingId ? art.find((x) => x.id === editingId) : null;
    if (!a0 && !pending) { fileMsg("Please choose a picture first."); $("#file").focus(); return; }
    if (!title) { fileMsg("Please give your piece a title."); $("#title").focus(); return; }
    if (year && !/^\d{4}$/.test(year)) { fileMsg("Year should be 4 numbers, like 2025."); $("#year").focus(); return; }
    const price = $("#price").value.trim().replace(/^£/, "");
    if (price && !/^\d{1,5}(\.\d{2})?$/.test(price)) { fileMsg("Price should be a number, like 25 or 25.50."); $("#price").focus(); return; }
    const a = a0 ? { ...a0 } : {
      id: newId(), created: Date.now(), fav: false, example: false,
      order: Math.min(1, ...art.filter((x) => !x.fav).map((x) => x.order)) - 1,
    };
    Object.assign(a, { title, year, medium: medSel.value, note: $("#note").value.trim(), price });
    if (pending) Object.assign(a, { blob: pending.blob, w: pending.w, h: pending.h, example: false });
    try { await putMany([a]); } catch (err) { fileMsg(saveErr(err)); return; }
    if (pending) dropUrl(a.id);
    art = a0 ? art.map((x) => (x.id === a.id ? a : x)) : [...art, a];
    pending = null;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    toast(a0 ? "Changes saved." : "Saved to your gallery.");
    filter = "All";
    location.hash = "#gallery";
  });

  /* ---------------- About: name, backup, examples ---------------- */
  $("#nameForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const n = $("#nameInput").value.trim().slice(0, 40) || DEFAULT_NAME;
    localStorage.setItem(LS.name, n); $("#nameInput").value = n; applyName(); toast("Studio name saved.");
  });

  const blobToData = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
  function dataToBlob(d) {
    const [head, body] = d.split(","), type = head.slice(5).split(";")[0];
    const bin = atob(body), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type });
  }

  $("#exportBtn").addEventListener("click", async () => {
    if (!art.length) { toast("Nothing to back up yet."); return; }
    const pieces = await Promise.all(sorted().map(async (a) => ({
      id: a.id, title: a.title, medium: a.medium, year: a.year, note: a.note, fav: !!a.fav, order: a.order,
      example: !!a.example, w: a.w, h: a.h, created: a.created, image: await blobToData(a.blob),
    })));
    const data = { app: "handmade-gallery", version: 1, studio: getName(), exported: new Date().toISOString(), pieces };
    const link = el("a"); link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
    link.download = "gallery-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    toast("Backup saved: " + pieces.length + (pieces.length === 1 ? " piece." : " pieces.") + " Keep the file safe.");
  });

  $("#importBtn").addEventListener("click", () => $("#importFile").click());
  $("#importFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    let data;
    try { data = JSON.parse(await f.text()); } catch { data = null; }
    if (!data || data.app !== "handmade-gallery" || !Array.isArray(data.pieces)) { toast("That file is not a gallery backup."); return; }
    const have = new Set(art.map((a) => a.id)), add = [];
    let skipped = 0, base = art.length ? Math.max(...art.map((a) => a.order)) + 1 : 0;
    data.pieces.forEach((p, i) => {
      const id = p && p.id != null ? String(p.id) : newId();
      if (!p || have.has(id) || typeof p.image !== "string" || !/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/.test(p.image)) { skipped++; return; }
      let blob; try { blob = dataToBlob(p.image); } catch { skipped++; return; }
      have.add(id);
      add.push({
        id, blob, title: String(p.title || "Untitled").slice(0, 60), medium: String(p.medium || "Other").slice(0, 40),
        year: /^\d{4}$/.test(String(p.year)) ? String(p.year) : "", note: String(p.note || "").slice(0, 280),
        fav: !!p.fav, example: !!p.example, w: +p.w || 0, h: +p.h || 0, created: +p.created || Date.now(), order: base + i,
      });
    });
    if (add.length) { try { await putMany(add); } catch (err) { toast(saveErr(err)); return; } art = [...art, ...add]; renumber(); await putMany(art).catch(() => {}); }
    if (data.studio && getName() === DEFAULT_NAME) { localStorage.setItem(LS.name, String(data.studio).slice(0, 40)); applyName(); $("#nameInput").value = getName(); }
    render();
    toast("Loaded " + add.length + (add.length === 1 ? " piece" : " pieces") + (skipped ? " (" + skipped + " already here or not readable)." : "."));
  });

  $("#clearExamples").addEventListener("click", async () => {
    const ex = art.filter((a) => a.example); if (!ex.length) return;
    if (!(await ask("Remove the examples?", "The " + ex.length + " example pieces will go. Your own pieces stay.", "Yes, remove"))) return;
    try { await delMany(ex.map((a) => a.id)); } catch (e) { toast(saveErr(e)); return; }
    ex.forEach((a) => dropUrl(a.id)); art = art.filter((a) => !a.example);
    render(); toast("Examples removed.");
  });

  /* ---------------- Screens (routing) ---------------- */
  function route(first) {
    if (lb.open) { lastFocus = null; lb.close(); }
    let [view, id] = (location.hash.slice(1) || "gallery").split("/");
    if (view === "edit") {
      if (!art.some((a) => a.id === id)) { location.replace("#gallery"); return; }
      startForm(id); view = "add";
    } else if (view === "add") startForm(null);
    else if (view !== "about") view = "gallery";
    document.querySelectorAll(".view").forEach((s) => { s.hidden = s.id !== "view-" + view; });
    document.querySelectorAll(".tab").forEach((t) => {
      if (t.dataset.view === view && !(view === "add" && editingId)) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
    });
    if (view === "about") $("#nameInput").value = getName();
    if (view === "gallery") render();
    if (!first) { window.scrollTo(0, 0); $("#main").focus({ preventScroll: true }); }
  }
  window.addEventListener("hashchange", () => route(false));

  /* ---------------- Example drawings (hand-drawn look, made with SVG) ---------------- */
  function pen(seed) {
    let s = seed;
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const j = (v, a) => v + (r() - 0.5) * a;
    const f = (n) => n.toFixed(1);
    const path = (p) => {
      let d = "M" + f(p[0][0]) + " " + f(p[0][1]);
      for (let i = 1; i < p.length - 1; i++) d += " Q" + f(p[i][0]) + " " + f(p[i][1]) + " " + f((p[i][0] + p[i + 1][0]) / 2) + " " + f((p[i][1] + p[i + 1][1]) / 2);
      const l = p[p.length - 1]; return d + " L" + f(l[0]) + " " + f(l[1]);
    };
    const dense = (p, stepPx = 22) => {
      const o = [];
      for (let i = 0; i < p.length - 1; i++) {
        const [a, b] = p[i], [c, d] = p[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / stepPx));
        for (let k = 0; k < n; k++) o.push([a + (c - a) * k / n, b + (d - b) * k / n]);
      }
      o.push(p[p.length - 1]); return o;
    };
    const wob = (p, a) => p.map(([x, y]) => [j(x, a), j(y, a)]);
    const raw = (p, c, w, op = 0.9) => `<path d="${path(p)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
    const api = {
      line: (p, c, w = 3, a = 3) => raw(wob(dense(p), a), c, w) + raw(wob(dense(p), a * 1.3), c, w * 0.55, 0.5),
      shape: (p, fill, stroke, w = 3) => {
        const cl = [...p, p[0]];
        return `<path d="${path(wob(dense(cl), 5))}Z" fill="${fill}" opacity="0.88"/>` + (stroke ? api.line(cl, stroke, w) : "");
      },
      ring: (cx, cy, rx, ry, turn) => {
        const st = r() * 6.283, n = 26, o = [];
        for (let i = 0; i <= n * turn; i++) { const t = st + (i / n) * 6.283, k = 1 + (r() - 0.5) * 0.06; o.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]); }
        return o;
      },
      ell: (cx, cy, rx, ry, fill, stroke, w = 3) =>
        (fill ? `<path d="${path(api.ring(cx, cy, rx, ry, 1))}Z" fill="${fill}" opacity="0.9"/>` : "") +
        (stroke ? raw(api.ring(cx, cy, rx, ry, 1.1), stroke, w) + raw(api.ring(cx, cy, rx * 1.03, ry * 0.97, 1.04), stroke, w * 0.55, 0.5) : ""),
      hatch: (cx, cy, rx, ry, c, id, gap = 11) => {
        let o = `<clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath><g clip-path="url(#${id})">`;
        for (let x = cx - rx - ry * 2; x < cx + rx; x += gap) o += raw([[j(x, 4), cy + ry], [j(x + ry, 3), cy], [j(x + ry * 2, 4), cy - ry]], c, 1.5, 0.45);
        return o + "</g>";
      },
      r,
    };
    return api;
  }
  const paper = (w, h, bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}<text x="${w - 22}" y="${h - 22}" text-anchor="end" font-family="'Segoe Print','Bradley Hand','Comic Sans MS',cursive" font-size="22" fill="#5f574d">example — replace me</text></svg>`;

  function seeds() {
    const out = [];
    const add = (title, medium, year, note, w, h, svg) => out.push({ title, medium, year, note, w, h, svg });
    let p = pen(11);
    add("Hill at Dusk", "Paint", "2024", "Painted after school. The sky took three tries.", 800, 600, paper(800, 600, "#f4cfa6",
      p.shape([[-20, -20], [820, -20], [820, 170], [-20, 210]], "#e9a98b") +
      p.ell(560, 250, 68, 68, "#f08a4b", "#c9652c") +
      p.shape([[-20, 430], [150, 330], [330, 300], [520, 360], [820, 310], [820, 620], [-20, 620]], "#8fae8b", "#5f7d5c") +
      p.shape([[-20, 520], [200, 420], [420, 470], [640, 405], [820, 450], [820, 620], [-20, 620]], "#4f7a63", "#33503f") +
      p.line([[170, 140], [186, 126], [202, 140]], "#3d3a36", 3) + p.line([[222, 112], [234, 101], [246, 112]], "#3d3a36", 2.5)));
    p = pen(23); const g = "#4a4743";
    add("Sleepy Cat", "Pencil", "2025", "Quick sketch while she was napping. Soft pencil.", 600, 760, paper(600, 760, "#f6f2ea",
      p.ell(300, 600, 250, 55, null, "#9a948b", 2) + p.hatch(320, 520, 160, 70, g, "hc") +
      p.ell(320, 480, 180, 115, null, g) + p.ell(195, 405, 85, 75, "#f6f2ea", g) +
      p.line([[135, 360], [148, 288], [192, 334]], g) + p.line([[212, 330], [252, 284], [268, 352]], g) +
      p.line([[165, 410], [177, 418], [189, 410]], g, 2.5) + p.line([[212, 407], [224, 415], [236, 407]], g, 2.5) +
      p.line([[196, 432], [201, 438], [206, 432]], g, 2) +
      p.line([[490, 500], [530, 560], [480, 600], [360, 600], [250, 585]], g) +
      p.line([[380, 250], [412, 250], [380, 282], [412, 282]], g, 2.5) + p.line([[440, 190], [462, 190], [440, 212], [462, 212]], g, 2)));
    p = pen(37);
    const tulip = (x, y, c, d) => p.shape([[x - 36, y - 18], [x - 22, y - 46], [x, y - 24], [x + 22, y - 46], [x + 36, y - 18], [x + 28, y + 26], [x - 28, y + 26]], c, d);
    add("Tulips in a Jar", "Digital (drawn by hand)", "2025", "Drawn on a tablet with my finger. Every line by hand.", 600, 760, paper(600, 760, "#fbf4ec",
      p.line([[300, 560], [288, 420], [268, 262]], "#4c7a3b", 5) + p.line([[300, 560], [322, 400], [362, 244]], "#4c7a3b", 5) + p.line([[300, 560], [300, 380], [302, 196]], "#4c7a3b", 5) +
      p.shape([[296, 520], [228, 430], [262, 420], [300, 498]], "#6c9a4e", "#4c7a3b", 2.5) +
      p.shape([[304, 500], [372, 410], [350, 450], [306, 530]], "#6c9a4e", "#4c7a3b", 2.5) +
      tulip(268, 250, "#e0566b", "#a8344a") + tulip(362, 232, "#f08aa0", "#b8506b") + tulip(302, 184, "#e8784a", "#ad4f28") +
      p.shape([[200, 520], [400, 520], [422, 700], [178, 700]], "#bfd9e6", "#5b8aa3") +
      p.line([[228, 545], [214, 672]], "#ffffff", 5) + p.line([[40, 706], [560, 706]], "#8a6d55", 3)));
    p = pen(41);
    const boat = (x, y, k, c) => p.shape([[x - 60 * k, y], [x + 60 * k, y], [x + 40 * k, y + 35 * k], [x - 40 * k, y + 35 * k]], c, "#3d3a36", 2.5) +
      p.shape([[x, y - 92 * k], [x, y - 4], [x + 56 * k, y - 12 * k]], "#fffaf0", "#3d3a36", 2.5);
    const wave = (y) => p.line(Array.from({ length: 12 }, (_, i) => [i * 75 - 10, y + (i % 2 ? 9 : -9)]), "#4f86a0", 2.5);
    add("Paper Boats", "Craft", "2023", "Folded from old magazines, then photographed.", 820, 560, paper(820, 560, "#eaf2f4",
      p.ell(110, 105, 45, 45, "#f6d36b", "#d0a033") +
      p.shape([[-20, 360], [840, 348], [840, 580], [-20, 580]], "#9cc3d5") +
      boat(230, 368, 1, "#e4a43c") + boat(690, 344, 0.7, "#6c8fc7") + boat(520, 404, 1.3, "#d9625a") +
      wave(392) + wave(452) + wave(500)));
    p = pen(53); const ink = "#22344a";
    let rain = ""; for (let i = 0; i < 44; i++) { const x = 105 + p.r() * 410, y = 95 + p.r() * 410; rain += p.line([[x, y], [x - 6, y + 22]], ink, 2, 1.5); }
    add("Rainy Window", "Ink", "2024", "Ink pen and a wet brush. Watching the rain.", 620, 620, paper(620, 620, "#f3f1ec",
      p.shape([[92, 82], [528, 82], [528, 538], [92, 538]], "#dfe5ea") +
      p.shape([[92, 538], [92, 450], [150, 400], [210, 448], [262, 410], [330, 456], [400, 404], [470, 450], [528, 420], [528, 538]], "#9aa7b4", "#6f7d8b", 2) +
      rain +
      p.line([[90, 80], [530, 80], [530, 540], [90, 540], [90, 80]], ink, 5) + p.line([[310, 80], [310, 540]], ink, 4) + p.line([[90, 310], [530, 310]], ink, 4) +
      p.shape([[60, 540], [560, 540], [576, 576], [44, 576]], "#c9b9a3", ink, 3)));
    p = pen(67);
    add("Lemon Study", "Paint", "2025", "Paint study of two lemons from the kitchen.", 700, 700, paper(700, 700, "#f7f0dd",
      p.shape([[-20, 470], [720, 430], [720, 720], [-20, 720]], "#cfd8e6") +
      p.hatch(350, 572, 230, 42, "#6b6257", "hl") +
      p.ell(262, 470, 120, 85, "#f3d34a", "#b58f1c") + p.ell(452, 505, 95, 72, "#f6dd5e", "#b58f1c") +
      p.shape([[300, 392], [360, 330], [424, 318], [382, 376]], "#6f9a52", "#466b33", 2.5) + p.line([[306, 388], [400, 334]], "#466b33", 2) +
      p.line([[205, 430], [228, 412], [256, 405]], "#fff8d6", 5) + p.line([[420, 470], [440, 458]], "#fff8d6", 5)));
    return out.map((x, i) => ({
      id: "example-" + (i + 1), title: x.title, medium: x.medium, year: x.year, note: x.note, w: x.w, h: x.h,
      fav: false, example: true, order: i, created: Date.now(), blob: new Blob([x.svg], { type: "image/svg+xml" }),
    }));
  }

  /* ---------------- Start ---------------- */
  async function init() {
    applyTheme(localStorage.getItem(LS.theme) || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    applyName();
    $("#pledgeBadge").innerHTML = badgeHTML;
    document.querySelector(".badge-inline").innerHTML = HAND;
    try {
      art = await getAll();
      if (!localStorage.getItem(LS.seeded)) {
        if (!art.length) { art = seeds(); await putMany(art); }
        localStorage.setItem(LS.seeded, "1");
      }
    } catch (e) {
      toast("Sorry, this browser cannot save pictures here. Try Chrome or Safari, not a private window.");
    }
    if (new Set(art.map((a) => a.order)).size !== art.length) renumber();
    route(true);
  }
  init();

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
})();

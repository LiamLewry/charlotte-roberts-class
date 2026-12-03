// Cheap Shop Finder — AFTER version (built from the better prompt).
// Plain JavaScript. No accounts, no sign-up, no server of our own, no AI, no API keys.
// - Your basket lives in localStorage on this device only.
// - NO PRICES in this app: there is no free, legal live feed for UK supermarket prices.
//   Each basket item links out to Trolley.co.uk, which compares real live prices.
// - "Shops near me" asks two free, keyless public services:
//     postcodes.io (postcode -> place) and OpenStreetMap Overpass (shops near a place).
//   Anything they send back is DATA only. It is shown with textContent, never as HTML.
"use strict";

const KEY = "cheap-shop-after-v2";
const OLD_KEY = "cheap-shop-after-v1"; // first AFTER version: we keep the basket, drop the rest
const MAX_QTY = 20;
const MAX_NAME = 40;

const TROLLEY = "https://www.trolley.co.uk/search/?q=";
const POSTCODES = "https://api.postcodes.io/postcodes/";
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]; // tried all at once
const TIMEOUT_MS = 25000;
const RADII = [1000, 2000, 5000, 10000];
const PAGE = 15; // shops shown per "page"

// Big UK chains, matched on the shop's brand or name in OpenStreetMap (lower case, a regex).
const CHAINS = "aldi|lidl|tesco|asda|sainsbury|morrisons|co-op|co-operative|iceland|waitrose|m&s|marks (and|&) spencer|home bargains";

// ---------- FOOD WORDS (for typing help only. No prices.) ----------
// [id, name, extra search words]
const ITEMS = [
  ["bananas", "Bananas", "fruit"], ["apples", "Apples", "fruit"], ["oranges", "Oranges", "fruit"],
  ["grapes", "Grapes", "fruit"], ["strawberries", "Strawberries", "fruit berries"],
  ["carrots", "Carrots", "veg vegetables"], ["potatoes", "Potatoes", "veg spuds"], ["onions", "Onions", "veg"],
  ["broccoli", "Broccoli", "veg greens"], ["tomatoes", "Tomatoes", "veg salad"], ["cucumber", "Cucumber", "salad"],
  ["lettuce", "Lettuce", "salad"], ["peppers", "Peppers", "veg"], ["mushrooms", "Mushrooms", "veg"],
  ["milk", "Milk", "semi skimmed"], ["plantmilk", "Oat drink", "plant milk dairy free vegan"],
  ["butter", "Butter", "spread"], ["cheese", "Cheddar cheese", "cheddar"], ["eggs", "Eggs", "free range"],
  ["yoghurt", "Yoghurt", "yogurt"], ["cream", "Single cream", ""],
  ["bread", "White bread", "toast sliced loaf"], ["brownbread", "Wholemeal bread", "brown toast loaf"],
  ["crumpets", "Crumpets", ""], ["wraps", "Tortilla wraps", "tortillas"], ["croissants", "Croissants", "pastry"],
  ["gfbread", "Gluten-free bread", "free from coeliac"],
  ["chicken", "Chicken breast", ""], ["mince", "Beef mince", "meat"], ["sausages", "Pork sausages", "bangers"],
  ["ham", "Ham slices", "sandwich"], ["bacon", "Bacon", "rashers"], ["salmon", "Salmon fillets", "fish"],
  ["pasta", "Pasta", "spaghetti penne"], ["rice", "Rice", ""], ["beans", "Baked beans", "tin"],
  ["choptoms", "Chopped tomatoes", "tin"], ["tuna", "Tuna", "fish tin"], ["cereal", "Corn flakes", "cereal breakfast"],
  ["oats", "Porridge oats", "breakfast"], ["peanutbutter", "Peanut butter", ""], ["jam", "Strawberry jam", ""],
  ["tea", "Tea bags", "drink"], ["coffee", "Instant coffee", "drink"], ["sugar", "Sugar", "baking"],
  ["flour", "Plain flour", "baking"], ["oil", "Cooking oil", "sunflower vegetable"], ["pastasauce", "Pasta sauce", "jar"],
  ["noodles", "Instant noodles", "ramen"], ["soup", "Tomato soup", "tin"],
  ["peas", "Frozen peas", "veg"], ["fishfingers", "Fish fingers", "fish"], ["chips", "Oven chips", "fries"],
  ["pizza", "Frozen pizza", "margherita"], ["icecream", "Ice cream", "vanilla dessert"],
  ["crisps", "Crisps", "snack"], ["chocolate", "Milk chocolate", "sweets bar"], ["biscuits", "Digestive biscuits", "cookies"],
  ["oj", "Orange juice", "drink"], ["cola", "Cola", "fizzy drink pop"], ["water", "Bottled water", "drink"],
  ["squash", "Orange squash", "drink cordial"],
  ["loo", "Toilet roll", "toilet paper loo"], ["kitchenroll", "Kitchen roll", "paper towel"],
  ["washup", "Washing-up liquid", "dishes"], ["laundry", "Laundry pods", "washing clothes"],
  ["toothpaste", "Toothpaste", "teeth"], ["showergel", "Shower gel", "wash body"], ["binbags", "Bin bags", "rubbish"],
].map((r) => ({ id: r[0], name: r[1], words: r[2] }));
const itemById = (id) => ITEMS.find((i) => i.id === id);

// ---------- tiny helpers ----------
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const tidyName = (s) => { const t = String(s).replace(/\s+/g, " ").trim().slice(0, MAX_NAME); return t.charAt(0).toUpperCase() + t.slice(1); };
const trolleyUrl = (name) => TROLLEY + encodeURIComponent(name);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

// ---------- saved data (this device only) ----------
let state = load();
function cleanBasket(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const b of list) {
    if (!b || typeof b.id !== "string") continue;
    const known = itemById(b.id);
    const name = known ? known.name : (typeof b.name === "string" ? tidyName(b.name) : "");
    if (!name || out.some((x) => x.id === b.id)) continue;
    out.push({ id: b.id.slice(0, 60), name, qty: Math.min(MAX_QTY, Math.max(1, b.qty | 0)) });
  }
  return out.slice(0, 100);
}
function load() {
  const fresh = { basket: [], seenHelp: false, radius: 5000, small: false, pc: "", discount: true };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && typeof raw === "object") {
      return {
        basket: cleanBasket(raw.basket), seenHelp: !!raw.seenHelp,
        radius: RADII.includes(raw.radius) ? raw.radius : 5000, small: !!raw.small,
        pc: typeof raw.pc === "string" ? raw.pc.slice(0, 10) : "",
        discount: raw.discount !== false,
      };
    }
    const old = JSON.parse(localStorage.getItem(OLD_KEY)); // keep the first AFTER version's basket
    if (old && Array.isArray(old.basket)) return { ...fresh, basket: cleanBasket(old.basket), seenHelp: !!old.seenHelp };
  } catch (e) { /* bad data: start fresh */ }
  return fresh;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast("Sorry, this phone would not save. Is storage full?"); }
}
const inBasket = (id) => state.basket.find((b) => b.id === id);
const basketCount = () => state.basket.reduce((n, b) => n + b.qty, 0);

// ---------- turn typed words into basket items ----------
// "milk, bread, 2 eggs, kiwi" -> Milk x1, White bread x1, Eggs x2, Kiwi x1 (anything you type is fine)
function findItem(term) {
  const t = norm(term); if (!t) return null;
  const tries = [t]; if (t.endsWith("es")) tries.push(t.slice(0, -2)); if (t.endsWith("s")) tries.push(t.slice(0, -1));
  const n = (i) => norm(i.name), w = (i) => " " + norm(i.words) + " ";
  const steps = [
    (q) => ITEMS.find((i) => n(i) === q || n(i) === q + "s"),
    (q) => ITEMS.find((i) => n(i).startsWith(q + " ")),
    (q) => ITEMS.find((i) => (" " + n(i) + " ").includes(" " + q + " ")),
    (q) => ITEMS.find((i) => w(i).includes(" " + q + " ")),
  ];
  for (const step of steps) for (const q of tries) { const hit = step(q); if (hit) return hit; }
  return null;
}
function parseList(text) {
  return String(text).split(/,|;|\n|\+|\band\b/i).map((s) => s.trim()).filter(Boolean).map((part) => {
    let qty = 1, words = part;
    const a = part.match(/^(\d+)\s*x?\s+(.+)$/i), b = part.match(/^(.+?)\s+x\s*(\d+)$/i);
    if (a) { qty = +a[1]; words = a[2]; } else if (b) { qty = +b[2]; words = b[1]; }
    const item = findItem(words);
    const name = item ? item.name : tidyName(words);
    const id = item ? item.id : "c:" + norm(words).slice(0, 50);
    return { id, name, qty: Math.min(MAX_QTY, Math.max(1, qty)), ok: norm(words).length > 0 };
  }).filter((p) => p.ok);
}
function addItem(id, name, qty) {
  const b = inBasket(id);
  if (b) b.qty = Math.min(MAX_QTY, b.qty + qty); else state.basket.push({ id, name, qty: Math.min(MAX_QTY, qty) });
}

// ---------- screens ----------
const SCREENS = { home: "#homeTitle", shop: "#shopTitle", near: "#nearTitle", compare: "#compareTitle" };   // round 2: 4 pages
function go(view, focusHeading) {
  if (!SCREENS[view]) view = "home";
  Object.keys(SCREENS).forEach((k) => { $("#s-" + k).hidden = k !== view; });
  document.querySelectorAll(".step").forEach((s) => (s.dataset.go === view ? s.setAttribute("aria-current", "page") : s.removeAttribute("aria-current")));
  if (view === "shop") renderShop();
  if (view === "compare") renderCompare();
  if (view === "home") renderHome();
  if (focusHeading) {
    const top = $(".steps").getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top);
    const h = $(SCREENS[view]); h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true });
  }
}
document.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"); if (g) go(g.dataset.go, true); });

// ---------- SCREEN 1: MY SHOPPING ----------
const QUICK = ["milk", "bread", "eggs", "bananas", "pasta", "tea", "butter", "cheese", "chicken", "loo"];
let flashIds = [];

function renderShop() {
  $("#help").hidden = state.seenHelp;
  const n = basketCount();
  $("#basketCount").textContent = n || ""; $("#stepCount").textContent = n || "";
  $("#basketEmpty").hidden = state.basket.length > 0;
  $("#clearBasket").hidden = state.basket.length === 0;
  $("#goBar").hidden = state.basket.length === 0;
  $("#quick").innerHTML = QUICK.map((id) => {
    const it = itemById(id), b = inBasket(id);
    return `<button type="button" class="chip${b ? " on" : ""}" data-quick="${id}" aria-label="Add ${esc(it.name)}${b ? `. ${b.qty} in basket` : ""}">${b ? "✓" : "+"} ${esc(it.name)}${b ? ` ×${b.qty}` : ""}</button>`;
  }).join("");
  // Basket rows: built with escaping (names can come from what you typed)
  $("#basket").innerHTML = state.basket.map((b, i) => `<li data-id="${esc(b.id)}" class="${flashIds.includes(b.id) ? "flash" : ""}">
      <span class="b-name"><strong>${esc(b.name)}</strong></span>
      <a class="cmp" href="${esc(trolleyUrl(b.name))}" target="_blank" rel="noopener noreferrer">Compare prices <span aria-hidden="true">↗</span><span class="sr-only"> for ${esc(b.name)} on Trolley.co.uk (opens a new tab)</span></a>
      <span class="b-qty">
        <button type="button" class="qbtn" data-dec="${i}" aria-label="One less ${esc(b.name)}" ${b.qty <= 1 ? "disabled" : ""}>−</button>
        <span class="qty" aria-label="${b.qty} in basket">${b.qty}</span>
        <button type="button" class="qbtn" data-inc="${i}" aria-label="One more ${esc(b.name)}" ${b.qty >= MAX_QTY ? "disabled" : ""}>+</button>
        <button type="button" class="qbtn remove" data-out="${i}" aria-label="Take ${esc(b.name)} out">✕</button>
      </span></li>`).join("");
  flashIds = [];
}

$("#typeForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const box = $("#typeBox"), msg = $("#formMsg");
  const parts = parseList(box.value);
  if (!parts.length) { msg.textContent = "Type something first, like “milk, bread, eggs”."; msg.hidden = false; box.focus(); return; }
  parts.forEach((p) => addItem(p.id, p.name, p.qty));
  flashIds = parts.map((p) => p.id);
  save();
  box.value = ""; $("#suggest").innerHTML = ""; msg.hidden = true; msg.textContent = "";
  toast(`Added ${plural(parts.length, "thing")} ✓`);
  renderShop();
  box.focus();
});

// Suggestions for the word you are typing now
$("#typeBox").addEventListener("input", () => {
  const last = norm($("#typeBox").value.split(/,|;|\n/).pop().replace(/^\s*\d+\s*x?\s*/i, ""));
  $("#formMsg").hidden = true;
  if (last.length < 2) { $("#suggest").innerHTML = ""; return; }
  const hits = ITEMS.filter((i) => norm(i.name + " " + i.words).includes(last)).slice(0, 4);
  $("#suggest").innerHTML = hits.map((i) => `<button type="button" class="chip" data-sug="${i.id}">+ ${esc(i.name)}</button>`).join("");
});
$("#suggest").addEventListener("click", (e) => {
  const s = e.target.closest("[data-sug]"); if (!s) return;
  const it = itemById(s.dataset.sug);
  addItem(it.id, it.name, 1); flashIds = [it.id]; save();
  const parts = $("#typeBox").value.split(/,/); parts.pop();
  $("#typeBox").value = parts.length ? parts.join(",") + ", " : "";
  $("#suggest").innerHTML = "";
  toast(it.name + " added ✓");
  renderShop(); $("#typeBox").focus();
});

$("#quick").addEventListener("click", (e) => {
  const q = e.target.closest("[data-quick]"); if (!q) return;
  const it = itemById(q.dataset.quick);
  addItem(it.id, it.name, 1); flashIds = [it.id]; save();
  toast(it.name + " added ✓");
  renderShop();
  const again = document.querySelector(`[data-quick="${it.id}"]`); if (again) again.focus();
});

$("#basket").addEventListener("click", (e) => {
  const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), out = e.target.closest("[data-out]");
  let refocus = "";
  if (inc) { const b = state.basket[+inc.dataset.inc]; b.qty = Math.min(MAX_QTY, b.qty + 1); refocus = `#basket [data-inc="${inc.dataset.inc}"]`; }
  if (dec) { const b = state.basket[+dec.dataset.dec]; b.qty = Math.max(1, b.qty - 1); refocus = `#basket [data-dec="${dec.dataset.dec}"]`; }
  if (out) { const b = state.basket.splice(+out.dataset.out, 1)[0]; toast(b.name + " taken out"); refocus = "#typeBox"; }
  if (!refocus) return;
  save(); renderShop();
  let f = document.querySelector(refocus);
  if (f && f.disabled) { // e.g. "−" is now off at 1: move focus to its partner button
    const li = f.closest("li");
    f = li && li.querySelector(f.matches("[data-dec]") ? "[data-inc]" : "[data-dec]");
  }
  (f && !f.disabled ? f : $("#typeBox")).focus();
});

// Empty basket: tap twice (no pop-up)
let clearArmed = null;
$("#clearBasket").addEventListener("click", () => {
  const btn = $("#clearBasket");
  if (!clearArmed) {
    btn.textContent = "Tap again to empty it";
    clearArmed = setTimeout(() => { clearArmed = null; btn.textContent = "Empty my basket"; }, 4000);
    return;
  }
  clearTimeout(clearArmed); clearArmed = null; btn.textContent = "Empty my basket";
  state.basket = []; save(); toast("Basket emptied"); renderShop(); $("#typeBox").focus();
});

$("#helpOk").addEventListener("click", () => { state.seenHelp = true; save(); renderShop(); $("#typeBox").focus(); });
$("#goNear").addEventListener("click", () => go("near", true));

// ---------- SCREEN 2: SHOPS NEAR ME ----------
let lastSearch = null;   // { lat, lon, label } so "Try again" and option changes can re-run it
let searchId = 0;        // newest search wins
let found = [];          // shops from the last good search (after the discount filter)
let allFound = [];       // round 2: every shop from the last search
let here = null;         // where the last search was centred (for the mini map)
// Round 2: discount supermarkets (matched on the shop's name in OpenStreetMap)
const DISCOUNT_RE = /\b(aldi|lidl|iceland|farmfoods|the food warehouse|heron|home bargains|b ?& ?m|poundland|jack'?s|fulton'?s|approved food|company shop)\b/i;
const isDiscount = (s) => DISCOUNT_RE.test(s.name);
let shown = 0;

function setStatus(text, kind) {
  const s = $("#nearStatus");
  s.textContent = text; s.className = "near-status" + (kind ? " " + kind : "");
}
function busy(on) {
  ["#useLoc", "#pcForm button", "#retryBtn"].forEach((sel) => { const b = $(sel); if (b) b.disabled = on; });
  $("#s-near").setAttribute("aria-busy", String(on));
}
function clearResults() {
  found = []; shown = 0; $("#shops").innerHTML = ""; $("#shopMap").hidden = true; $("#shopMap").innerHTML = "";
  $("#resultsInfo").hidden = true; $("#moreBtn").hidden = true; $("#osmNote").hidden = true;
}
// again = "pc" means "Try again" re-asks the postcode finder; "" means re-run the shop search
function showRetry(on, again) { $("#retryBtn").hidden = !on; $("#retryBtn").dataset.again = again || ""; }
const offline = () => navigator.onLine === false;
const OFFLINE_MSG = "You are offline. Finding shops needs the internet. Your basket still works.";

// Use my location
$("#useLoc").addEventListener("click", () => {
  showRetry(false);
  if (offline()) { setStatus(OFFLINE_MSG, "warn"); return; }
  if (!("geolocation" in navigator)) { setStatus("This phone can't share its location here. Please type a postcode instead.", "warn"); $("#pcBox").focus(); return; }
  setStatus("Finding where you are…");
  busy(true);
  navigator.geolocation.getCurrentPosition(
    (pos) => { busy(false); runSearch({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: "you" }); },
    (err) => {
      busy(false);
      if (err && err.code === 1) {
        setStatus("Location is turned off for this page. That's OK: type your postcode instead.", "warn");
        $("#pcBox").focus();
      } else {
        setStatus("We couldn't find where you are. Try again, or type your postcode.", "warn");
        lastSearch = null; $("#pcBox").focus();
      }
    },
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
  );
});

// Postcode instead
const PC_RE = /^[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2}$/;
$("#pcForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  showRetry(false);
  const pc = $("#pcBox").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!PC_RE.test(pc)) { setStatus("That doesn't look like a UK postcode. Try one like M1 1AE.", "warn"); $("#pcBox").focus(); return; }
  if (offline()) { setStatus(OFFLINE_MSG, "warn"); return; }
  const nice = pc.slice(0, -3) + " " + pc.slice(-3);
  setStatus(`Finding ${nice}…`);
  busy(true);
  const id = ++searchId;
  try {
    const res = await fetchWithTimeout(POSTCODES + encodeURIComponent(pc), {}, 15000);
    if (id !== searchId) return;
    if (res.status === 404) { busy(false); setStatus(`We couldn't find ${nice}. Please check the postcode.`, "warn"); $("#pcBox").focus(); return; }
    if (!res.ok) throw new Error("postcodes " + res.status);
    const data = await res.json();
    const lat = Number(data && data.result && data.result.latitude), lon = Number(data && data.result && data.result.longitude);
    if (!isFinite(lat) || !isFinite(lon) || (lat === 0 && lon === 0)) { busy(false); setStatus(`We know ${nice}, but not where it is on the map. Try a nearby postcode.`, "warn"); return; }
    state.pc = nice; save();
    busy(false);
    runSearch({ lat, lon, label: nice });
  } catch (err) {
    if (id !== searchId) return;
    busy(false);
    setStatus(offline() ? OFFLINE_MSG : "The postcode finder isn't answering. Please try again.", "warn");
    lastSearch = null; showRetry(true, "pc");
  }
});

// Options: re-run the last search when they change
$("#radius").addEventListener("change", () => { state.radius = +$("#radius").value; save(); if (lastSearch) runSearch(lastSearch); });
$("#smallShops").addEventListener("change", () => { state.small = $("#smallShops").checked; save(); if (lastSearch) runSearch(lastSearch); });
$("#retryBtn").addEventListener("click", () => {
  if ($("#retryBtn").dataset.again === "pc") { $("#pcForm").requestSubmit(); return; }
  if (lastSearch) runSearch(lastSearch);
});
$("#moreBtn").addEventListener("click", () => { const first = shown; renderMore(); const li = $("#shops").children[first]; if (li) { const a = li.querySelector("h3"); a.setAttribute("tabindex", "-1"); a.focus(); } });

function fetchWithTimeout(url, opts, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  return fetch(url, { ...opts, signal: ctl.signal }).finally(() => clearTimeout(t));
}

function buildQuery(lat, lon, radius, small) {
  const a = `(around:${radius},${lat.toFixed(5)},${lon.toFixed(5)})`;
  const chainShop = `["shop"~"^(supermarket|convenience|discount|variety_store|frozen_food|general)$"]`;
  const parts = [];
  for (const t of ["node", "way"]) {
    parts.push(`${t}["shop"="supermarket"]${a};`);
    parts.push(`${t}${chainShop}["brand"~"${CHAINS}",i]${a};`);
    parts.push(`${t}${chainShop}["name"~"${CHAINS}",i]${a};`);
    if (small) parts.push(`${t}["shop"="convenience"]${a};`);
  }
  return `[out:json][timeout:25];(${parts.join("")});out center tags;`;
}

// ---------- First source: OpenStreetMap Nominatim (one quick request, answers in a second or two) ----------
async function askNominatim(lat, lon) {
  const ck = "llab-nom:" + lat.toFixed(3) + "," + lon.toFixed(3) + ":supermarket";
  try { const c = JSON.parse(localStorage.getItem(ck) || "null"); if (c && Date.now() - c.t < 1800000 && Array.isArray(c.e) && c.e.length) return c.e; } catch (e) { /* no cache */ }
  const vb = [lon - 0.06, lat + 0.03, lon + 0.06, lat - 0.03].map((n) => n.toFixed(5)).join(",");
  const url = "https://nominatim.openstreetmap.org/search?q=" + encodeURIComponent("[supermarket]") + "&format=json&limit=15&viewbox=" + vb + "&bounded=1";
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
  let list;
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error("nominatim " + r.status); list = await r.json(); }
  finally { clearTimeout(t); }
  if (!Array.isArray(list)) throw new Error("odd reply");
  const els = list.map((p) => {
    const parts = String(p.display_name || "").split(",").map((s) => s.trim());
    return { type: "node", id: p.osm_id, lat: Number(p.lat), lon: Number(p.lon),
      tags: Object.assign({ name: String(p.name || parts[0] || "").slice(0, 80), "addr:street": parts.slice(1, 3).join(", ").slice(0, 100) }, { shop: "supermarket" }) };
  });
  if (els.length) try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), e: els })); } catch (e) { /* storage full or blocked */ }
  return els;
}

// Backup: ask Overpass. If the first server fails or is slow, ask the mirror.
async function askOverpass(query) {
  // Try every mirror at once (8 s each); first good answer wins. Answers are kept in localStorage for 30 min.
  const ck = "llab-ovp:" + query;
  try { const c = JSON.parse(localStorage.getItem(ck) || "null"); if (c && Date.now() - c.t < 1800000 && Array.isArray(c.e)) return c.e; } catch (e) { /* no cache */ }
  const ask = async (url, post) => {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await (post
        ? fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(query), signal: ctl.signal })
        : fetch(url + "?data=" + encodeURIComponent(query), { signal: ctl.signal }));
      if (!r.ok) throw new Error("busy " + r.status);
      const j = await r.json();
      if (!j || !Array.isArray(j.elements)) throw new Error("odd reply");
      return j.elements;
    } finally { clearTimeout(t); }
  };
  const els = await Promise.any(OVERPASS.flatMap((u) => [ask(u, false), ask(u, true)]));
  try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), e: els })); } catch (e) { /* storage full or blocked */ }
  return els;
}
// Every mirror failed: never leave an empty page. Show a big Google Maps button instead.
function mapFallback(afterEl, what, lat, lon) {
  const old = document.getElementById("mapFallback"); if (old) old.remove();
  const box = document.createElement("div"); box.id = "mapFallback"; box.setAttribute("role", "status");
  box.style.cssText = "margin:12px 0;padding:14px;border:2px solid #0a7;border-radius:12px;background:#f3fffb;color:#111;text-align:center";
  const p = document.createElement("p"); p.textContent = "Live map is busy — tap to see them on Google Maps"; p.style.cssText = "font-size:1.15em;font-weight:700;margin:0 0 10px";
  const a = document.createElement("a"); a.target = "_blank"; a.rel = "noopener";
  a.href = "https://www.google.com/maps/search/" + encodeURIComponent(what) + (isFinite(lat) && isFinite(lon) ? "/@" + (+lat).toFixed(5) + "," + (+lon).toFixed(5) + ",14z" : "");
  a.textContent = "Open " + what + " on Google Maps"; a.style.cssText = "display:block;padding:16px;border-radius:10px;background:#0a7;color:#fff;font-size:1.2em;font-weight:700;text-decoration:none";
  box.append(p, a); afterEl.after(box);
}
function clearMapFallback() { const o = document.getElementById("mapFallback"); if (o) o.remove(); }

// Distance in metres (haversine)
function metres(lat1, lon1, lat2, lon2) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function niceDistance(m) {
  const miles = m / 1609.34;
  const mi = miles < 10 ? miles.toFixed(1) : Math.round(miles);
  return m < 1000 ? `${Math.round(m / 10) * 10} m away (${mi} miles)` : `${(m / 1000).toFixed(1)} km away (${mi} miles)`;
}

// Overpass element -> a plain, safe shop object (text only, capped lengths)
const str = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
function toShop(e, here) {
  if (!e || typeof e !== "object") return null;
  const lat = Number(e.lat != null ? e.lat : e.center && e.center.lat);
  const lon = Number(e.lon != null ? e.lon : e.center && e.center.lon);
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const t = e.tags && typeof e.tags === "object" ? e.tags : {};
  const shopType = str(t.shop, 30);
  const name = str(t.name, 80) || str(t.brand, 80) || (shopType === "convenience" ? "Small shop (no name on the map)" : "Supermarket (no name on the map)");
  const street = [str(t["addr:housenumber"], 12), str(t["addr:street"], 60)].filter(Boolean).join(" ");
  const town = str(t["addr:city"], 40) || str(t["addr:town"], 40) || str(t["addr:suburb"], 40);
  const address = [street, town, str(t["addr:postcode"], 10)].filter(Boolean).join(", ");
  return {
    key: str(e.type, 10) + "/" + String(e.id).slice(0, 20), name, lat, lon, address,
    kind: shopType === "supermarket" ? "Supermarket" : shopType === "convenience" ? "Small shop" : "Shop",
    hours: str(t.opening_hours, 120), dist: metres(here.lat, here.lon, lat, lon),
  };
}

async function runSearch(where) {
  lastSearch = where;
  const id = ++searchId;
  showRetry(false); clearResults(); clearMapFallback();
  if (offline()) { setStatus(OFFLINE_MSG, "warn"); showRetry(true); return; }
  const km = state.radius / 1000;
  setStatus(`Looking for shops within ${km} km of ${where.label}…`);
  busy(true);
  try {
    let els;
    try { els = await askNominatim(where.lat, where.lon); if (!els.length) throw new Error("none"); }
    catch (e) { els = await askOverpass(buildQuery(where.lat, where.lon, state.radius, state.small)); }
    if (id !== searchId) return;
    const seen = new Set();
    allFound = els.map((e) => toShop(e, where)).filter((s) => s && !seen.has(s.key) && seen.add(s.key))
      .filter((s) => s.dist <= state.radius * 1.05).sort((a, b) => a.dist - b.dist);
    found = state.discount ? allFound.filter(isDiscount) : allFound;
    busy(false);
    if (state.discount && allFound.length && !found.length) {
      setStatus(`No discount shops within ${km} km. Found ${plural(allFound.length, "other shop")}. Untick “Discount shops only” to see them, or go further.`, "warn");
      return;
    }
    if (!found.length) {
      setStatus(`No shops found within ${km} km.${state.radius < 10000 ? " Try a bigger distance above." : ""}${state.small ? "" : " Or tick “Also show small shops”."}`, "warn");
      return;
    }
    setStatus(`Found ${plural(found.length, state.discount ? "discount shop" : "shop")} near ${where.label}. Nearest first.`, "ok");
    here = where;
    $("#resultsInfo").textContent = `Within ${km} km of ${where.label}` + (state.small ? ", including small shops." : ".");
    $("#resultsInfo").hidden = false; $("#osmNote").hidden = false;
    renderMore();
  } catch (err) {
    if (id !== searchId) return;
    busy(false);
    if (!offline()) mapFallback($("#nearStatus"), "supermarkets", where.lat, where.lon);
    setStatus(offline() ? OFFLINE_MSG : "The shop map is busy or not answering. Please try again in a minute.", "warn");
    showRetry(true);
  }
}

// Shop cards: built with createElement + textContent only (map data is never treated as HTML)
function renderMore() {
  const list = $("#shops");
  const next = found.slice(shown, shown + PAGE);
  for (const s of next) {
    const li = el("li", "shop");
    li.id = "shop-" + (shown + 1); li.tabIndex = -1;
    const head = el("div", "shop-head");
    head.append(el("span", "s-num", String(shown + 1)));
    const titles = el("div", "s-titles");
    titles.append(el("h3", "s-name", s.name), el("span", "s-kind", s.kind));
    head.append(titles);
    li.append(head);
    li.append(el("p", "s-dist", niceDistance(s.dist)));
    if (s.address) li.append(el("p", "s-addr", s.address));
    if (s.hours) {
      const h = el("p", "s-hours");
      h.append(el("strong", null, "Opening hours: "), document.createTextNode(s.hours), el("span", "s-hours-note", " (from OpenStreetMap, may be out of date)"));
      li.append(h);
    }
    const a = el("a", "btn ghost s-map");
    a.href = `https://www.google.com/maps/search/?api=1&query=${s.lat.toFixed(6)},${s.lon.toFixed(6)}`;
    a.target = "_blank"; a.rel = "noopener noreferrer";
    const arrow = el("span", null, "↗"); arrow.setAttribute("aria-hidden", "true");
    a.append(document.createTextNode("Open in maps "), arrow, el("span", "sr-only", ` for ${s.name} (opens a new tab)`));
    li.append(a);
    list.append(li);
    shown++;
  }
  $("#moreBtn").hidden = shown >= found.length;
  if (!$("#moreBtn").hidden) $("#moreBtn").textContent = `Show more shops (${found.length - shown} more)`;
  renderMap();
}

// ---------- ROUND 2: mini map (you in the middle, shops as numbered pins). Drawn here, no map service. ----------
function renderMap() {
  const box = $("#shopMap");
  if (!here || !found.length) { box.hidden = true; return; }
  const S = 300, C = S / 2, R = state.radius, pts = found.slice(0, shown);
  const kx = Math.cos(here.lat * Math.PI / 180) * 111320, ky = 110540;
  // Zoom to fit the shops shown (not the whole search circle), so close shops don't sit on top of each other.
  const STEPS = [250, 500, 1000, 2000, 5000, 10000];
  const ringM = STEPS.find((m) => m >= Math.max(...pts.map((s) => s.dist))) || R;
  const far = ringM * 1.1, scale = (C - 18) / far;
  const pins = pts.map((s, i) => {
    const x = C + (s.lon - here.lon) * kx * scale, y = C - (s.lat - here.lat) * ky * scale;
    return `<a href="#shop-${i + 1}" data-pin="${i + 1}" aria-label="Shop ${i + 1}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" class="pin${i === 0 ? " first" : ""}"/><text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" class="pin-n">${i + 1}</text></a>`;
  }).reverse().join("");
  const ring = (m) => `<circle cx="${C}" cy="${C}" r="${(m * scale).toFixed(1)}" class="ring"/><text x="${C + 4}" y="${(C - m * scale + 14).toFixed(1)}" class="ring-t">${m >= 1000 ? m / 1000 + " km" : m + " m"}</text>`;
  box.innerHTML = `<svg viewBox="0 0 ${S} ${S}" role="img" aria-label="Map: you in the middle, ${pts.length} shops as numbered pins. Tap a pin to see that shop.">
    <rect width="${S}" height="${S}" rx="18" class="map-bg"/>${ring(ringM / 2)}${ring(ringM)}
    <text x="${S - 16}" y="22" class="north">N ↑</text>
    <circle cx="${C}" cy="${C}" r="9" class="you"/><text x="${C}" y="${C + 26}" class="you-t">You</text>${pins}</svg>
    <p class="map-note">A simple map. Not to street level. Tap a number.</p>`;
  box.hidden = false;
}
document.addEventListener("click", (e) => {
  const p = e.target.closest("[data-pin]"); if (!p) return;
  e.preventDefault();
  const li = document.getElementById("shop-" + p.dataset.pin);
  if (li) { li.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); li.focus({ preventScroll: true }); li.classList.add("flash"); setTimeout(() => li.classList.remove("flash"), 1200); }
});
$("#discountOnly").addEventListener("change", () => {
  state.discount = $("#discountOnly").checked; save();
  if (lastSearch) runSearch(lastSearch);
});

// ---------- ROUND 2: Home + Search ----------
function renderHome() {
  const n = state.basket.length;
  $("#homeBasket").textContent = n ? `${plural(n, "thing")} in your basket` : "Your basket is empty";
}
$("#searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const term = $("#searchBox").value.replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
  const out = $("#searchOut"); out.innerHTML = "";
  if (!term) { toast("Type a food first, like “milk”."); $("#searchBox").focus(); return; }
  const it = findItem(term);
  const name = it ? it.name : tidyName(term);
  const id = it ? it.id : "c:" + norm(term).slice(0, 50);
  const card = el("div", "card search-card");
  card.append(el("h3", null, name));
  const add = el("button", "btn big", inBasket(id) ? "✓ In your basket (add 1 more)" : "＋ Add to Basket");
  add.type = "button";
  add.addEventListener("click", () => { addItem(id, name, 1); save(); renderHome(); add.textContent = "✓ In your basket (add 1 more)"; toast(name + " added ✓"); });
  const a = el("a", "btn ghost");
  a.href = TROLLEY + encodeURIComponent(name.toLowerCase()); a.target = "_blank"; a.rel = "noopener noreferrer";
  a.append(document.createTextNode("Prices + offers on Trolley ↗"), el("span", "sr-only", " (opens a new tab)"));
  card.append(add, a, el("p", "hint", "Trolley.co.uk shows today's real prices and offers."));
  out.append(card);
});

// ---------- ROUND 2: Compare Prices ----------
function renderCompare() {
  const list = $("#compareList"); list.innerHTML = "";
  $("#compareEmpty").hidden = state.basket.length > 0;
  state.basket.forEach((b) => {
    const li = el("li", "cmp-row");
    li.append(el("span", "cmp-name", (b.qty > 1 ? b.qty + " × " : "") + b.name));
    const a = el("a", "btn");
    a.href = TROLLEY + encodeURIComponent(b.name.toLowerCase()); a.target = "_blank"; a.rel = "noopener noreferrer";
    a.append(document.createTextNode("Compare ↗"), el("span", "sr-only", ` ${b.name} prices on Trolley (opens a new tab)`));
    li.append(a); list.append(li);
  });
}


// ---------- toast ----------
let toastT;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200);
}

// ---------- start ----------
$("#radius").value = String(state.radius);
$("#smallShops").checked = state.small;
$("#discountOnly").checked = state.discount;
$("#pcBox").value = state.pc;
window.addEventListener("offline", () => setStatus(OFFLINE_MSG, "warn"));
go("home");
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

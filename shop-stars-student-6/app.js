// Cheap Shop Finder — find the cheapest shop for your basket of shopping.
// Plain JavaScript. No accounts, no server, no live prices.
// ALL PRICES ARE INVENTED EXAMPLE DATA. The screen always says so.
// Your basket, ticks and star ratings live in localStorage on this device.
"use strict";

const KEY = "cheap-shop-v1";
const MAX_QTY = 20;

// ---------- SHOPS (from the student's list) ----------
// factor = how dear the shop is in our EXAMPLE data (1 = middle). Invented, not real.
// x, y = where the pin sits on the drawn map (percent). The map is a drawing, not real places.
const SHOPS = [
  { id: "Tesco", name: "Tesco", short: "Tesco", factor: 1.00, x: 17, y: 22 },
  { id: "Asda", name: "Asda", short: "Asda", factor: 0.95, x: 50, y: 22 },
  { id: "Morrisons", name: "Morrisons", short: "Morrisons", factor: 1.01, x: 83, y: 22 },
  { id: "Sainsburys", name: "Sainsbury's", short: "Sainsbury's", factor: 1.04, x: 30, y: 44 },
  { id: "Coop", name: "Co-op", short: "Co-op", factor: 1.16, x: 70, y: 44 },
  { id: "Aldi", name: "Aldi", short: "Aldi", factor: 0.87, x: 17, y: 66 },
  { id: "Lidl", name: "Lidl", short: "Lidl", factor: 0.88, x: 50, y: 66 },
  { id: "Waitrose", name: "Waitrose", short: "Waitrose", factor: 1.22, x: 83, y: 66 },
  { id: "MandS", name: "Marks & Spencer", short: "M&S", factor: 1.26, x: 30, y: 88 },
  { id: "HomeBargains", name: "Home Bargains", short: "Home Bargains", factor: 0.90, x: 70, y: 88 },
];
const shopById = (id) => SHOPS.find((s) => s.id === id);

const CATS = [
  { id: "fv", label: "Fruit & veg", icon: "🥕" },
  { id: "dairy", label: "Milk & eggs", icon: "🥛" },
  { id: "bakery", label: "Bread", icon: "🍞" },
  { id: "meat", label: "Meat & fish", icon: "🍗" },
  { id: "cupboard", label: "Cupboard", icon: "🥫" },
  { id: "frozen", label: "Frozen", icon: "🧊" },
  { id: "snacks", label: "Snacks & drinks", icon: "🍫" },
  { id: "home", label: "Home & wash", icon: "🧻" },
];
const catOf = (id) => CATS.find((c) => c.id === id);

// In our example data Home Bargains only sells cupboard, snacks/drinks and home items (plus plant milk).
const HB_SELLS = ["cupboard", "snacks", "home"];

// ---------- ITEMS (EXAMPLE prices in pence, middle-shop price) ----------
// [id, name, size, category, basePence, notAt (shop ids), extra search words]
const ITEMS = [
  ["bananas", "Bananas", "5 pack", "fv", 95, [], "fruit"],
  ["apples", "Apples", "6 pack", "fv", 160, [], "fruit"],
  ["oranges", "Oranges", "4 pack", "fv", 150, [], "fruit"],
  ["grapes", "Grapes", "500g", "fv", 200, [], "fruit"],
  ["strawberries", "Strawberries", "400g", "fv", 250, [], "fruit berries"],
  ["carrots", "Carrots", "1kg", "fv", 65, [], "veg vegetables"],
  ["potatoes", "Potatoes", "2.5kg", "fv", 160, [], "veg spuds"],
  ["onions", "Onions", "1kg", "fv", 95, [], "veg"],
  ["broccoli", "Broccoli", "1 head", "fv", 75, [], "veg greens"],
  ["tomatoes", "Tomatoes", "6 pack", "fv", 95, [], "veg salad"],
  ["cucumber", "Cucumber", "1", "fv", 70, [], "salad"],
  ["lettuce", "Lettuce", "1", "fv", 80, [], "salad"],
  ["peppers", "Peppers", "3 pack", "fv", 150, [], "veg"],
  ["mushrooms", "Mushrooms", "250g", "fv", 100, [], "veg"],
  ["milk", "Milk", "4 pints", "dairy", 155, [], "semi skimmed"],
  ["plantmilk", "Oat drink (plant milk)", "1 litre", "dairy", 140, [], "dairy free vegan milk"],
  ["butter", "Butter", "250g", "dairy", 210, [], "spread"],
  ["cheese", "Cheddar cheese", "400g", "dairy", 320, [], "cheddar"],
  ["eggs", "Eggs", "6 pack", "dairy", 200, [], "free range"],
  ["yoghurt", "Yoghurt", "4 pots", "dairy", 120, [], "yogurt"],
  ["cream", "Single cream", "300ml", "dairy", 110, [], ""],
  ["bread", "White bread", "800g loaf", "bakery", 85, [], "toast sliced loaf"],
  ["brownbread", "Wholemeal bread", "800g loaf", "bakery", 95, [], "brown toast loaf"],
  ["crumpets", "Crumpets", "6 pack", "bakery", 70, [], ""],
  ["wraps", "Tortilla wraps", "8 pack", "bakery", 110, [], "tortillas"],
  ["croissants", "Croissants", "4 pack", "bakery", 160, [], "pastry"],
  ["gfbread", "Gluten-free bread", "400g loaf", "bakery", 300, ["Coop"], "free from coeliac"],
  ["chicken", "Chicken breast", "500g", "meat", 380, [], ""],
  ["mince", "Beef mince", "500g", "meat", 350, [], "meat"],
  ["sausages", "Pork sausages", "8 pack", "meat", 200, [], "bangers"],
  ["ham", "Ham slices", "10 slices", "meat", 150, [], "sandwich"],
  ["bacon", "Bacon", "300g", "meat", 180, [], "rashers"],
  ["salmon", "Salmon fillets", "2 pack", "meat", 350, [], "fish"],
  ["pasta", "Pasta", "500g", "cupboard", 75, [], "spaghetti penne"],
  ["rice", "Rice", "1kg", "cupboard", 120, [], ""],
  ["beans", "Baked beans", "4 tins", "cupboard", 180, [], "tin"],
  ["choptoms", "Chopped tomatoes", "1 tin", "cupboard", 50, [], "tin"],
  ["tuna", "Tuna", "1 tin", "cupboard", 110, [], "fish tin"],
  ["cereal", "Corn flakes", "500g", "cupboard", 140, [], "cereal breakfast"],
  ["oats", "Porridge oats", "1kg", "cupboard", 100, [], "breakfast"],
  ["peanutbutter", "Peanut butter", "340g", "cupboard", 160, [], ""],
  ["jam", "Strawberry jam", "454g", "cupboard", 100, [], ""],
  ["tea", "Tea bags", "80 bags", "cupboard", 220, [], "drink"],
  ["coffee", "Instant coffee", "100g", "cupboard", 350, [], "drink"],
  ["sugar", "Sugar", "1kg", "cupboard", 115, [], "baking"],
  ["flour", "Plain flour", "1.5kg", "cupboard", 85, [], "baking"],
  ["oil", "Cooking oil", "1 litre", "cupboard", 220, [], "sunflower vegetable"],
  ["pastasauce", "Pasta sauce", "500g jar", "cupboard", 120, [], "jar"],
  ["noodles", "Instant noodles", "5 pack", "cupboard", 140, ["MandS"], "ramen"],
  ["soup", "Tomato soup", "1 tin", "cupboard", 90, [], "tin"],
  ["peas", "Frozen peas", "1kg", "frozen", 110, [], "veg"],
  ["fishfingers", "Fish fingers", "10 pack", "frozen", 180, [], "fish"],
  ["chips", "Oven chips", "1.5kg", "frozen", 160, ["Coop"], "fries"],
  ["pizza", "Frozen pizza", "1 large", "frozen", 200, [], "margherita"],
  ["icecream", "Ice cream", "2 litre tub", "frozen", 220, [], "vanilla dessert"],
  ["crisps", "Crisps", "6 bags", "snacks", 140, [], "snack"],
  ["chocolate", "Milk chocolate bar", "100g", "snacks", 100, [], "sweets"],
  ["biscuits", "Digestive biscuits", "400g", "snacks", 90, [], "cookies"],
  ["oj", "Orange juice", "1 litre", "snacks", 130, [], "drink"],
  ["cola", "Cola", "2 litre", "snacks", 180, [], "fizzy drink pop"],
  ["water", "Bottled water", "6 x 500ml", "snacks", 150, [], "drink"],
  ["squash", "Orange squash", "1 litre", "snacks", 120, [], "drink cordial"],
  ["loo", "Toilet roll", "9 rolls", "home", 400, [], "toilet paper loo"],
  ["kitchenroll", "Kitchen roll", "2 rolls", "home", 190, [], "paper towel"],
  ["washup", "Washing-up liquid", "450ml", "home", 100, [], "dishes"],
  ["laundry", "Laundry pods", "20 pods", "home", 450, ["MandS"], "washing clothes"],
  ["toothpaste", "Toothpaste", "75ml", "home", 120, [], "teeth"],
  ["showergel", "Shower gel", "250ml", "home", 110, [], "wash body"],
  ["binbags", "Bin bags", "20 bags", "home", 130, ["MandS"], "rubbish"],
].map((r) => ({ id: r[0], name: r[1], size: r[2], cat: r[3], base: r[4], notAt: r[5], words: r[6] }));
const itemById = (id) => ITEMS.find((i) => i.id === id);

// Small, steady "wobble" so each shop is cheaper for some things (same every time).
function wobble(s) {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000 - 0.5; // -0.5 .. 0.5
}
function sells(shop, item) {
  if (item.notAt.includes(shop.id)) return false;
  if (shop.id === "HomeBargains" && !HB_SELLS.includes(item.cat) && item.id !== "plantmilk") return false;
  return true;
}
// EXAMPLE price in pence, or null if this shop does not sell it (in our example data).
function priceOf(shop, item) {
  if (!sells(shop, item)) return null;
  const p = item.base * shop.factor * (1 + wobble(shop.id + item.id) * 0.24);
  return Math.max(20, Math.round(p / 5) * 5 - 1); // ends in 4 or 9, like shop prices
}

// ---------- tiny helpers ----------
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const money = (p) => "£" + (p / 100).toFixed(2);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

// ---------- saved data ----------
let state = load();
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && Array.isArray(raw.basket)) {
      return {
        basket: raw.basket.filter((b) => itemById(b.id)).map((b) => ({ id: b.id, qty: Math.min(MAX_QTY, Math.max(1, b.qty | 0)) })),
        ticks: raw.ticks || {}, listShop: shopById(raw.listShop) ? raw.listShop : "", ratings: raw.ratings || {},
      };
    }
  } catch (e) { /* bad data: start fresh */ }
  return { basket: [], ticks: {}, listShop: "", ratings: {} };
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast("Sorry, this device would not save. Is storage full?"); }
}
const inBasket = (id) => state.basket.find((b) => b.id === id);
const basketCount = () => state.basket.reduce((n, b) => n + b.qty, 0);

// ---------- the money maths ----------
// For each shop: total for the items it sells, plus the items it does not sell.
function compare() {
  const rows = SHOPS.map((shop) => {
    let total = 0; const missing = [];
    for (const b of state.basket) {
      const it = itemById(b.id), p = priceOf(shop, it);
      if (p === null) missing.push(it); else total += p * b.qty;
    }
    return { shop, total, missing, complete: missing.length === 0 };
  });
  const full = rows.filter((r) => r.complete).sort((a, b) => a.total - b.total);
  const part = rows.filter((r) => !r.complete).sort((a, b) => a.missing.length - b.missing.length || a.total - b.total);
  const best = full[0] || null;
  const dearest = full.length > 1 ? full[full.length - 1] : null;
  const saving = best && dearest ? dearest.total - best.total : 0;
  return { full, part, best, dearest, saving };
}

// ---------- view switching ----------
function show(view) {
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== "view-" + view));
  document.querySelectorAll(".tab").forEach((t) => {
    if (t.dataset.view === view) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
  });
  ({ basket: renderBasket, compare: renderCompare, list: renderList, rate: renderRate })[view]();
  window.scrollTo(0, 0);
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => show(t.dataset.view)));
document.addEventListener("click", (e) => { const go = e.target.closest("[data-go]"); if (go) show(go.dataset.go); });

// ---------- BASKET ----------
let pickedCat = "";
function renderCats() {
  $("#catChips").innerHTML = [{ id: "", label: "All", icon: "" }, ...CATS].map((c) =>
    `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${c.id === pickedCat}">${c.icon ? `<span aria-hidden="true">${c.icon}</span> ` : ""}${esc(c.label)}</button>`).join("");
}
$("#catChips").addEventListener("click", (e) => {
  const c = e.target.closest(".chip"); if (!c) return;
  pickedCat = c.dataset.cat; renderCats(); renderItems();
  $(`.chip[data-cat="${pickedCat}"]`).focus();
});
$("#search").addEventListener("input", renderItems);

function qtyControls(it, qty) {
  return `<button type="button" class="qbtn" data-dec="${it.id}" aria-label="One less ${esc(it.name)}" ${qty <= 1 ? "disabled" : ""}>−</button>
    <span class="qty" aria-label="${qty} in basket">${qty}</span>
    <button type="button" class="qbtn" data-inc="${it.id}" aria-label="One more ${esc(it.name)}" ${qty >= MAX_QTY ? "disabled" : ""}>+</button>`;
}
function notAtText(it) {
  const missing = SHOPS.filter((s) => !sells(s, it)).map((s) => s.name);
  return missing.length ? `<span class="tag-missing">Not at ${esc(missing.join(", "))}</span>` : "";
}

function renderBasket() {
  const n = basketCount();
  $("#basketCount").textContent = n ? n : "";
  $("#basketEmpty").hidden = state.basket.length > 0;
  $("#basketBar").hidden = state.basket.length === 0;
  $("#basketList").innerHTML = state.basket.map((b) => {
    const it = itemById(b.id);
    return `<li><span class="item-name"><strong>${esc(it.name)}</strong><span class="meta">${esc(it.size)}</span></span>
      ${qtyControls(it, b.qty)}
      <button type="button" class="qbtn remove" data-del="${it.id}" aria-label="Take ${esc(it.name)} out of basket">✕</button></li>`;
  }).join("");
  if (state.basket.length) {
    const c = compare();
    $("#basketBest").innerHTML = c.best
      ? `Cheapest: <strong>${esc(c.best.shop.name)} ${money(c.best.total)}</strong> <span class="meta">(example price)</span>`
      : `No shop sells everything in your basket. <span class="meta">(example data)</span>`;
  }
  renderItems();
}

function renderItems() {
  const q = norm($("#search").value);
  const list = ITEMS.filter((it) => (!pickedCat || it.cat === pickedCat) &&
    (!q || norm(it.name + " " + it.words + " " + catOf(it.cat).label).includes(q)));
  $("#resultCount").textContent = list.length ? plural(list.length, "food") : "";
  $("#itemEmpty").hidden = list.length > 0;
  $("#itemEmptyText").textContent = q ? `We don't have "${$("#search").value.trim()}" in our list yet. Try another word, like "milk".` : "No food here.";
  $("#itemList").innerHTML = list.map((it) => {
    const b = inBasket(it.id);
    return `<li><span class="item-name"><strong>${esc(it.name)}</strong><span class="meta">${esc(it.size)} · ${catOf(it.cat).icon} ${esc(catOf(it.cat).label)}</span>
      ${b ? `<span class="in-basket">✓ In basket</span>` : ""}${notAtText(it) ? "<br>" + notAtText(it) : ""}</span>
      ${b ? qtyControls(it, b.qty) : `<button type="button" class="btn small" data-add="${it.id}">Add<span class="sr-only"> ${esc(it.name)}</span></button>`}</li>`;
  }).join("");
}

function changeQty(id, d) {
  const b = inBasket(id);
  if (!b) { state.basket.push({ id, qty: 1 }); toast(itemById(id).name + " added ✓"); }
  else b.qty = Math.min(MAX_QTY, Math.max(1, b.qty + d));
  save();
}
document.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add]"), inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), del = e.target.closest("[data-del]");
  if (!add && !inc && !dec && !del) return;
  let refocus = "";
  if (add) { changeQty(add.dataset.add, 1); refocus = `#itemList [data-inc="${add.dataset.add}"]`; }
  if (inc) { changeQty(inc.dataset.inc, 1); refocus = `${inc.closest("ul") ? "#" + inc.closest("ul").id : ""} [data-inc="${inc.dataset.inc}"]`; }
  if (dec) { changeQty(dec.dataset.dec, -1); refocus = `${dec.closest("ul") ? "#" + dec.closest("ul").id : ""} [data-dec="${dec.dataset.dec}"]`; }
  if (del) {
    const id = del.dataset.del;
    state.basket = state.basket.filter((b) => b.id !== id); delete state.ticks[id]; save();
    toast(itemById(id).name + " taken out");
    refocus = "#search";
  }
  renderBasket();
  const f = refocus && document.querySelector(refocus);
  if (f && !f.disabled) f.focus(); else if (refocus) { const alt = document.querySelector(refocus.replace("data-dec", "data-inc")); if (alt) alt.focus(); }
});
$("#goCompare").addEventListener("click", () => show("compare"));

// ---------- COMPARE ----------
function renderCompare() {
  const empty = state.basket.length === 0;
  $("#compareEmpty").hidden = !empty; $("#compareBody").hidden = empty;
  if (empty) return;
  const c = compare();
  const n = basketCount();

  if (c.best) {
    $("#winner").innerHTML = `<span>Cheapest for your ${plural(n, "item")}:</span>
      <span class="big-shop">${esc(c.best.shop.name)}</span>
      <span class="big-price">${money(c.best.total)}</span>
      ${c.saving > 0 ? `<br><span class="save">Save ${money(c.saving)} vs ${esc(c.dearest.shop.name)}</span>` : ""}
      ${c.full.length === 1 ? `<span class="ex">Only this shop sells everything in your basket.</span>` : ""}
      <span class="ex">Example prices only, not live: check the shop.</span>`;
  } else {
    $("#winner").innerHTML = `<span class="big-shop">No shop sells it all</span>
      <span>No shop in our example list sells everything in your basket. Look at "Missing some items" below.</span>
      <span class="ex">Example prices only, not live: check the shop.</span>`;
  }

  // Pins on the drawn map
  $("#pins").innerHTML = SHOPS.map((shop) => {
    const r = c.full.find((x) => x.shop === shop) || c.part.find((x) => x.shop === shop);
    const isBest = c.best && c.best.shop === shop;
    const label = r.complete ? money(r.total) : `${r.missing.length} missing`;
    const aria = `${shop.name}: ${r.complete ? money(r.total) + " example price" : r.missing.length + " items not sold"}${isBest ? ", cheapest" : ""}`;
    return `<button type="button" class="pin${isBest ? " cheapest" : ""}${r.complete ? "" : " part"}" style="left:${shop.x}%;top:${shop.y}%"
      data-shop="${shop.id}" aria-label="${esc(aria)}"><span>${isBest ? "★ " : ""}${esc(shop.short)}</span><span class="p-price">${label}</span></button>`;
  }).join("");

  // Ranked list
  $("#shopList").innerHTML = c.full.map((r, i) => {
    const more = c.best ? r.total - c.best.total : 0;
    return `<li class="${i === 0 ? "first" : ""}"><button type="button" data-shop="${r.shop.id}">
      <span class="rank" aria-label="Number ${i + 1}">${i + 1}</span>
      <span class="s-name"><strong>${esc(r.shop.name)}</strong>${i === 0 ? '<span class="tag-best">Cheapest</span>' : `<span class="s-more">${money(more)} more</span>`}</span>
      <span class="s-price">${money(r.total)}</span></button></li>`;
  }).join("");
  $("#shopList").hidden = c.full.length === 0;
  $("#missingWrap").hidden = c.part.length === 0;
  $("#missingList").innerHTML = c.part.map((r) => {
    const sold = state.basket.length - r.missing.length;
    return `<li><button type="button" data-shop="${r.shop.id}">
      <span class="rank" aria-hidden="true">–</span>
      <span class="s-name"><strong>${esc(r.shop.name)}</strong><span class="tag-missing">Not sold: ${esc(r.missing.map((m) => m.name).join(", "))}</span></span>
      <span class="s-price">${sold ? money(r.total) : "—"}<span class="s-more">${sold ? `for ${sold} of ${state.basket.length}` : "sells none"}</span></span></button></li>`;
  }).join("");
}
["#pins", "#shopList", "#missingList"].forEach((s) => $(s).addEventListener("click", (e) => {
  const b = e.target.closest("[data-shop]"); if (b) openShop(b.dataset.shop);
}));

// ---------- SHOP DETAIL ----------
let detailShop = "";
function stars(n) { return n ? `<span class="my-stars" aria-label="You gave ${n} stars">${"★".repeat(n)}</span>` : ""; }
function openShop(id) {
  const shop = shopById(id); detailShop = id;
  const c = compare();
  const r = c.full.concat(c.part).find((x) => x.shop === shop);
  $("#dTitle").textContent = shop.name;
  $("#dTotal").innerHTML = r.complete
    ? `Your basket: <strong>${money(r.total)}</strong>${c.best && c.best.shop === shop ? ' <span class="tag-best">Cheapest</span>' : c.best ? ` <span class="meta">(${money(r.total - c.best.total)} more than ${esc(c.best.shop.name)})</span>` : ""}`
    : `Items it sells: <strong>${money(r.total)}</strong> <span class="tag-missing">(${plural(r.missing.length, "item")} not sold here)</span>`;
  $("#dItems").innerHTML = state.basket.map((b) => {
    const it = itemById(b.id), p = priceOf(shop, it);
    return `<li class="${p === null ? "notsold" : ""}"><span>${b.qty} × ${esc(it.name)} ${stars(state.ratings[it.id + "|" + id])}</span>
      <span class="d-p">${p === null ? "Not sold here" : money(p * b.qty)}</span></li>`;
  }).join("");
  $("#dMaps").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(shop.name + " near me");
  $("#dMaps").firstChild.textContent = `Find nearest ${shop.name} on Google Maps`;
  $("#detail").showModal();
}
$("#dClose").addEventListener("click", () => $("#detail").close());
$("#detail").addEventListener("click", (e) => { if (e.target === $("#detail")) $("#detail").close(); });
$("#dUse").addEventListener("click", () => {
  state.listShop = detailShop; save(); $("#detail").close(); show("list");
});

// ---------- SHOPPING LIST (tick off in the shop) ----------
function currentListShop() {
  if (state.listShop) return shopById(state.listShop);
  const c = compare();
  return (c.best || c.part[0] || { shop: SHOPS[0] }).shop;
}
function renderList() {
  const empty = state.basket.length === 0;
  $("#listEmpty").hidden = !empty; $("#listBody").hidden = empty;
  if (empty) return;
  const shop = currentListShop();
  const c = compare();
  $("#listShop").innerHTML = SHOPS.map((s) => {
    const r = c.full.concat(c.part).find((x) => x.shop === s);
    return `<option value="${s.id}" ${s === shop ? "selected" : ""}>${esc(s.name)} — ${r.complete ? money(r.total) : plural(r.missing.length, "item") + " missing"}${c.best && c.best.shop === s ? " (cheapest)" : ""}</option>`;
  }).join("");
  let total = 0, done = 0;
  $("#checkList").innerHTML = state.basket.map((b) => {
    const it = itemById(b.id), p = priceOf(shop, it), t = !!state.ticks[it.id];
    if (p !== null) total += p * b.qty;
    if (t) done++;
    return `<li class="${t ? "done" : ""}${p === null ? " notsold" : ""}"><label>
      <input type="checkbox" data-tick="${it.id}" ${t ? "checked" : ""}>
      <span class="c-name">${b.qty} × ${esc(it.name)} <span class="meta">${esc(it.size)}</span> ${stars(state.ratings[it.id + "|" + shop.id])}</span>
      <span class="c-price">${p === null ? "Not sold here" : money(p * b.qty)}</span></label></li>`;
  }).join("");
  $("#listProgress").textContent = done === state.basket.length ? `All done! ${plural(done, "thing")} ticked. 🎉` : `${done} of ${state.basket.length} ticked`;
  $("#listTotal").innerHTML = `Total at ${esc(shop.name)}: ${money(total)} <span class="meta">(example)</span>`;
}
$("#listShop").addEventListener("change", () => { state.listShop = $("#listShop").value; save(); renderList(); $("#listShop").focus(); });
$("#checkList").addEventListener("change", (e) => {
  const id = e.target.dataset.tick; if (!id) return;
  if (e.target.checked) state.ticks[id] = true; else delete state.ticks[id];
  save(); renderList();
  const again = document.querySelector(`[data-tick="${id}"]`); if (again) again.focus();
});
$("#untick").addEventListener("click", () => { state.ticks = {}; save(); renderList(); toast("All unticked"); });
$("#emptyBasket").addEventListener("click", () => { $("#confirm").showModal(); $("#cNo").focus(); });
$("#cNo").addEventListener("click", () => $("#confirm").close());
$("#cYes").addEventListener("click", () => {
  state.basket = []; state.ticks = {}; save(); $("#confirm").close(); toast("Basket emptied"); show("basket");
});

// ---------- RATE (small extra: stars for food you bought) ----------
function starRow(itemId, shopId, name, shopName) {
  const k = itemId + "|" + shopId, cur = state.ratings[k] || 0;
  return `<div class="star-row" role="group" aria-label="Stars for ${esc(name)} from ${esc(shopName)}">${[1, 2, 3, 4, 5].map((n) =>
    `<button type="button" class="star-btn${n <= cur ? " on" : ""}" data-rate="${k}" data-n="${n}" aria-pressed="${n === cur}" aria-label="${n} star${n > 1 ? "s" : ""}">★</button>`).join("")}</div>`;
}
function renderRate() {
  const shop = state.basket.length ? currentListShop() : null;
  const bought = shop ? state.basket.filter((b) => state.ticks[b.id] && priceOf(shop, itemById(b.id)) !== null) : [];
  $("#rateEmpty").hidden = bought.length > 0;
  $("#rateList").innerHTML = bought.map((b) => {
    const it = itemById(b.id);
    return `<li><strong>${esc(it.name)}</strong> <span class="meta">from ${esc(shop.name)}</span>${starRow(it.id, shop.id, it.name, shop.name)}</li>`;
  }).join("");
  const mine = Object.entries(state.ratings).filter(([k]) => itemById(k.split("|")[0]) && shopById(k.split("|")[1]));
  $("#noRatings").hidden = mine.length > 0;
  $("#myRatings").innerHTML = mine.map(([k, n]) => {
    const [iid, sid] = k.split("|"), it = itemById(iid), s = shopById(sid);
    return `<li><div class="r-line"><span><strong>${esc(it.name)}</strong> <span class="meta">${esc(s.name)}</span><br>${stars(n)}</span>
      <button type="button" class="btn small ghost" data-unrate="${k}">Remove<span class="sr-only"> rating for ${esc(it.name)}</span></button></div></li>`;
  }).join("");
}
$("#view-rate").addEventListener("click", (e) => {
  const s = e.target.closest("[data-rate]"), u = e.target.closest("[data-unrate]");
  if (s) {
    state.ratings[s.dataset.rate] = Number(s.dataset.n); save(); renderRate(); toast(`${s.dataset.n} star${s.dataset.n > 1 ? "s" : ""} saved ✓`);
    const f = document.querySelector(`#rateList [data-rate="${s.dataset.rate}"][data-n="${s.dataset.n}"]`); if (f) f.focus();
  }
  if (u) { delete state.ratings[u.dataset.unrate]; save(); renderRate(); toast("Rating removed"); }
});

// ---------- toast ----------
let toastT;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200);
}

// ---------- start ----------
renderCats(); show("basket");
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

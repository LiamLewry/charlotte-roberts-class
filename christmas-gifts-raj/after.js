// Christmas Gift Ideas — AFTER version. Built from BETTER-PROMPT.md.
// No server, no accounts, no AI, no prices. Saved on this phone (localStorage).
// Gift data: ideas.js (shared with BEFORE; its "band" is ignored here) + after-ideas.js (AFTER only).
(() => {
  const KEY = "christmas-gifts-after-v2";          // own key, so BEFORE and AFTER don't mix
  const OLD_KEY = "christmas-gifts-after-v1";      // first version: keep people's lists
  const LIVE_URL = "https://class-christmas-gifts.vercel.app/after"; // send links always open the live app
  const FIND_TYPES = window.AFTER_FIND_TYPES || window.GIFT_TYPES;   // kinds of gift on the Find screen
  const HOBBIES = window.HOBBIES || [];                                           // hobbies.js
  const OTHER = window.OTHER_HOBBY_TEMPLATES || [];                               // "Something else" hobby
  const FIND_IDEAS = window.AFTER_FIND_IDEAS || window.GIFT_IDEAS;                                       // what the Find screen shows (after-ideas.js)
  // byId also holds the OLD short lists, so lists saved or sent earlier still open.
  const IDEAS = window.GIFT_IDEAS.concat(window.AFTER_EXTRA_IDEAS || [], FIND_IDEAS, HOBBIES.flatMap((h) => h.ideas));
  const byId = Object.fromEntries(IDEAS.map((i) => [i.id, i]));
  const ICON = Object.fromEntries(FIND_TYPES.map((t) => [t.id, t.icon]).concat(HOBBIES.map((h) => ["h-" + h.id, h.icon]), [["other", "✨"]]));
  const typeOf = Object.fromEntries(FIND_TYPES.map((t) => [t.id, t]));
  const hobbyOf = Object.fromEntries(HOBBIES.map((h) => [h.id, h]));
  const BUDGETS = [
    { v: "u20", label: "Under £20", e: "🪙", lo: 0, hi: 20 }, { v: "20", label: "£20 to £50", e: "💷", lo: 20, hi: 50 },
    { v: "50", label: "£50 to £100", e: "💰", lo: 50, hi: 100 }, { v: "100", label: "£100 or more", e: "🎁", lo: 100, hi: 1e9 },
    { v: "any", label: "Any budget", e: "🤷" }
  ];
  // Who sees what: kids see kid + any-age ideas, everyone else sees adult + any-age ideas. `not` hides an idea from named people (Nan, Grandad...).
  const KID_WORDS = /(kids?|child(ren)?|son|daughter|niece|nephew|grandson|granddaughter|baby|toddler|boy|girl)/i;
  const isKid = (w) => w === "Kids" || KID_WORDS.test(w || "");
  const okFor = (i, who) => (isKid(who) ? i.age !== "a" : i.age !== "k") && !(i.not || "").split(" ").includes(who);
  const PAGE = 6; // hobby ideas shown at a time

  // ---------- Real UK shops: SEARCH links for the exact item. Never a category page. ----------
  // Shop list + link shapes live in retailers.js. `node link-check.js` tests them in a real browser.
  // blocked-links.js = shop+item links that failed the full check; those buttons are hidden.
  const RET = window.RETAILERS, BLOCKED = new Set(window.BLOCKED_LINKS || []);
  const ORDER = window.FIND_SHOP_ORDER || {};
  // 23 Oct: these shops block/fail for visitors, so swap each for a working one. Amazon UK always first, John Lewis second.
  const SWAP = { sd: "gymshark", jd: "gymshark", currys: "cex", go: "halfords", waterstones: "amazon", thetoyshop: "hobbycraft", dobbies: "lakeland", thomann: "amazon", very: "jl" };
  const shopsFor = (i) => {
    const raw = (i.shops || ORDER[i.cat] || ORDER._default).map((k) => SWAP[k] || k);
    const keys = [...new Set(["amazon", "jl", ...raw])].filter((k) => RET[k] && !BLOCKED.has(k + "|" + i.q)).slice(0, 4);
    return keys.map((k) => ({ k, name: RET[k].name, href: RET[k].url(i.q) }));
  };
  // "Something else" hobby: ideas built from the words the person types. x1-x8 = adult, y1-y8 = child.
  const OTHER_RE = /^[xy][1-8]$/;
  const makeOther = (id, h) => {
    const t = OTHER.find((x) => x.id === "x" + id[1]), kid = id[0] === "y";
    return t ? { id, h, name: t.name(h, kid), line: t.line, cat: "other", q: t.q(h, kid), shops: t.shops } : null;
  };
  const cleanOther = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 28);
  const otherProblem = (s) => (!s || s.length < 2 ? "Type a hobby first, like \"chess\"." : !/^[\p{L} '&\-]+$/u.test(s) ? "Letters only please, like \"chess\"." : "");
  // A saved/shared list entry -> the idea it points to.
  const ideaOf = (x) => byId[x.id] || (x.h && OTHER_RE.test(x.id) ? makeOther(x.id, x.h) : null);
  const same = (x, id, who, h) => x.id === id && x.who === who && (x.h || "") === (h || "");
  const PEOPLE = [
    { v: "Mum", e: "👩" }, { v: "Dad", e: "👨" }, { v: "Nan", e: "👵" }, { v: "Grandad", e: "👴" },
    { v: "Sister", e: "👧" }, { v: "Brother", e: "👦" }, { v: "Friend", e: "🧑" }, { v: "Partner", e: "💑" }, { v: "Kids", e: "🧒" }
  ];
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const gbp = (n) => "£" + n;
  const shopLink = (s, i, cls) => `<a class="${cls}" data-shop="${s.k}" href="${esc(s.href)}" target="_blank" rel="noopener noreferrer">Search at ${esc(s.name)} ↗<span class="sr-only"> for ${esc(i.name)} (opens the shop website in a new tab)</span></a>`;

  // ---------- state ----------
  let S = { intro: true, who: "", type: "", page: 0, stage: 1, custom: [], list: [], hw: "", hb: "", hh: "", ho: "", hs: 1, hp: 0 }; // list: [{ id, who, bought, h? }] (h = "something else" hobby words)
  try {
    const now = JSON.parse(localStorage.getItem(KEY));
    if (now) S = Object.assign(S, now);
    else { // carry over lists from the first version (it had a budget step; that's gone now)
      const old = JSON.parse(localStorage.getItem(OLD_KEY));
      if (old) S = Object.assign(S, { intro: old.intro !== false, custom: old.custom || [], list: old.list || [] });
    }
  } catch (e) { /* start fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } };
  const emojiFor = (w) => (PEOPLE.find((p) => p.v === w) || { e: "🎅" }).e;
  const allWho = () => PEOPLE.map((p) => p.v).concat(S.custom);
  const has = (id, who, h) => S.list.some((x) => same(x, id, who, h));

  const cleanLabel = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 24);
  const labelProblem = (s) => {
    if (!s) return "Type a short label first, like \"Best friend\".";
    if (/@|\d{3,}|https?:/i.test(s)) return "Just a short label please, like \"Uncle\". No emails or phone numbers.";
    if (!/^[\p{L} '&.\-]+$/u.test(s)) return "Use letters only, like \"Best friend\".";
    return "";
  };

  // ---------- tap feedback ----------
  let toastTimer = 0;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  }
  const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* not supported */ } };
  const pop = (el) => { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); };

  // ---------- countdown (real date maths, no made-up data) ----------
  (function countdown() {
    const now = new Date(); let xmas = new Date(now.getFullYear(), 11, 25);
    if (now > new Date(now.getFullYear(), 11, 25, 23, 59)) xmas = new Date(now.getFullYear() + 1, 11, 25);
    const days = Math.ceil((xmas - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    $("#countdown").textContent = days === 0 ? "🎄 It's Christmas Day!" : "🎄 " + days + (days === 1 ? " day" : " days") + " to Christmas";
  })();

  // ---------- screens ----------
  const VIEWS = ["home", "find", "hobbies", "lists", "send", "shared", "shops", "parcels"];
  function show(v, focus) {
    VIEWS.forEach((n) => ($("#view-" + n).hidden = n !== v));
    $$(".tab").forEach((t) => (t.dataset.view === v ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
    if (v === "hobbies") goH(S.hw ? S.hs || 1 : 1);
    if (v === "lists") renderLists();
    if (v === "send") renderSend();
    if (v === "home") renderHome();
    if (v === "shops") renderShops();
    if (v === "parcels") renderParcels();
    window.scrollTo(0, 0);
    if (focus) { const h = $("#view-" + v + " .view-title"); if (h) h.focus({ preventScroll: true }); }
  }
  $$(".tab").forEach((t) => t.addEventListener("click", () => { if (location.hash) clearHash(); show(t.dataset.view, true); }));
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => { goStage(S.who ? S.stage : 1); show(b.dataset.go); }));

  // ---------- Find: 3 steps then 5 ideas ----------
  function goStage(n, focus) {
    S.stage = n; save();
    for (let i = 1; i <= 3; i++) $("#stage-" + i).hidden = i !== n;
    $$(".pdot").forEach((d) => d.classList.toggle("on", +d.dataset.p <= n));
    $$("#stage-2 .who-name").forEach((el) => (el.textContent = S.who));
    if (n === 1) renderPeople();
    if (n === 2) renderLikes();
    if (n === 3) renderResults();
    if (focus) { $("#stage-" + n + " .stage-title").focus({ preventScroll: true }); window.scrollTo(0, 0); }
  }
  $$(".back[data-stage]").forEach((b) => b.addEventListener("click", () => goStage(+b.dataset.stage, true)));

  // Who-is-it-for tiles + "Someone else" label form. Used by Find (#people) and Hobbies (#hPeople).
  function peopleTiles(box, form, current, extraId, pick) {
    const tiles = allWho().map((w) => `<button type="button" class="person" data-v="${esc(w)}" aria-pressed="${w === current}"><span class="em" aria-hidden="true">${emojiFor(w)}</span>${esc(w)}</button>`);
    tiles.push(`<button type="button" class="person other" ${extraId ? `id="${extraId}" ` : ""}data-other="1" aria-expanded="${!form.hidden}"><span class="em" aria-hidden="true">➕</span>Someone else</button>`);
    box.innerHTML = tiles.join("");
    box.querySelectorAll(".person[data-v]").forEach((b) => b.addEventListener("click", () => pick(b.dataset.v)));
    box.querySelector("[data-other]").addEventListener("click", (ev) => { form.hidden = false; ev.currentTarget.setAttribute("aria-expanded", "true"); form.querySelector("input").focus(); });
  }
  function ownLabelForm(form, pick) {
    const input = form.querySelector("input"), msg = form.querySelector(".msg");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = cleanLabel(input.value), problem = labelProblem(v);
      if (problem) { msg.textContent = problem; input.focus(); return; }
      const existing = allWho().find((w) => w.toLowerCase() === v.toLowerCase());
      if (!existing) S.custom.push(v);
      input.value = ""; msg.textContent = ""; form.hidden = true;
      pick(existing || v);
    });
  }
  const renderPeople = () => peopleTiles($("#people"), $("#ownForm"), S.who, "otherBtn", pickWho);
  function pickWho(w) { S.who = w; S.page = 0; save(); buzz(); goStage(2, true); }
  ownLabelForm($("#ownForm"), pickWho);

  function optionList(el, items, current, onPick) {
    el.innerHTML = items.map((it) => `<button type="button" class="opt" data-v="${esc(it.v)}" aria-pressed="${it.v === current}"><span class="em" aria-hidden="true">${it.e}</span>${esc(it.label)}</button>`).join("");
    el.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => onPick(b.dataset.v)));
  }
  function renderLikes() {
    optionList($("#likes"), FIND_TYPES.map((t) => ({ v: t.id, label: t.label, e: t.icon })).concat([{ v: "any", label: "Not sure", e: "🤷" }]),
      S.type || "", (v) => { S.type = v; S.page = 0; save(); buzz(); goStage(3, true); });
  }

  // Ideas of the kind they like. "Not sure" mixes one of each kind, so the first 5 are varied.
  function ranked() {
    const type = S.type === "any" ? "" : S.type;
    const mine = (id) => FIND_IDEAS.filter((i) => i.cat === id && (typeOf[id].kidsType || okFor(i, S.who)));  // "For kids" is already for children
    if (type) return mine(type);
    const groups = FIND_TYPES.map((t) => mine(t.id)), out = [];
    for (let r = 0; groups.some((g) => g[r]); r++) groups.forEach((g) => { if (g[r]) out.push(g[r]); });
    return out;
  }
  function renderResults() {
    const all = ranked(), pages = Math.max(1, Math.ceil(all.length / 5));
    if (S.page >= pages) S.page = 0;
    const five = all.slice(S.page * 5, S.page * 5 + 5);
    $("#resultsTitle").textContent = (S.page === 0 ? five.length + " ideas for " : five.length + " more ideas for ") + S.who;
    const typeLabel = S.type && S.type !== "any" ? typeOf[S.type].icon + " " + typeOf[S.type].label : "Not sure";
    $("#summary").innerHTML =
      `<button type="button" class="pill" data-stage="1"><span aria-hidden="true">${emojiFor(S.who)}</span> ${esc(S.who)} <span class="chg">Change<span class="sr-only"> who it's for</span></span></button>` +
      `<button type="button" class="pill" data-stage="2">${esc(typeLabel)} <span class="chg">Change<span class="sr-only"> what they like</span></span></button>`;
    $$("#summary .pill").forEach((p) => p.addEventListener("click", () => goStage(+p.dataset.stage, true)));
    $("#ideaList").innerHTML = five.map((i, n) => cardHtml(i, true, S.page * 5 + n + 1)).join("");
    $("#ideaList").querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => toggleAdd(b)));
    $("#moreBtn").hidden = all.length <= 5;
    $("#moreBtn").textContent = S.page + 1 >= pages ? "Back to the first 5 ideas" : "Show 5 more ideas";
  }
  $("#moreBtn").addEventListener("click", () => {
    const pages = Math.ceil(ranked().length / 5);
    S.page = (S.page + 1) % pages; save(); buzz(); renderResults();
    $("#resultsTitle").focus({ preventScroll: true }); window.scrollTo(0, 0);
  });
  $("#restartBtn").addEventListener("click", () => { S.who = ""; S.type = ""; S.page = 0; save(); goStage(1, true); });

  // One big button for the best shop, then "More shops" (a simple open/close list).
  function shopBlock(i) {
    const [main, ...more] = shopsFor(i);
    if (!main) return "";
    return shopLink(main, i, "btn shop") + (more.length ?
      `<details class="more-shops"><summary>More shops (${more.length})<span class="sr-only"> for ${esc(i.name)}</span></summary>
        <div class="shop-list">${more.map((s) => shopLink(s, i, "btn ghost shop-alt")).join("")}</div></details>` : "");
  }
  const priceHtml = (i) => (i.lo != null ? `<p class="typ">Typical price ${gbp(i.lo)} to ${gbp(i.hi)} <small>a guide, not live</small></p>` : "");
  function cardHtml(i, addBtn, rank, who) {
    const who2 = who || S.who, added = addBtn && has(i.id, who2, i.h);
    return `<li class="card${added ? " is-added" : ""}">${rank ? `<span class="rank" aria-hidden="true">${rank}</span>` : ""}
      <div class="card-head"><div class="ic" aria-hidden="true">${ICON[i.cat]}</div><div>
      <h4>${esc(i.name)}</h4><p>${esc(i.line)}</p>${priceHtml(i)}</div></div>
      <div class="actions">
        ${addBtn ? `<button type="button" class="btn ${added ? "added" : ""}" data-add="${i.id}"${i.h ? ` data-h="${esc(i.h)}"` : ""} aria-pressed="${added}">${added ? "✓ Saved for " + esc(who2) : "⭐ Save Gift for " + esc(who2)}</button>` : ""}
        ${shopBlock(i)}
      </div></li>`;
  }
  function toggleAdd(btn, who) {
    const id = btn.dataset.add, h = btn.dataset.h || "", w = who || S.who;
    if (has(id, w, h)) { S.list = S.list.filter((x) => !same(x, id, w, h)); toast("Taken off " + w + "'s list"); }
    else { S.list.push(h ? { id, who: w, bought: false, h } : { id, who: w, bought: false }); toast("✓ Added to " + w + "'s list"); }
    save(); updateCount(); buzz();
    const on = has(id, w, h);
    btn.classList.toggle("added", on); btn.setAttribute("aria-pressed", on);
    btn.textContent = on ? "✓ Saved for " + w : "⭐ Save Gift for " + w;
    btn.closest(".card").classList.toggle("is-added", on); pop(btn);
  }
  function updateCount() {
    const n = S.list.length, c = $("#listCount");
    c.textContent = n; c.hidden = !n; c.setAttribute("aria-label", n + " gifts on your lists");
  }

  // ---------- Hobbies: who -> budget -> hobby -> ideas ----------
  function goH(n, focus) {
    S.hs = n; save();
    for (let i = 1; i <= 4; i++) $("#hstage-" + i).hidden = i !== n;
    $$("#hProgress .pdot").forEach((d) => d.classList.toggle("on", +d.dataset.p <= n));
    $$("#hstage-2 .who-name, #hstage-3 .who-name").forEach((el) => (el.textContent = S.hw));
    if (n === 1) peopleTiles($("#hPeople"), $("#hOwnForm"), S.hw, "", pickHWho);
    if (n === 2) optionList($("#hBudget"), BUDGETS.map((b) => ({ v: b.v, label: b.label, e: b.e })), S.hb, (v) => { S.hb = v; S.hp = 0; save(); buzz(); goH(3, true); });
    if (n === 3) renderHobbyPick();
    if (n === 4) renderHobbyResults();
    if (focus) { const t = $("#hstage-" + n + " .stage-title"); if (t) t.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  }
  $$("[data-hstage]").forEach((b) => b.addEventListener("click", () => goH(+b.dataset.hstage, true)));
  function pickHWho(w) { S.hw = w; S.hp = 0; save(); buzz(); goH(2, true); }
  ownLabelForm($("#hOwnForm"), pickHWho);

  function renderHobbyPick() {
    $("#hOtherForm").hidden = S.hh !== "other";
    optionList($("#hHobbies"), HOBBIES.map((h) => ({ v: h.id, label: h.label, e: h.icon })).concat([{ v: "other", label: "Something else", e: "✨" }]), S.hh, (v) => {
      S.hh = v; S.hp = 0; save(); buzz();
      if (v === "other") { $("#hOtherForm").hidden = false; $("#hOtherText").value = S.ho || ""; $("#hOtherText").focus(); $$("#hHobbies .opt").forEach((o) => o.setAttribute("aria-pressed", o.dataset.v === "other")); }
      else goH(4, true);
    });
  }
  $("#hOtherForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = cleanOther($("#hOtherText").value), problem = otherProblem(v);
    if (problem) { $("#hOtherMsg").textContent = problem; $("#hOtherText").focus(); return; }
    $("#hOtherMsg").textContent = ""; S.ho = v; S.hp = 0; save(); buzz(); goH(4, true);
  });

  // The ideas for the chosen hobby, kept to the person (child or not) and the budget, best fit first.
  let exact = 0; // how many of the ideas really fit the budget
  function hobbyIdeas() {
    const kid = isKid(S.hw);
    if (S.hh === "other") return OTHER.map((t) => makeOther((kid ? "y" : "x") + t.id[1], S.ho)).filter(Boolean);
    const h = hobbyOf[S.hh]; if (!h) return [];
    const b = BUDGETS.find((x) => x.v === S.hb), list = h.ideas.filter((i) => !i.gone && okFor(i, S.hw));
    exact = list.length;
    if (!b || b.v === "any") return list;
    const sc = list.map((i, n) => { const ov = Math.min(i.hi, b.hi) - Math.max(i.lo, b.lo); return { i, n, fit: ov / (i.hi - i.lo || 1), ov, gap: Math.max(i.lo - b.hi, b.lo - i.hi, 0) }; });
    const fits = sc.filter((x) => x.ov > 0 && x.fit >= 0.15).sort((a, c) => c.fit - a.fit || a.n - c.n);
    exact = fits.length;
    // Fewer than 3 fit: add the closest-priced ones, so the page is never empty.
    const near = exact >= 3 ? [] : sc.filter((x) => !fits.includes(x)).sort((a, c) => a.gap - c.gap || a.n - c.n).slice(0, 4 - exact);
    return fits.concat(near).map((x) => x.i);
  }
  function renderHobbyResults() {
    const all = hobbyIdeas(), pages = Math.max(1, Math.ceil(all.length / PAGE)), other = S.hh === "other";
    if (S.hp >= pages) S.hp = 0;
    const part = all.slice(S.hp * PAGE, S.hp * PAGE + PAGE), hob = other ? { label: S.ho, icon: "✨" } : hobbyOf[S.hh] || { label: "", icon: "" };
    const bud = BUDGETS.find((x) => x.v === S.hb) || BUDGETS[4];
    $("#hResultsTitle").textContent = (other ? S.ho.charAt(0).toUpperCase() + S.ho.slice(1) : hob.label) + " gifts for " + S.hw;
    $("#hSummary").innerHTML = [
      [1, `<span aria-hidden="true">${emojiFor(S.hw)}</span> ${esc(S.hw)}`, " who it's for"],
      [2, `${bud.e} ${esc(bud.label)}`, " the budget"],
      [3, `${hob.icon} ${esc(hob.label)}`, " the hobby"]
    ].map((p) => `<button type="button" class="pill" data-hstage="${p[0]}">${p[1]} <span class="chg">Change<span class="sr-only">${p[2]}</span></span></button>`).join("");
    $$("#hSummary .pill").forEach((p) => p.addEventListener("click", () => goH(+p.dataset.hstage, true)));
    $("#hPriceNote").innerHTML = other
      ? "<strong>We don't know prices for this one.</strong> Tap a shop to see today's price."
      : "<strong>Typical price = a guide, not live.</strong> Tap a shop to see today's price.";
    $("#hCount").textContent = !all.length ? "" : exact === 0 ? "No ideas fit that budget. These are the closest in price." : exact < all.length ? "Only " + exact + (exact === 1 ? " idea fits" : " ideas fit") + " that budget. We added the closest in price." :
      all.length <= PAGE ? all.length + " ideas that fit." : "Ideas " + (S.hp * PAGE + 1) + " to " + (S.hp * PAGE + part.length) + " of " + all.length + " that fit.";
    $("#hNone").hidden = all.length > 0;
    $("#hNone").textContent = all.length ? "" : "No " + hob.label.toLowerCase() + " ideas near that budget. Tap Change on the budget.";
    $("#hIdeaList").innerHTML = part.map((i, n) => cardHtml(i, true, S.hp * PAGE + n + 1, S.hw)).join("");
    $$("#hIdeaList [data-add]").forEach((b) => b.addEventListener("click", () => toggleAdd(b, S.hw)));
    $("#hMoreBtn").hidden = all.length <= PAGE;
    $("#hMoreBtn").textContent = S.hp + 1 >= pages ? "Back to the first ideas" : "Show more ideas";
  }
  $("#hMoreBtn").addEventListener("click", () => {
    const pages = Math.ceil(hobbyIdeas().length / PAGE);
    S.hp = (S.hp + 1) % pages; save(); buzz(); renderHobbyResults();
    $("#hResultsTitle").focus({ preventScroll: true }); window.scrollTo(0, 0);
  });
  $("#hRestartBtn").addEventListener("click", () => { S.hw = ""; S.hb = ""; S.hh = ""; S.hp = 0; save(); goH(1, true); });

  // ---------- My lists (with Bought tick) ----------
  const peopleWithItems = () => allWho().concat(S.list.map((x) => x.who)).filter((w, i, a) => a.indexOf(w) === i && S.list.some((x) => x.who === w && ideaOf(x)));
  function renderLists() {
    const people = peopleWithItems();
    $("#listsEmpty").hidden = people.length > 0;
    $("#groups").innerHTML = people.map((w) => {
      const items = S.list.filter((x) => x.who === w && ideaOf(x));
      const got = items.filter((x) => x.bought).length, pct = Math.round((got / items.length) * 100);
      return `<section class="group" aria-label="List for ${esc(w)}"><h3><span aria-hidden="true">${emojiFor(w)}</span> For ${esc(w)}</h3>
        <div class="bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
        <p class="bar-text">${got === items.length ? "🎉 All " + items.length + " bought!" : got + " of " + items.length + " bought"}</p>
        ${items.map((x) => {
          const i = ideaOf(x), main = shopsFor(i)[0], hh = x.h ? ` data-h="${esc(x.h)}"` : "";
          return `<div class="item${x.bought ? " bought" : ""}"><p class="name"><span>${esc(i.name)}</span></p>
            <div class="item-btns">
              <button type="button" class="btn ghost small bought-btn" data-bought="${i.id}"${hh} data-who="${esc(w)}" aria-pressed="${!!x.bought}">${x.bought ? "✓ Bought" : "Mark as bought"}<span class="sr-only"> ${esc(i.name)}</span></button>
              ${main ? `<a class="btn shop small" data-shop="${main.k}" href="${esc(main.href)}" target="_blank" rel="noopener noreferrer">${esc(main.name)} ↗<span class="sr-only">: search for ${esc(i.name)}, new tab</span></a>` : ""}
              <button type="button" class="link-btn rm" data-rm="${i.id}"${hh} data-who="${esc(w)}">Remove<span class="sr-only"> ${esc(i.name)}</span></button>
            </div></div>`;
        }).join("")}
        <button type="button" class="btn send" data-send="${esc(w)}">✉️ Share ${esc(w)}'s List</button></section>`;
    }).join("");
    $$("#groups [data-bought]").forEach((b) => b.addEventListener("click", () => {
      const it = S.list.find((x) => same(x, b.dataset.bought, b.dataset.who, b.dataset.h));
      if (!it) return;
      it.bought = !it.bought; save(); buzz();
      toast(it.bought ? "✓ Marked as bought" : "Not bought yet");
      renderLists();
      const again = $$(`#groups [data-bought="${it.id}"]`).find((a) => a.dataset.who === it.who && (a.dataset.h || "") === (it.h || "")); if (again) { again.focus(); pop(again); }
    }));
    $$("#groups [data-rm]").forEach((b) => b.addEventListener("click", () => {
      S.list = S.list.filter((x) => !same(x, b.dataset.rm, b.dataset.who, b.dataset.h)); save(); updateCount();
      toast("Removed from " + b.dataset.who + "'s list"); renderLists();
    }));
    $$("#groups [data-send]").forEach((b) => b.addEventListener("click", () => { sendWho = b.dataset.send; show("send", true); }));
  }

  // ---------- Send ----------
  // The list travels inside the link (after the #). Nothing is stored on a server.
  let sendWho = "";
  const tokenOf = (x) => x.id + (x.h ? "." + encodeURIComponent(x.h) : ""); // "x3.chess" = a "something else" hobby idea
  const linkFor = (w) => LIVE_URL + "#for=" + encodeURIComponent(w) + "&ideas=" + S.list.filter((x) => x.who === w && ideaOf(x)).map(tokenOf).join(",");
  function renderSend() {
    const people = peopleWithItems();
    $("#sendEmpty").hidden = people.length > 0; $("#sendBox").hidden = !people.length;
    if (!people.length) return;
    if (!people.includes(sendWho)) sendWho = people.includes(S.who) ? S.who : people[0];
    optionList($("#sendWho"), people.map((w) => ({ v: w, label: w, e: emojiFor(w) })), sendWho, (v) => { sendWho = v; buzz(); renderSend(); });
    $("#sendPreview").innerHTML = S.list.filter((x) => x.who === sendWho && ideaOf(x)).map((x) => `<li>${esc(ideaOf(x).name)}</li>`).join("");
    $("#shareLink").value = linkFor(sendWho);
  }
  async function copyText(text, input) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      try { input.focus(); input.select(); if (document.execCommand("copy")) return true; } catch (e2) { /* no copy */ }
      return false;
    }
  }
  $("#copyBtn").addEventListener("click", async () => {
    const ok = await copyText($("#shareLink").value, $("#shareLink"));
    toast(ok ? "✓ Link copied. Paste it into a message." : "Press and hold the link, then choose Copy.");
  });
  $("#shareBtn").addEventListener("click", async () => {
    const url = $("#shareLink").value;
    if (navigator.share) {
      try { await navigator.share({ title: "Gift ideas for " + sendWho, text: "Christmas gift ideas for " + sendWho + ":", url }); toast("✓ Sent"); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    const ok = await copyText(url, $("#shareLink"));
    toast(ok ? "✓ Link copied. Paste it into a message." : "Press and hold the link, then choose Copy.");
  });

  // ---------- Opening a sent link ----------
  let shared = null;
  function clearHash() { history.replaceState(null, "", location.pathname + location.search); shared = null; }
  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.has("ideas")) return false;
    let who = cleanLabel(h.get("for"));
    if (labelProblem(who)) who = "";
    const items = (h.get("ideas") || "").split(",").map((t) => { const d = t.indexOf("."); return d < 0 ? { id: t } : { id: t.slice(0, d), h: cleanOther(t.slice(d + 1)) }; })
      .filter((x, i, a) => ideaOf(x) && !otherProblem(x.h || "ok") && a.findIndex((y) => y.id === x.id && (y.h || "") === (x.h || "")) === i).slice(0, 60);
    shared = { who, items };
    $("#sharedTitle").textContent = who ? "Gift ideas for " + who : "Gift ideas";
    $("#sharedList").innerHTML = items.map((x) => cardHtml(ideaOf(x), false)).join("");
    $("#sharedEmpty").hidden = items.length > 0;
    $("#saveShared").hidden = !items.length;
    show("shared");
    return true;
  }
  $("#saveShared").addEventListener("click", () => {
    if (!shared) return;
    const w = shared.who || "Friend";
    if (!allWho().includes(w)) S.custom.push(w);
    shared.items.forEach((x) => { if (!has(x.id, w, x.h)) S.list.push(x.h ? { id: x.id, who: w, bought: false, h: x.h } : { id: x.id, who: w, bought: false }); });
    save(); updateCount(); buzz(); toast("✓ Saved to My lists, under " + w);
  });
  $("#closeShared").addEventListener("click", () => { clearHash(); goStage(1); show("find", true); });
  window.addEventListener("hashchange", () => { if (!readHash()) show("home"); });


  // ---------- ROUND 2 (11 Nov 2026): Raj's Home, Shop Links and Parcels ----------
  const SPORTS = ["f2", "gy9", "gn1"].map((id) => byId[id]).filter(Boolean);   // football shirt, trainers, sports bag
  function renderHome() {
    const n = S.list.length, bought = S.list.filter((x) => x.bought).length;
    $("#homeCount").textContent = n ? n + (n === 1 ? " gift saved" : " gifts saved") + " · " + bought + " bought" : "No gifts saved yet";
    $("#homeSports").innerHTML = SPORTS.map((i) => cardHtml(i, false)).join("");
  }
  // Shops: the shop's own front page (origin of its search link). Nothing invented.
  const HOME_SHOPS = ["sd", "jd", "amazon", "jl", "gymshark", "very", "currys", "halfords", "hobbycraft", "lakeland", "thetoyshop", "waterstones"];
  function renderShops() {
    $("#shopsList").innerHTML = HOME_SHOPS.filter((k) => RET[k]).map((k) => {
      const home = new URL(RET[k].url("gift")).origin + "/";
      return `<li class="shop-row"><span class="shop-name">${esc(RET[k].name)}</span>
        <a class="btn shop" href="${esc(home)}" target="_blank" rel="noopener noreferrer">Visit Shop ↗<span class="sr-only"> ${esc(RET[k].name)} (opens in a new tab)</span></a></li>`;
    }).join("");
  }
  // Parcels: plan wrapping + posting for each bought gift. Tracking opens the carrier's own website.
  const CARRIERS = {
    rm: { name: "Royal Mail", url: (n) => "https://www.royalmail.com/track-your-item#/tracking-results/" + encodeURIComponent(n) },
    evri: { name: "Evri", url: () => "https://www.evri.com/" },
    dpd: { name: "DPD", url: () => "https://www.dpd.co.uk/" },
    pf: { name: "Parcelforce", url: () => "https://www.parcelforce.com/" },
  };
  const pkey = (x) => x.id + "|" + x.who + "|" + (x.h || "");
  const pOf = (x) => { S.parcels = S.parcels || {}; return S.parcels[pkey(x)] || (S.parcels[pkey(x)] = { wrap: false, label: false, post: false, carrier: "rm", track: "" }); };
  function renderParcels() {
    const items = S.list.filter((x) => x.bought && ideaOf(x));
    $("#parcelsEmpty").hidden = items.length > 0;
    $("#parcelsList").innerHTML = items.map((x, n) => {
      const i = ideaOf(x), p = pOf(x), k = esc(pkey(x)), done = p.wrap && p.label && p.post;
      const step = (f, em, txt) => `<label class="pstep"><input type="checkbox" data-pf="${f}" data-pk="${k}" ${p[f] ? "checked" : ""}> <span aria-hidden="true">${em}</span> ${txt}</label>`;
      return `<li class="card parcel${done ? " is-done" : ""}">
        <h3>${esc(i.name)}</h3><p class="hint">For ${esc(x.who)}${done ? " · ✅ On its way!" : ""}</p>
        <div class="psteps">${step("wrap", "🎀", "Wrapped")}${step("label", "🏷️", "Label on")}${step("post", "📮", "Posted")}</div>
        <div class="ptrack">
          <label class="field-label" for="pc${n}">Sent with</label>
          <select id="pc${n}" data-pcar="${k}">${Object.entries(CARRIERS).map(([c, v]) => `<option value="${c}" ${p.carrier === c ? "selected" : ""}>${v.name}</option>`).join("")}</select>
          <label class="field-label" for="pt${n}">Tracking number</label>
          <input id="pt${n}" type="text" data-ptrack="${k}" value="${esc(p.track)}" maxlength="30" autocomplete="off" autocapitalize="characters" placeholder="From your receipt">
          <button class="btn big track-btn" type="button" data-pgo="${k}">📦 Track Parcel</button>
        </div></li>`;
    }).join("");
  }
  const findByKey = (k) => S.list.find((x) => pkey(x) === k);
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.pf) { const x = findByKey(t.dataset.pk); if (!x) return; pOf(x)[t.dataset.pf] = t.checked; save(); buzz(); if (t.checked) toast("✓ Done"); const f = t.dataset.pf, k = t.dataset.pk; renderParcels(); const again = $$("[data-pf]").find((b) => b.dataset.pf === f && b.dataset.pk === k); if (again) again.focus(); }
    if (t.dataset.pcar) { const x = findByKey(t.dataset.pcar); if (x) { pOf(x).carrier = t.value; save(); } }
  });
  document.addEventListener("input", (e) => {
    const t = e.target; if (!t.dataset.ptrack) return;
    const x = findByKey(t.dataset.ptrack); if (x) { pOf(x).track = t.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 30); save(); }
  });
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-pgo]"); if (g) {
      const x = findByKey(g.dataset.pgo); if (!x) return;
      const p = pOf(x), c = CARRIERS[p.carrier] || CARRIERS.rm;
      if (!/^[A-Z0-9]{8,30}$/.test(p.track)) { toast("Type the tracking number from your receipt first."); const inp = $$("[data-ptrack]").find((i) => i.dataset.ptrack === g.dataset.pgo); if (inp) inp.focus(); return; }
      if (p.carrier !== "rm") { try { navigator.clipboard.writeText(p.track); } catch (err) { /* fine */ } toast("Number copied. Paste it on the " + c.name + " website."); }
      window.open(c.url(p.track), "_blank", "noopener");
      return;
    }
    const h = e.target.closest("[data-home]"); if (h) { if (location.hash) clearHash(); if (h.dataset.home === "hobbies" || h.dataset.home === "find") goStage(S.who ? S.stage : 1); show(h.dataset.home, true); }
  });

  // ---------- First visit welcome ----------
  $("#welcome").hidden = !S.intro;
  $("#gotIt").addEventListener("click", () => { S.intro = false; save(); $("#welcome").hidden = true; $("#stage-1 .stage-title").focus(); });

  // ---------- start ----------
  goStage(S.who ? S.stage || 1 : 1); goH(S.hw ? S.hs || 1 : 1); updateCount();
  if (!readHash()) show("home");   // round 2: start on Home
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();

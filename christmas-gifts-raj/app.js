// Christmas Gift Ideas — app logic. No server, no accounts. Saved on this device (localStorage).
(() => {
  const KEY = "christmas-gifts-v1";
  const TYPES = window.GIFT_TYPES, BANDS = window.GIFT_BANDS, IDEAS = window.GIFT_IDEAS;
  const byId = Object.fromEntries(IDEAS.map((i) => [i.id, i]));
  const typeOf = Object.fromEntries(TYPES.map((t) => [t.id, t]));
  const bandOf = Object.fromEntries(BANDS.map((b) => [b.id, b]));
  const BASE_WHO = ["Mum", "Dad", "Sister", "Brother", "Nan", "Grandad", "Auntie", "Uncle", "Cousin", "Friend"];
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Shop links: plain search pages on the shop's own site. No affiliate codes.
  const shopUrl = (q) => "https://www.sportsdirect.com/searchresults?descriptionfilter=" + encodeURIComponent(q);
  // Send links always point to the live app, so family can open them on any phone.
  const LIVE_URL = "https://class-christmas-gifts.vercel.app/";
  const webUrl = (q) => "https://www.google.com/search?q=" + encodeURIComponent(q + " gift");

  // ---------- state ----------
  let S = { who: "Mum", band: "", type: "", custom: [], list: [] }; // list: [{ id, who }]
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* start fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } };
  const allWho = () => BASE_WHO.concat(S.custom);
  if (!allWho().includes(S.who)) S.who = "Mum";

  // Labels: short and plain. Gently stop emails / phone numbers.
  const cleanLabel = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 24);
  const labelProblem = (s) => {
    if (!s) return "Type a short label first, like \"Best friend\".";
    if (/@|\d{3,}|https?:/i.test(s)) return "Just a short label please, like \"Uncle\". No emails or phone numbers.";
    if (!/^[\p{L} '&.\-]+$/u.test(s)) return "Use letters only, like \"Best friend\".";
    return "";
  };
  const has = (id, who) => S.list.some((x) => x.id === id && x.who === who);

  // ---------- views ----------
  const VIEWS = ["ideas", "list", "send", "shared"];
  function show(v) {
    VIEWS.forEach((n) => ($("#view-" + n).hidden = n !== v));
    document.querySelectorAll(".tab").forEach((t) => (t.dataset.view === v ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
    if (v === "list") renderList();
    if (v === "send") renderSend();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => { if (location.hash) clearHash(); show(t.dataset.view); }));
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => show(b.dataset.go)));

  // ---------- chips ----------
  function chips(el, items, current, onPick) {
    el.innerHTML = items.map((it) => `<button type="button" class="chip" data-v="${esc(it.v)}" aria-pressed="${it.v === current}">${esc(it.label)}</button>`).join("");
    el.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => onPick(c.dataset.v)));
  }
  function renderChips() {
    chips($("#whoChips"), allWho().map((w) => ({ v: w, label: w })), S.who, (v) => { S.who = v; save(); renderChips(); renderIdeas(); });
    chips($("#bandChips"), [{ v: "", label: "Any budget" }].concat(BANDS.map((b) => ({ v: b.id, label: b.label }))), S.band, (v) => { S.band = v; save(); renderChips(); renderIdeas(); });
    chips($("#typeChips"), [{ v: "", label: "All types" }].concat(TYPES.map((t) => ({ v: t.id, label: t.icon + " " + t.label }))), S.type, (v) => { S.type = v; save(); renderChips(); renderIdeas(); });
    $("#removeWho").hidden = !S.custom.includes(S.who);
    $("#removeWho").textContent = "Remove the label \"" + S.who + "\"";
  }

  // ---------- idea cards ----------
  function bandHtml(i) {
    return `<p class="band">Guide: ${esc(bandOf[i.band].label)}<small>guide only: check the shop for the real price</small></p>`;
  }
  function cardHtml(i, addBtn) {
    const t = typeOf[i.cat];
    const added = addBtn && has(i.id, S.who);
    return `<li class="card"><div class="card-head"><div class="ic" aria-hidden="true">${t.icon}</div><div>
      <h3>${esc(i.name)}</h3><p>${esc(i.line)}</p>${bandHtml(i)}</div></div>
      <div class="actions">
        ${addBtn ? `<button type="button" class="btn ${added ? "added" : ""}" data-add="${i.id}" aria-pressed="${added}">${added ? "✓ On " + esc(S.who) + "'s list" : "+ Add for " + esc(S.who)}</button>` : ""}
        <a class="btn shop" href="${shopUrl(i.q)}" target="_blank" rel="noopener noreferrer">Find it in the shop ↗<span class="sr-only"> (Sports Direct website, opens a new tab)</span></a>
        <a class="also" href="${webUrl(i.q)}" target="_blank" rel="noopener noreferrer">Also try: search the web ↗<span class="sr-only"> (opens a new tab)</span></a>
      </div></li>`;
  }
  function renderIdeas() {
    const list = IDEAS.filter((i) => (!S.band || i.band === S.band) && (!S.type || i.cat === S.type));
    $("#ideaList").innerHTML = list.map((i) => cardHtml(i, true)).join("");
    $("#ideasEmpty").hidden = list.length > 0;
    $("#resultCount").textContent = list.length ? list.length + (list.length === 1 ? " idea" : " ideas") + " for " + S.who : "";
    $("#ideaList").querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => toggle(b.dataset.add, b)));
  }
  function toggle(id, btn) {
    if (has(id, S.who)) S.list = S.list.filter((x) => !(x.id === id && x.who === S.who));
    else S.list.push({ id, who: S.who });
    save(); updateCount();
    const on = has(id, S.who);
    btn.classList.toggle("added", on); btn.setAttribute("aria-pressed", on);
    btn.textContent = on ? "✓ On " + S.who + "'s list" : "+ Add for " + S.who;
  }
  function updateCount() {
    const n = S.list.length;
    $("#listCount").textContent = n; $("#listCount").hidden = !n;
    $("#listCount").setAttribute("aria-label", n + " on the list");
  }
  $("#resetFilters").addEventListener("click", () => { S.band = ""; S.type = ""; save(); renderChips(); renderIdeas(); });

  // ---------- add / remove own label ----------
  $("#ownForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = cleanLabel($("#ownLabel").value), problem = labelProblem(v);
    if (problem) { $("#ownMsg").textContent = problem; $("#ownLabel").focus(); return; }
    const existing = allWho().find((w) => w.toLowerCase() === v.toLowerCase());
    if (!existing) S.custom.push(v);
    S.who = existing || v; save();
    $("#ownLabel").value = ""; $("#ownMsg").textContent = ""; $("#ownBox").open = false;
    renderChips(); renderIdeas();
  });
  $("#removeWho").addEventListener("click", () => {
    const w = S.who, n = S.list.filter((x) => x.who === w).length;
    if (n && !confirm("Remove \"" + w + "\" and their " + n + " gift idea" + (n === 1 ? "" : "s") + "?")) return;
    S.custom = S.custom.filter((c) => c !== w); S.list = S.list.filter((x) => x.who !== w); S.who = "Mum";
    save(); updateCount(); renderChips(); renderIdeas();
  });

  // ---------- my list ----------
  const peopleWithItems = () => allWho().concat(S.list.map((x) => x.who)).filter((w, i, a) => a.indexOf(w) === i && S.list.some((x) => x.who === w));
  function renderList() {
    const people = peopleWithItems();
    $("#listEmpty").hidden = people.length > 0;
    $("#listGroups").innerHTML = people.map((w) => {
      const items = S.list.filter((x) => x.who === w && byId[x.id]);
      return `<div class="group"><h3>For ${esc(w)} (${items.length})</h3>${items.map((x) => {
        const i = byId[x.id];
        return `<div class="item"><span class="name">${esc(i.name)}<small>Guide: ${esc(bandOf[i.band].label)} (check the shop)</small></span>
          <a class="btn shop" href="${shopUrl(i.q)}" target="_blank" rel="noopener noreferrer">Shop ↗<span class="sr-only"> for ${esc(i.name)} on Sports Direct, new tab</span></a>
          <button type="button" class="btn ghost" data-rm="${i.id}" data-who="${esc(w)}">Remove<span class="sr-only"> ${esc(i.name)}</span></button></div>`;
      }).join("")}<button type="button" class="btn send" data-send="${esc(w)}">✉️ Send ${esc(w)}'s list</button></div>`;
    }).join("");
    $("#listGroups").querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => {
      S.list = S.list.filter((x) => !(x.id === b.dataset.rm && x.who === b.dataset.who)); save(); updateCount(); renderList(); renderIdeas();
    }));
    $("#listGroups").querySelectorAll("[data-send]").forEach((b) => b.addEventListener("click", () => { sendWho = b.dataset.send; show("send"); }));
  }

  // ---------- send a link ----------
  // The list travels inside the link itself (after the #). Nothing is stored on a server.
  let sendWho = "";
  const linkFor = (w) => {
    const ids = S.list.filter((x) => x.who === w).map((x) => x.id);
    return LIVE_URL + "#for=" + encodeURIComponent(w) + "&ideas=" + ids.join(",");
  };
  function renderSend() {
    const people = peopleWithItems();
    $("#sendEmpty").hidden = people.length > 0; $("#sendBox").hidden = !people.length;
    $("#sendMsg").textContent = "";
    if (!people.length) return;
    if (!people.includes(sendWho)) sendWho = people.includes(S.who) ? S.who : people[0];
    $("#sendWho").innerHTML = people.map((w) => `<option value="${esc(w)}"${w === sendWho ? " selected" : ""}>${esc(w)}</option>`).join("");
    $("#sendPreview").innerHTML = S.list.filter((x) => x.who === sendWho && byId[x.id]).map((x) => `<li>${esc(byId[x.id].name)}</li>`).join("");
    $("#shareLink").value = linkFor(sendWho);
  }
  $("#sendWho").addEventListener("change", (e) => { sendWho = e.target.value; renderSend(); });
  async function copyLink() {
    const url = $("#shareLink").value;
    try { await navigator.clipboard.writeText(url); $("#sendMsg").textContent = "Link copied. Paste it into a message."; }
    catch (e) { $("#shareLink").select(); $("#sendMsg").textContent = "Press and hold the link above, then choose Copy."; }
  }
  $("#copyBtn").addEventListener("click", copyLink);
  $("#shareBtn").addEventListener("click", async () => {
    const url = $("#shareLink").value;
    if (navigator.share) {
      try { await navigator.share({ title: "Gift ideas for " + sendWho, text: "Christmas gift ideas for " + sendWho + ":", url }); $("#sendMsg").textContent = "Sent."; return; }
      catch (e) { if (e && e.name === "AbortError") { $("#sendMsg").textContent = ""; return; } }
    }
    copyLink();
  });

  // ---------- opening a shared link ----------
  let shared = null;
  function clearHash() { history.replaceState(null, "", location.pathname + location.search); shared = null; }
  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.has("ideas")) return false;
    let who = cleanLabel(h.get("for"));
    if (labelProblem(who)) who = "";
    const ids = (h.get("ideas") || "").split(",").filter((id, i, a) => byId[id] && a.indexOf(id) === i).slice(0, 60);
    shared = { who, ids };
    $("#sharedTitle").textContent = who ? "Gift ideas for " + who : "Gift ideas";
    $("#sharedList").innerHTML = ids.map((id) => cardHtml(byId[id], false)).join("");
    $("#sharedEmpty").hidden = ids.length > 0;
    $("#saveShared").hidden = !ids.length;
    $("#sharedMsg").textContent = "";
    show("shared");
    return true;
  }
  $("#saveShared").addEventListener("click", () => {
    if (!shared) return;
    const w = shared.who || "Friend";
    if (!allWho().includes(w)) S.custom.push(w);
    shared.ids.forEach((id) => { if (!has(id, w)) S.list.push({ id, who: w }); });
    save(); updateCount(); renderChips();
    $("#sharedMsg").textContent = "Saved to My list, under " + w + ".";
  });
  $("#closeShared").addEventListener("click", () => { clearHash(); renderChips(); renderIdeas(); show("ideas"); });
  window.addEventListener("hashchange", () => { if (!readHash()) show("ideas"); });

  // ---------- start ----------
  renderChips(); renderIdeas(); updateCount(); readHash();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();

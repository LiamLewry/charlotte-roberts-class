// Round 2 (11 Nov 2026): Ben's upgraded prompt.
// Star ratings + comments on every piece, so the artist gets honest feedback.
// Saved on THIS device only (localStorage "hg-feedback"). No server, no sign-in, no AI.
(() => {
  "use strict";
  const KEY = "hg-feedback";
  const $ = (s) => document.querySelector(s);
  let fb = {};
  try { fb = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { fb = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(fb)); } catch (e) { /* blocked */ } };
  let curId = null, stars = 0;

  function starsRow() {
    $("#starsRow").innerHTML = [1, 2, 3, 4, 5].map((n) =>
      `<button type="button" class="star-btn" data-star="${n}" aria-pressed="${n <= stars}" aria-label="${n} star${n > 1 ? "s" : ""}">${n <= stars ? "★" : "☆"}</button>`).join("");
  }
  function render() {
    const list = (fb[curId] || []).slice().reverse();
    const rated = list.filter((c) => c.stars);
    const avg = rated.length ? rated.reduce((s, c) => s + c.stars, 0) / rated.length : 0;
    $("#fbAvg").textContent = rated.length ? `★ ${avg.toFixed(1)} out of 5 · ${rated.length} rating${rated.length > 1 ? "s" : ""}` : "No stars yet. Be the first!";
    const ul = $("#fbList"); ul.replaceChildren();
    list.forEach((c) => {
      const li = document.createElement("li"); li.className = "fb-item";
      const top = document.createElement("p"); top.className = "fb-top";
      const who = document.createElement("strong"); who.textContent = c.name || "Visitor";
      const st = document.createElement("span"); st.className = "fb-stars"; st.textContent = c.stars ? "★".repeat(c.stars) + "☆".repeat(5 - c.stars) : "";
      st.setAttribute("aria-label", c.stars ? c.stars + " out of 5 stars" : "");
      top.append(who, st);
      li.append(top);
      if (c.text) { const t = document.createElement("p"); t.className = "fb-text"; t.textContent = c.text; li.append(t); }
      const when = document.createElement("p"); when.className = "fb-when";
      when.textContent = new Date(c.t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      const rm = document.createElement("button"); rm.type = "button"; rm.className = "link-rm"; rm.textContent = "Remove"; rm.dataset.rm = String(c.t);
      rm.setAttribute("aria-label", "Remove comment from " + (c.name || "Visitor"));
      when.append(" · ", rm);
      li.append(when);
      ul.append(li);
    });
  }

  document.addEventListener("hg:show", (e) => {
    curId = e.detail.id; stars = 0; starsRow();
    $("#fbForm").reset(); $("#fbMsg").textContent = "";
    render();
  });
  document.addEventListener("click", (e) => {
    const s = e.target.closest("[data-star]");
    if (s) { stars = Number(s.dataset.star); starsRow(); const b = $(`[data-star="${stars}"]`); if (b) b.focus(); return; }
    const r = e.target.closest("[data-rm]");
    if (r && curId) { fb[curId] = (fb[curId] || []).filter((c) => String(c.t) !== r.dataset.rm); save(); render(); }
  });
  $("#fbForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("#fbText").value.replace(/\s+/g, " ").trim().slice(0, 300);
    const name = $("#fbName").value.replace(/\s+/g, " ").trim().slice(0, 20);
    if (!stars && !text) { $("#fbMsg").textContent = "Tap some stars or write a comment first."; return; }
    if (/@|https?:|www\.|\d{6,}/i.test(name + " " + text)) { $("#fbMsg").textContent = "Please don't share emails, links or phone numbers."; return; }
    if (!curId) return;
    (fb[curId] = fb[curId] || []).push({ name, text, stars, t: Date.now() });
    if (fb[curId].length > 100) fb[curId].splice(0, fb[curId].length - 100);
    save();
    stars = 0; starsRow(); $("#fbForm").reset(); $("#fbMsg").textContent = "";
    render();
    const t = $("#toast"); if (t) { t.textContent = "Thanks for the feedback!"; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2500); }
  });
  starsRow();
  window.HGFB = { state: () => fb };
})();

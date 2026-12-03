// Round 2 (11 Nov 2026): Jude's upgraded prompt.
// Home with Cars / Towers / Houses, a page per category, Start Building (step by step with pictures),
// Save Idea, Share with family and friends. Uses the builds, pictures and builder from after.js.
"use strict";
(() => {
  const CATS = {
    cars: { name: "Cars", em: "🏎️" },
    towers: { name: "Towers", em: "🗼" },
    houses: { name: "Houses", em: "🏠" },
  };
  const LEVEL_ORDER = { easy: 0, medium: 1, hard: 2 };
  let curCat = "cars";

  function renderCat(cat) {
    curCat = cat;
    const c = CATS[cat];
    $("#catTitle").textContent = c.em + " " + c.name;
    const list = $("#catList"); list.replaceChildren();
    IDEAS.filter((i) => i.cat === cat).sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]).forEach((idea) => {
      const li = document.createElement("li"), saved = st.saved.includes(idea.id), times = st.built[idea.id] || 0;
      li.className = "card cat-card";
      li.innerHTML = `<div class="pic small"></div>
        <h3></h3>
        <p class="tags"><span class="tag"></span><span class="tag"></span>${times ? `<span class="tag done-tag">★ Built</span>` : ""}</p>
        <button class="big-btn" type="button" data-start="${idea.id}">Start Building →</button>
        <div class="actions">
          <button class="btn blue" type="button" data-save-cat="${idea.id}" aria-pressed="${saved}">${saved ? "Saved ✓" : "Save Idea"}</button>
          <button class="btn plain" type="button" data-share="${idea.id}">📤 Share</button>
        </div>`;
      li.querySelector(".pic").appendChild(picture(idea, "all"));
      li.querySelector("h3").textContent = cap(idea.name);
      const tags = li.querySelectorAll(".tag");
      tags[0].textContent = LEVEL_NAMES[idea.level];
      tags[1].textContent = idea.steps.length + " steps";
      li.querySelector("[data-start]").setAttribute("aria-label", "Start building " + idea.name);
      li.querySelector("[data-save-cat]").setAttribute("aria-label", (saved ? "Saved: " : "Save idea: ") + idea.name);
      li.querySelector("[data-share]").setAttribute("aria-label", "Share " + idea.name);
      list.appendChild(li);
    });
  }

  async function share(idea, built) {
    const text = (built ? "I built " : "Build idea: ") + idea.name + "! 🧱 " + idea.steps.length + " easy steps.";
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) { await navigator.share({ title: "Build Ideas", text, url }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text + " " + url); toast("Copied! Paste it in a message to family."); }
    catch (e) { toast("Tell your family: " + text); }
  }

  function updateCounts() {
    const n = st.saved.concat(Object.keys(st.built).filter((id) => !st.saved.includes(id))).filter(byId).length;
    const c = $("#mineCount2"); c.hidden = !n; c.textContent = n;
  }

  document.addEventListener("click", (e) => {
    const cat = e.target.closest("[data-cat]");
    if (cat) { buzz(); renderCat(cat.dataset.cat); go("cat"); const h = $("#catTitle"); h.focus({ preventScroll: true }); return; }
    const s = e.target.closest("[data-start]");
    if (s) { buzz(); showIdea(byId(s.dataset.start), false); step = 0; go("build"); return; }
    const sv = e.target.closest("[data-save-cat]");
    if (sv) {
      const id = sv.dataset.saveCat, idea = byId(id);
      if (st.saved.includes(id)) { st.saved = st.saved.filter((x) => x !== id); toast("Taken out of My builds."); }
      else { st.saved.push(id); buzz(); toast("★ Saved to My builds!"); }
      store(); renderMine(); updateSave(); updateCounts(); renderCat(curCat);
      const again = document.querySelector(`[data-save-cat="${id}"]`); if (again) again.focus();
      return idea;
    }
    const sh = e.target.closest("[data-share]");
    if (sh) { share(byId(sh.dataset.share), false); return; }
    if (e.target.closest("[data-share-cur]") && cur) { share(cur, true); return; }
    if (e.target.closest("[data-go]")) setTimeout(updateCounts, 0);
  });

  // Start on Home
  updateCounts();
  go("home");
  window.LEGO2 = { CATS, renderCat };
})();

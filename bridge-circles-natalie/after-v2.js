// Round 2 (11 Nov 2026): Natalie's upgraded prompt.
// Talk to Someone (pretend helpers + real services), Feelings, Settings (themes + Comic Sans), Safety, Report a Problem.
// No AI. Helper replies are fixed, written-in-advance lines. Everything saved on this phone only.
(() => {
  "use strict";
  const KEY = "bridge-circles-r2";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fresh = () => ({ theme: "blue", font: "normal", chats: {}, feelings: [], reports: [] });
  let R;
  try { R = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { R = fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) { /* blocked: works for this visit */ } };
  const toast = (msg) => { const t = $("#toast"); if (!t) return; t.textContent = msg; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2600); };

  // ---------- Theme + font ----------
  const THEME_COLOUR = { blue: "#1b3a6b", pink: "#b0215f", galaxy: "#120c2e" };
  function applyLook() {
    const root = document.documentElement;
    root.dataset.theme = R.theme; root.dataset.font = R.font;
    const m = $('meta[name="theme-color"]'); if (m) m.content = THEME_COLOUR[R.theme] || THEME_COLOUR.blue;
    if (R.font === "comic" && !$("#comicFont")) {
      // Phones don't have Comic Sans, so load the free look-alike (Comic Neue). Computers use real Comic Sans.
      const l = document.createElement("link");
      l.id = "comicFont"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Comic+Neue:wght@400;700&display=swap";
      document.head.appendChild(l);
    }
    $$("[data-theme-pick]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themePick === R.theme)));
    $$("[data-font-pick]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fontPick === R.font)));
  }

  // ---------- Pretend helpers ----------
  const HELPERS = [
    { id: "sam", face: "🦊", name: "Sam", role: "Kind listener" },
    { id: "priya", face: "🌻", name: "Priya", role: "Kind listener" },
    { id: "jo", face: "🎭", name: "Jo", role: "Acting confidence buddy" },
  ];
  const QUICK = ["I feel lonely", "I had a bad day", "I'm nervous about acting", "Give me a tip", "Thanks, bye"];
  const RISK = /(kill|suicid|end it|die|hurt (my ?self|me)|self.?harm|cut myself|not safe|unsafe|abuse|hit me|in danger)/i;
  const REPLIES = [
    [/lonely|alone|no friends|no one/i, ["Thank you for telling me.", "Lots of people feel lonely. You are not strange.", "Want an idea? Look at Places for a group near you."]],
    [/bad day|sad|upset|cry/i, ["I'm sorry today was hard.", "It's okay to feel like this.", "Try one small kind thing for you. A drink, a walk, a song."]],
    [/nervous|scared|\bact|drama|stage|audition/i, ["Nerves are normal. Even pro actors get them.", "Breathe in for 4. Out for 4.", "Try the Acting tab. Practise one line out loud."]],
    [/tip|idea|help/i, ["Here's one:", "Send one friendly message to someone today.", "Small steps count."]],
    [/thank|bye/i, ["You're welcome. 💛", "Come back any time.", "Take care of you."]],
    [/happy|good|great/i, ["That's lovely to hear! 😊", "What made today good?"]],
  ];
  const DEFAULT_REPLY = ["Thank you for sharing.", "I'm listening.", "Tell me a bit more, or tap a quick message."];
  let chatWith = null;

  function renderHelpers() {
    $("#helperList").innerHTML = HELPERS.map((h) =>
      `<li><button class="helper" type="button" data-helper="${h.id}"><span class="face" aria-hidden="true">${h.face}</span><span><strong>${esc(h.name)}</strong><span class="small muted">${esc(h.role)}</span></span></button></li>`).join("");
  }
  function openChat(id) {
    const h = HELPERS.find((x) => x.id === id); if (!h) return;
    chatWith = h;
    if (!R.chats[id] || !R.chats[id].length) { R.chats[id] = [{ from: "them", text: `Hi, I'm ${h.name}. How are you feeling today?` }]; save(); }
    $("#talkHome").hidden = true; $("#chatBox").hidden = false;
    $("#chatWith").textContent = `${h.face} ${h.name}`;
    $("#chatQuick").innerHTML = QUICK.map((q) => `<button type="button" data-quick="${esc(q)}">${esc(q)}</button>`).join("");
    renderChat(); $("#chatInput").focus();
  }
  function closeChat() { chatWith = null; $("#chatBox").hidden = true; $("#talkHome").hidden = false; const b = $(".helper"); if (b) b.focus(); }
  function renderChat() {
    const log = $("#chatLog");
    log.innerHTML = (R.chats[chatWith.id] || []).map((m) => `<p class="msg ${m.from}">${m.alert ? m.text : esc(m.text)}</p>`).join("");
    log.scrollTop = log.scrollHeight;
  }
  function send(text) {
    text = String(text || "").trim(); if (!text || !chatWith) return;
    const list = R.chats[chatWith.id] = R.chats[chatWith.id] || [];
    list.push({ from: "me", text });
    if (RISK.test(text)) {
      list.push({ from: "them", text: "I'm really glad you told me. You matter." });
      list.push({ from: "alert", alert: true, text: 'Please talk to a real person now.<br>📞 Samaritans: <a class="link" href="tel:116123">116 123</a><br>📞 Childline: <a class="link" href="tel:08001111">0800 1111</a><br>🚨 In danger: <a class="link" href="tel:999">999</a>' });
    } else {
      const hit = REPLIES.find(([re]) => re.test(text));
      (hit ? hit[1] : DEFAULT_REPLY).forEach((t) => list.push({ from: "them", text: t }));
    }
    if (list.length > 80) list.splice(0, list.length - 80);
    save(); renderChat();
  }

  // ---------- Feelings ----------
  const FEELINGS = [
    { id: "happy", em: "😊", label: "Happy", tips: ["Enjoy it!", "Share it with someone.", "Write down what made you smile."] },
    { id: "okay", em: "🙂", label: "Okay", tips: ["Okay is fine.", "Try one small step from Home.", "Drink some water."] },
    { id: "lonely", em: "🥺", label: "Lonely", tips: ["You are not the only one.", "Send one friendly message.", "Look at Places for a group."], talk: true },
    { id: "sad", em: "😢", label: "Sad", tips: ["It's okay to cry.", "Be kind to yourself today.", "Tell someone you trust."], talk: true },
    { id: "worried", em: "😟", label: "Worried", tips: ["Breathe in for 4. Out for 4.", "Write the worry down.", "Talk to someone about it."], talk: true },
    { id: "angry", em: "😠", label: "Angry", tips: ["Take a short walk.", "Squeeze a pillow.", "Wait before you reply to anyone."] },
    { id: "tired", em: "😴", label: "Tired", tips: ["Rest is okay.", "Go to bed a bit earlier.", "Get some fresh air."] },
    { id: "nervous", em: "😬", label: "Nervous", tips: ["Nerves mean you care.", "Practise a line in Acting.", "Smile. It helps a little."] },
  ];
  const dayKey = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  function renderFeelings(pickedId) {
    $("#feelGrid").innerHTML = FEELINGS.map((f) =>
      `<button class="big-tile" type="button" data-feel="${f.id}" aria-pressed="${f.id === pickedId}"><span class="em" aria-hidden="true">${f.em}</span>${esc(f.label)}</button>`).join("");
    const f = FEELINGS.find((x) => x.id === pickedId);
    $("#feelCard").hidden = !f;
    if (f) {
      $("#feelHead").textContent = `${f.em} ${f.label}. Some ideas:`;
      $("#feelTips").innerHTML = f.tips.map((t) => `<li><span aria-hidden="true">💡</span>${esc(t)}</li>`).join("");
      $("#feelTalk").hidden = !f.talk;
    }
    const week = Date.now() - 7 * 864e5;
    const recent = R.feelings.filter((x) => x.t >= week).slice(-10).reverse();
    $("#feelEmpty").hidden = recent.length > 0;
    $("#feelLog").innerHTML = recent.map((x) => {
      const f2 = FEELINGS.find((y) => y.id === x.f) || { em: "", label: x.f };
      const when = new Date(x.t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
      return `<li><span>${f2.em} ${esc(f2.label)}</span><span class="muted">${when}</span></li>`;
    }).join("");
  }
  function logFeeling(id) {
    const now = Date.now(), k = dayKey(new Date(now));
    // one entry per feeling per day
    R.feelings = R.feelings.filter((x) => !(x.f === id && dayKey(new Date(x.t)) === k));
    R.feelings.push({ f: id, t: now });
    if (R.feelings.length > 200) R.feelings.splice(0, R.feelings.length - 200);
    save(); renderFeelings(id); toast("Saved ✓");
    const b = $(`[data-feel="${id}"]`); if (b) b.focus();
  }

  // ---------- Events ----------
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a"); if (!t) return;
    if (t.id === "callSupport") return $("#helpSheet").showModal();
    if (t.matches("[data-report]")) {
      $("#reportForm").hidden = false; $("#reportDone").hidden = true; $("#reportForm").reset();
      return $("#reportSheet").showModal();
    }
    if (t.matches("[data-helper]")) return openChat(t.dataset.helper);
    if (t.id === "chatBack") return closeChat();
    if (t.matches("[data-quick]")) { send(t.dataset.quick); return; }
    if (t.matches("[data-feel]")) return logFeeling(t.dataset.feel);
    if (t.matches("[data-theme-pick]")) { R.theme = t.dataset.themePick; save(); applyLook(); toast("Theme changed ✓"); return; }
    if (t.matches("[data-font-pick]")) { R.font = t.dataset.fontPick; save(); applyLook(); toast("Font changed ✓"); return; }
    if (t.matches(".tab, [data-go]") && chatWith) closeChat();
    if (t.id === "resetBtn") {
      // after.js asks "Start again?" first. If it cleared, clear this part too.
      setTimeout(() => { if (window.BCA && !window.BCA.state().prefs) { R = fresh(); save(); applyLook(); renderFeelings(); } }, 0);
    }
  });
  $("#chatForm").addEventListener("submit", (e) => { e.preventDefault(); const i = $("#chatInput"); send(i.value); i.value = ""; i.focus(); });
  $("#reportForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const type = ($("#reportForm input[name=rtype]:checked") || {}).value || "other";
    R.reports.push({ type, text: $("#reportText").value.trim().slice(0, 400), t: Date.now() }); save();
    $("#reportForm").hidden = true; $("#reportDone").hidden = false;
    $("#reportUnsafe").hidden = !(type === "unsafe" || type === "upset");
    $("#reportDone button").focus();
  });
  $("#reportSheet").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

  // ---------- Start ----------
  applyLook(); renderHelpers(); renderFeelings();
  window.BCR2 = { state: () => R, HELPERS, FEELINGS };
})();

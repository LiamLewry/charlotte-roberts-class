/* Walk and Talk — single-device demo. Everything lives in localStorage ("walk-and-talk-v1").
   Nothing is sent anywhere. A shared version would need a moderated server. */
(function () {
  "use strict";

  var KEY = "walk-and-talk-v1";
  var STEPS_PER_KM = 1300; // rough walking estimate
  var PLACE_TYPES = [
    { id: "cafe", label: "Park café", icon: "☕" },
    { id: "library", label: "Library entrance", icon: "📚" },
    { id: "bandstand", label: "Bandstand", icon: "🎵" },
    { id: "gate", label: "Park main gate", icon: "🚪" },
    { id: "leisure", label: "Leisure centre front", icon: "🏊" },
    { id: "square", label: "Town square", icon: "⛲" }
  ];
  var PRESETS = ["See you there 👋", "On my way", "Running 5 mins late", "I'm at the meeting point", "Sorry, I can't come today", "Thanks for the walk!"];
  var PACE = { slow: "🐢 Slow", medium: "🚶 Medium", brisk: "⚡ Brisk" };
  var VIBE = { chatty: "💬 Chatty", quiet: "🤫 Quiet" };
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // Invented example walks. "dow" = day of week, the date is always the next one coming up.
  function seedWalks() {
    return [
      { id: "s1", seed: true, title: "Park loop", dow: 6, time: "10:00", type: "cafe", place: "Riverside Park café", pace: "slow", vibe: "chatty", km: 2, mins: 40, spaces: 8, others: 3, host: "Sunny Steps" },
      { id: "s2", seed: true, title: "Library to the canal", dow: 3, time: "11:00", type: "library", place: "Central Library", pace: "medium", vibe: "quiet", km: 4, mins: 60, spaces: 6, others: 2, host: "Book Worm" },
      { id: "s3", seed: true, title: "Bandstand stroll", dow: 0, time: "14:00", type: "bandstand", place: "Victoria Park bandstand", pace: "slow", vibe: "chatty", km: 1.5, mins: 30, spaces: 6, others: 6, host: "Duck Feeder" },
      { id: "s4", seed: true, title: "Brisk morning lap", dow: 2, time: "09:30", type: "gate", place: "Hill Park main gate", pace: "brisk", vibe: "quiet", km: 5, mins: 55, spaces: 10, others: 4, host: "Early Bird" },
      { id: "s5", seed: true, title: "Green walk", dow: 4, time: "13:00", type: "leisure", place: "Northside Leisure Centre", pace: "medium", vibe: "chatty", km: 3, mins: 45, spaces: 5, others: 1, host: "Park Pal" },
      { id: "s6", seed: true, title: "Old town history walk", dow: 5, time: "10:30", type: "square", place: "Market Square fountain", pace: "slow", vibe: "chatty", km: 2.5, mins: 50, spaces: 12, others: 5, host: "Map Reader" }
    ];
  }
  function fresh() {
    return {
      nick: "", walks: seedWalks(), joined: [], hidden: [], reports: [], log: [],
      msgs: { s1: [{ who: "Sunny Steps", text: "See you there 👋" }], s3: [{ who: "Duck Feeder", text: "Thanks for the walk!" }] }
    };
  }

  // ---------- storage ----------
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.walks)) S = fresh();
  ["joined", "hidden", "reports", "log"].forEach(function (k) { if (!Array.isArray(S[k])) S[k] = []; });
  if (!S.msgs) S.msgs = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Could not save. Is storage full?"); } }

  // ---------- helpers ----------
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function dkey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function parseKey(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function walkDate(w) {
    if (!w.seed) return w.date;
    var t = today(); return dkey(addDays(t, (w.dow - t.getDay() + 7) % 7));
  }
  function niceDate(k) {
    var d = parseKey(k), t = today(), diff = Math.round((d - t) / 86400000);
    var base = DAYS_LONG[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()];
    if (diff === 0) return "Today, " + base;
    if (diff === 1) return "Tomorrow, " + base;
    return base;
  }
  function niceTime(t) {
    var h = +t.slice(0, 2), m = t.slice(3, 5), ap = h >= 12 ? "pm" : "am", h12 = h % 12 || 12;
    return h12 + (m === "00" ? "" : ":" + m) + ap;
  }
  function placeType(id) { return PLACE_TYPES.filter(function (p) { return p.id === id; })[0] || PLACE_TYPES[0]; }
  function fmtKm(n) { return (Math.round(n * 10) / 10).toString(); }
  function going(w) { return w.others + (S.joined.indexOf(w.id) >= 0 ? 1 : 0); }
  function isJoined(w) { return S.joined.indexOf(w.id) >= 0; }

  var toastT;
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 2800);
  }

  // ---------- safety check: block contact details ----------
  // Returns a friendly message if the text looks like contact details, or "" if OK.
  function contactProblem(s) {
    s = String(s || "");
    if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(s)) return "That looks like an email address. Please take it out.";
    if (/(?:\+?\d[\s\-().]*){7,}/.test(s)) return "That looks like a phone number. Please take it out.";
    if (/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i.test(s)) return "That looks like a postcode. Please use a public place name instead.";
    if (/(https?:\/\/|www\.|\.(com|co\.uk|net|org|io|uk)\b)/i.test(s)) return "No web links, please.";
    if (/(^|\s)@\w{2,}/.test(s)) return "That looks like a social media name. Please take it out.";
    if (/\b(whats\s?app|snap\s?chat|insta(gram)?|tiktok|facebook|discord|text me|call me|ring me|dm me|message me|phone me)\b/i.test(s)) return "Please don't share ways to contact you.";
    if (/\b\d+[a-z]?\s+([a-z']+\s+){1,3}(street|st|road|rd|avenue|ave|lane|ln|close|drive|dr|crescent|way|grove|terrace|court|place|gardens|mews)\b/i.test(s)) return "That looks like a home address. Public places only.";
    if (/\b(my|our|his|her|their|nan'?s|mum'?s|dad'?s)\s+(house|home|flat|address|bedroom)\b/i.test(s)) return "Never meet at a home. Public places only.";
    return "";
  }

  // ---------- screens ----------
  var SCREENS = ["find", "host", "log", "safety"];
  function show(name, focus) {
    if (SCREENS.indexOf(name) < 0) name = "find";
    SCREENS.forEach(function (s) { $("screen-" + s).hidden = s !== name; });
    document.querySelectorAll(".tab").forEach(function (t) {
      if (t.dataset.tab === name) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
    });
    if (name === "find") renderFind();
    if (name === "host") prepHost();
    if (name === "log") renderLog();
    if (name === "safety") renderSafety();
    if (focus) { var h = $("h-" + name); h.setAttribute("tabindex", "-1"); h.focus(); }
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", function () { show(location.hash.slice(1), true); });

  // ---------- FIND ----------
  var F = { pace: "any", vibe: "any", showHidden: false };
  document.querySelectorAll("[data-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      F[b.dataset.filter] = b.dataset.value;
      document.querySelectorAll('[data-filter="' + b.dataset.filter + '"]').forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      renderFind();
    });
  });
  $("onlySpace").addEventListener("change", renderFind);
  $("onlyMine").addEventListener("change", renderFind);
  $("clearFilters").addEventListener("click", function () {
    F.pace = "any"; F.vibe = "any"; $("onlySpace").checked = false; $("onlyMine").checked = false;
    document.querySelectorAll("[data-filter]").forEach(function (o) { o.setAttribute("aria-pressed", String(o.dataset.value === "any")); });
    renderFind();
  });
  $("showHidden").addEventListener("click", function () { F.showHidden = !F.showHidden; renderFind(); });

  function upcoming() {
    var t = dkey(today());
    return S.walks.filter(function (w) { return walkDate(w) >= t; })
      .sort(function (a, b) { var x = walkDate(a) + a.time, y = walkDate(b) + b.time; return x < y ? -1 : x > y ? 1 : 0; });
  }

  function renderFind() {
    var all = upcoming();
    var hiddenCount = all.filter(function (w) { return S.hidden.indexOf(w.id) >= 0; }).length;
    var list = all.filter(function (w) {
      if (!F.showHidden && S.hidden.indexOf(w.id) >= 0) return false;
      if (F.pace !== "any" && w.pace !== F.pace) return false;
      if (F.vibe !== "any" && w.vibe !== F.vibe) return false;
      if ($("onlySpace").checked && going(w) >= w.spaces && !isJoined(w)) return false;
      if ($("onlyMine").checked && !isJoined(w)) return false;
      return true;
    });
    var ul = $("walkList"); ul.textContent = "";
    list.forEach(function (w) { ul.appendChild(walkCard(w)); });
    $("findEmpty").hidden = list.length > 0;
    $("findCount").textContent = list.length ? list.length + (list.length === 1 ? " walk" : " walks") + " coming up" : "";
    $("hiddenBar").hidden = hiddenCount === 0;
    $("hiddenText").textContent = hiddenCount + (hiddenCount === 1 ? " walk is hidden." : " walks are hidden.");
    $("showHidden").textContent = F.showHidden ? "Stop showing hidden walks" : "Show hidden walks";
  }

  function walkCard(w) {
    var pt = placeType(w.type), n = going(w), full = n >= w.spaces, joined = isJoined(w), hidden = S.hidden.indexOf(w.id) >= 0;
    var mine = !!w.mine;
    var badge = mine ? el("span", { class: "badge", text: "My walk" }) :
      joined ? el("span", { class: "badge", text: "✓ Going" }) :
      full ? el("span", { class: "badge full", text: "Full" }) : null;

    var actions = el("div", { class: "walk-actions" });
    if (mine) {
      actions.appendChild(el("button", { type: "button", class: "btn ghost main", text: "Cancel my walk", onclick: function () {
        ask("Cancel \"" + w.title + "\"? It will be taken off the list.", "Yes, cancel it", function () {
          S.walks = S.walks.filter(function (x) { return x.id !== w.id; });
          S.joined = S.joined.filter(function (x) { return x !== w.id; }); save(); renderFind(); toast("Walk cancelled.");
        });
      } }));
    } else if (joined) {
      actions.appendChild(el("button", { type: "button", class: "btn secondary main", text: "Leave this walk", "aria-label": "Leave " + w.title, onclick: function () { leave(w); } }));
    } else if (full) {
      actions.appendChild(el("button", { type: "button", class: "btn main", disabled: "", text: "Full — no spaces left", "aria-label": w.title + " is full" }));
    } else {
      actions.appendChild(el("button", { type: "button", class: "btn primary main", text: "Join this walk", "aria-label": "Join " + w.title, onclick: function () { join(w); } }));
    }
    if (joined) {
      actions.appendChild(el("button", { type: "button", class: "btn ghost small log-btn", text: "👟 Add to my log", onclick: function () {
        addLog(dkey(today()), w.km, w.mins); toast("Added " + fmtKm(w.km) + " km to your log.");
      } }));
    }
    if (!mine) {
      actions.appendChild(el("button", { type: "button", class: "btn ghost small", text: hidden ? "🙈 Unhide" : "🙈 Hide", "aria-label": (hidden ? "Unhide " : "Hide ") + w.title, onclick: function () { toggleHide(w); } }));
      actions.appendChild(el("button", { type: "button", class: "btn ghost small report-btn", text: "🚩 Report", "aria-label": "Report " + w.title, onclick: function () { openReport(w); } }));
    }

    var msgs = null;
    if (joined) {
      var ml = el("ul", { class: "msg-list" });
      var arr = (S.msgs[w.id] || []).slice(-4);
      if (!arr.length) ml.appendChild(el("li", { class: "hint", text: "No messages yet." }));
      arr.forEach(function (m) { ml.appendChild(el("li", {}, [el("strong", { text: m.who + ": " }), m.text])); });
      var pr = el("div", { class: "presets", role: "group", "aria-label": "Send a quick message" });
      PRESETS.forEach(function (p) {
        pr.appendChild(el("button", { type: "button", class: "chip", text: p, onclick: function () {
          (S.msgs[w.id] = S.msgs[w.id] || []).push({ who: "You", text: p }); save(); renderFind(); toast("Sent: " + p);
        } }));
      });
      msgs = el("div", { class: "msgs" }, [
        el("h4", { text: "Quick messages" }),
        el("p", { class: "hint", text: "No typing. Tap a button to send. This keeps everyone safe." }),
        ml, pr
      ]);
    }

    var pct = Math.min(100, Math.round(n / w.spaces * 100));
    return el("li", { class: "walk" + (joined ? " going" : ""), "data-id": w.id }, [
      el("div", { class: "walk-head" }, [el("h3", { text: w.title }), badge]),
      el("p", { class: "walk-when" }, [el("strong", { text: niceDate(walkDate(w)) + " · " + niceTime(w.time) })]),
      el("p", { class: "walk-where", text: pt.icon + " Meet at: " + w.place + " (" + pt.label + ")" }),
      el("ul", { class: "tags", "aria-label": "Walk details" }, [
        el("li", { text: PACE[w.pace] }), el("li", { text: VIBE[w.vibe] }),
        el("li", { text: "📏 " + fmtKm(w.km) + " km" }), el("li", { text: "⏱ about " + w.mins + " min" })
      ]),
      el("p", { class: "host", text: "Host: " + (mine ? "You (" + w.host + ")" : w.host) }),
      el("p", { class: "spots", text: n + " of " + w.spaces + " going" + (full ? " · full" : " · " + (w.spaces - n) + " space" + (w.spaces - n === 1 ? "" : "s") + " left") }),
      el("div", { class: "bar", "aria-hidden": "true" }, [el("span", { style: "width:" + pct + "%" })]),
      actions, msgs
    ]);
  }

  function join(w) {
    if (isJoined(w)) return;
    if (going(w) >= w.spaces) { toast("Sorry, this walk is full."); renderFind(); return false; }
    S.joined.push(w.id); save(); renderFind();
    toast("You joined " + w.title + ". Tell someone where you're going!");
    var b = document.querySelector('.walk[data-id="' + w.id + '"] .main'); if (b) b.focus();
    return true;
  }
  function leave(w) {
    S.joined = S.joined.filter(function (x) { return x !== w.id; }); save(); renderFind();
    toast("You left " + w.title + ".");
    var b = document.querySelector('.walk[data-id="' + w.id + '"] .main'); if (b) b.focus();
  }
  function toggleHide(w) {
    var i = S.hidden.indexOf(w.id);
    if (i >= 0) { S.hidden.splice(i, 1); toast("Walk shown again."); }
    else { S.hidden.push(w.id); toast("Walk hidden. You can show it again at the bottom."); }
    save(); renderFind();
  }

  // ---------- report ----------
  var reportWalk = null;
  function openReport(w) {
    reportWalk = w;
    $("rWalk").textContent = "Walk: " + w.title + " · " + niceDate(walkDate(w));
    $("reportForm").reset(); $("rHide").checked = true; $("rErr").textContent = "";
    $("reportDlg").showModal();
  }
  $("rCancel").addEventListener("click", function () { $("reportDlg").close(); });
  $("reportForm").addEventListener("submit", function (e) {
    var r = $("reportForm").querySelector("input[name=reason]:checked");
    if (!r) { e.preventDefault(); $("rErr").textContent = "Please pick what is wrong."; return; }
    S.reports.push({ walkId: reportWalk.id, title: reportWalk.title, reason: r.value, at: new Date().toISOString() });
    if ($("rHide").checked && S.hidden.indexOf(reportWalk.id) < 0) S.hidden.push(reportWalk.id);
    save(); renderFind();
    toast("Thank you. Report saved. In a shared version a teacher would check it.");
  });

  // ---------- confirm ----------
  var askYes = null;
  function ask(text, yesLabel, fn) {
    $("cText").textContent = text; $("cYes").textContent = yesLabel; askYes = fn;
    $("confirmDlg").returnValue = ""; $("confirmDlg").showModal();
  }
  $("confirmDlg").addEventListener("close", function () {
    if ($("confirmDlg").returnValue === "yes" && askYes) askYes();
    askYes = null;
  });

  // ---------- HOST ----------
  var typeSel = $("fType");
  PLACE_TYPES.forEach(function (p) { typeSel.appendChild(el("option", { value: p.id, text: p.icon + " " + p.label })); });
  function prepHost() {
    if (!$("fNick").value) $("fNick").value = S.nick || "";
    $("fDate").min = dkey(today());
    if (!$("fDate").value) $("fDate").value = dkey(addDays(today(), 1));
    if (!$("fTime").value) $("fTime").value = "10:00";
  }
  function setErr(id, msg) {
    var inp = $(id), er = $(id + "Err");
    er.textContent = msg || "";
    if (msg) inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid");
    return msg ? id : null;
  }
  function textField(id, label, min) {
    var v = $(id).value.trim();
    if (v.length < min) return setErr(id, "Please add a " + label + ".");
    return setErr(id, contactProblem(v));
  }
  // live warning while typing
  ["fNick", "fTitle", "fPlace"].forEach(function (id) {
    $(id).addEventListener("input", function () { var p = contactProblem($(id).value); if (p || $(id).getAttribute("aria-invalid")) setErr(id, p); });
  });

  $("hostForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var bad = [];
    bad.push(textField("fNick", "nickname", 2));
    bad.push(textField("fTitle", "walk name", 3));
    bad.push(setErr("fType", typeSel.value ? "" : "Please pick a public meeting point."));
    bad.push(textField("fPlace", "place name", 3));
    var d = $("fDate").value;
    bad.push(setErr("fDate", !d ? "Please pick a day." : d < dkey(today()) ? "That day has gone. Pick today or later." : d > dkey(addDays(today(), 90)) ? "Pick a day in the next 3 months." : ""));
    var t = $("fTime").value;
    bad.push(setErr("fTime", !t ? "Please pick a time." : (t < "07:00" || t > "19:00") ? "Daytime walks only: 7am to 7pm." : ""));
    var km = parseFloat($("fKm").value), mins = parseInt($("fMins").value, 10), sp = parseInt($("fSpaces").value, 10);
    bad.push(setErr("fKm", !(km >= 0.5 && km <= 20) ? "Between 0.5 and 20 km." : ""));
    bad.push(setErr("fMins", !(mins >= 10 && mins <= 240) ? "Between 10 and 240 minutes." : ""));
    bad.push(setErr("fSpaces", !(sp >= 2 && sp <= 12) ? "Between 2 and 12 people." : ""));
    bad = bad.filter(Boolean);
    if (bad.length) {
      $("hostErr").textContent = "Please fix the " + (bad.length === 1 ? "box" : bad.length + " boxes") + " in red.";
      $(bad[0]).focus(); return;
    }
    $("hostErr").textContent = "";
    var f = e.target;
    S.nick = $("fNick").value.trim();
    var w = {
      id: "m" + Date.now(), mine: true, title: $("fTitle").value.trim(), date: d, time: t, type: typeSel.value,
      place: $("fPlace").value.trim(), pace: f.pace.value, vibe: f.vibe.value, km: km, mins: mins, spaces: sp, others: 0, host: S.nick
    };
    S.walks.push(w); S.joined.push(w.id); save();
    $("fTitle").value = ""; $("fPlace").value = ""; typeSel.value = "";
    toast("Your walk is on the list. 🎉");
    location.hash = "#find";
  });

  // ---------- LOG ----------
  function addLog(date, km, mins) {
    S.log.push({ id: "l" + Date.now() + Math.random().toString(36).slice(2, 6), date: date, km: km, mins: mins });
    save();
  }
  function kmOn(k) { return S.log.filter(function (l) { return l.date === k; }).reduce(function (a, l) { return a + l.km; }, 0); }
  function weekStart() { var t = today(); return addDays(t, -((t.getDay() + 6) % 7)); } // Monday
  function streak() {
    var have = {}; S.log.forEach(function (l) { have[l.date] = 1; });
    var d = today(); if (!have[dkey(d)]) d = addDays(d, -1);
    var n = 0; while (have[dkey(d)]) { n++; d = addDays(d, -1); }
    return n;
  }
  function renderLog() {
    var ws = dkey(weekStart()), wk = S.log.filter(function (l) { return l.date >= ws && l.date <= dkey(today()); });
    var wkKm = wk.reduce(function (a, l) { return a + l.km; }, 0);
    $("tWeek").textContent = fmtKm(wkKm);
    $("tStreak").textContent = streak();
    $("tSteps").textContent = Math.round(wkKm * STEPS_PER_KM).toLocaleString("en-GB");
    renderChart();

    if (!$("lDate").value) $("lDate").value = dkey(today());
    $("lDate").max = dkey(today());
    var items = S.log.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    $("logEmpty").hidden = items.length > 0;
    var ul = $("logList"); ul.textContent = "";
    items.forEach(function (l) {
      ul.appendChild(el("li", { class: "log-item" }, [
        el("div", {}, [
          el("p", { class: "d", text: niceDate(l.date) }),
          el("p", { class: "s", text: fmtKm(l.km) + " km · " + l.mins + " min · about " + Math.round(l.km * STEPS_PER_KM).toLocaleString("en-GB") + " steps" })
        ]),
        el("button", { type: "button", class: "btn ghost small", text: "Delete", "aria-label": "Delete walk on " + niceDate(l.date), onclick: function () {
          ask("Delete this walk from your log?", "Yes, delete", function () {
            S.log = S.log.filter(function (x) { return x.id !== l.id; }); save(); renderLog(); toast("Deleted.");
          });
        } })
      ]));
    });
  }
  function renderChart() {
    var NS = "http://www.w3.org/2000/svg", W = 350, H = 190, top = 26, base = 150, bw = 34;
    var days = []; for (var i = 6; i >= 0; i--) { var d = addDays(today(), -i); days.push({ d: d, km: kmOn(dkey(d)) }); }
    var max = Math.max(1, Math.max.apply(null, days.map(function (x) { return x.km; })));
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("role", "img");
    var label = "Kilometres walked, last 7 days: " + days.map(function (x) { return DAYS[x.d.getDay()] + " " + fmtKm(x.km); }).join(", ");
    svg.setAttribute("aria-label", label);
    function add(tag, a, txt) { var n = document.createElementNS(NS, tag); Object.keys(a).forEach(function (k) { n.setAttribute(k, a[k]); }); if (txt != null) n.textContent = txt; svg.appendChild(n); return n; }
    add("line", { x1: 8, x2: W - 8, y1: base, y2: base, stroke: "#c4d3c6", "stroke-width": 2 });
    var css = getComputedStyle(document.documentElement);
    var col = css.getPropertyValue("--primary").trim() || "#1d6b41", txt = css.getPropertyValue("--text").trim() || "#13241a";
    var muted = css.getPropertyValue("--text-2").trim() || "#3f5246";
    days.forEach(function (x, i) {
      var cx = 25 + i * 50, h = x.km ? Math.max(4, (x.km / max) * (base - top)) : 0, isToday = i === 6;
      if (h) add("rect", { x: cx - bw / 2, y: base - h, width: bw, height: h, rx: 6, fill: col });
      else add("rect", { x: cx - bw / 2, y: base - 3, width: bw, height: 3, rx: 1.5, fill: "#c4d3c6" });
      if (x.km) add("text", { x: cx, y: base - h - 7, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: txt }, fmtKm(x.km));
      add("text", { x: cx, y: base + 22, "text-anchor": "middle", "font-size": 14, "font-weight": isToday ? 800 : 500, fill: isToday ? txt : muted }, isToday ? "Today" : DAYS[x.d.getDay()]);
    });
    add("text", { x: 8, y: 14, "font-size": 12, fill: muted }, "km");
    $("chart").textContent = ""; $("chart").appendChild(svg);
  }
  function stepGuess() {
    var km = parseFloat($("lKm").value);
    $("stepGuess").textContent = km > 0 && km <= 50 ? "That is about " + Math.round(km * STEPS_PER_KM).toLocaleString("en-GB") + " steps." : "";
  }
  $("lKm").addEventListener("input", stepGuess);
  $("logForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var d = $("lDate").value, km = parseFloat($("lKm").value), mins = parseInt($("lMins").value, 10), bad = [];
    bad.push(setErr("lDate", !d ? "Pick a day." : d > dkey(today()) ? "That day hasn't happened yet." : ""));
    bad.push(setErr("lKm", !(km >= 0.1 && km <= 50) ? "Type 0.1 to 50 km." : ""));
    bad.push(setErr("lMins", !(mins >= 1 && mins <= 600) ? "Type 1 to 600 minutes." : ""));
    bad = bad.filter(Boolean);
    if (bad.length) { $(bad[0]).focus(); return; }
    addLog(d, Math.round(km * 10) / 10, mins);
    $("lKm").value = ""; $("lMins").value = ""; $("lDate").value = dkey(today()); stepGuess();
    renderLog(); toast("Walk saved. Nice one! 👟");
  });

  // ---------- SAFETY ----------
  function renderSafety() {
    var ul = $("reportList"); ul.textContent = "";
    $("reportsEmpty").hidden = S.reports.length > 0;
    S.reports.slice().reverse().forEach(function (r) {
      ul.appendChild(el("li", { text: r.title + " — " + r.reason + " (saved on this phone, waiting for a teacher in a shared version)" }));
    });
  }
  $("resetBtn").addEventListener("click", function () {
    ask("This clears your log, your walks, reports and hidden walks on this phone.", "Yes, start again", function () {
      S = fresh(); save(); $("fNick").value = ""; toast("Demo reset."); location.hash = "#find"; show("find");
    });
  });

  // ---------- start ----------
  show(location.hash.slice(1) || "find", false);
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function () {});

  // Exposed for tests only.
  window.__walk = { contactProblem: contactProblem, state: function () { return S; } };
})();

// Find Your People (the AFTER version of Bridge Circles). Plain JS. No AI, no accounts, no keys.
// Everything the user types or ticks is saved on this phone only (localStorage).
// Places come live from OpenStreetMap (Overpass API) and postcodes.io - both free, no key.
// Text from those services is DATA: it only ever goes into the page with textContent.
(() => {
  "use strict";
  const KEY = "bridge-circles-after-v2";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ---------- Questionnaire options (no gym, on purpose) ----------
  const HOBBIES = [
    { id: "acting", emoji: "🎭", label: "Acting and drama" },
    { id: "music", emoji: "🎵", label: "Music" },
    { id: "art", emoji: "🎨", label: "Art and drawing" },
    { id: "reading", emoji: "📚", label: "Reading and books" },
    { id: "games", emoji: "🎲", label: "Board and video games" },
    { id: "nature", emoji: "🌳", label: "Walks and nature" },
    { id: "cooking", emoji: "🍳", label: "Cooking and food" },
    { id: "crafts", emoji: "🧶", label: "Making and crafts" },
    { id: "animals", emoji: "🐾", label: "Animals" },
    { id: "sport", emoji: "⚽", label: "Football and team sport" },
    { id: "films", emoji: "🎬", label: "Films and TV" },
    { id: "chat", emoji: "☕", label: "Chatting over a drink" },
    { id: "faith", emoji: "🕊️", label: "Faith or quiet places" },
  ];
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const TIMES = [["morning", "🌅 Mornings"], ["afternoon", "☀️ Afternoons"], ["evening", "🌙 Evenings"]];
  const WAKES = ["06:30", "07:00", "07:30", "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00"];
  const SOCIAL_WORDS = ["", "Keep to myself", "A little", "Okay", "Quite social", "Very social"];
  const CONN_WORDS = ["", "Very on my own", "A bit on my own", "Okay", "Quite connected", "Really connected"];
  const WHERE_WORDS = { indoor: "indoors", outdoor: "outdoors", both: "indoors and outdoors" };
  const COMPANY_WORDS = { alone: "on your own", one: "with 1 or 2 people", group: "in a small group" };

  // ---------- Routine ideas (tailored by answers) ----------
  const TASKS = {
    base: ["Make your bed.", "Have a shower and put on clean clothes.", "Wash up 3 things.", "Drink a big glass of water."],
    acting: ["Do the 2-minute warm-up from the Acting tab.", "Read one page of a play or story out loud."],
    music: ["Listen to 3 songs you love, start to finish.", "Make a short playlist of songs that cheer you up."],
    art: ["Draw something in your room for 5 minutes.", "Doodle while you listen to music."],
    reading: ["Read 5 pages of a book.", "Pick the next book you want to read."],
    games: ["Play one game you enjoy, then stop for a drink of water.", "Learn the rules of a new game."],
    nature: ["Open a window and notice 3 sounds.", "Water a plant, or find one to look after."],
    cooking: ["Make yourself a proper drink or snack.", "Pick one easy recipe to try this week."],
    crafts: ["Make or fix one small thing.", "Tidy your craft things for 5 minutes."],
    animals: ["Watch a short video about an animal you like.", "Learn one new fact about an animal."],
    sport: ["Watch the highlights of a game you like.", "Do 5 minutes of stretches."],
    films: ["Watch one episode or short film. Pick one thing you liked.", "Make a list of 3 films you want to see."],
    chat: ["Write down 2 people you'd like to talk to this week.", "Think of one question to ask someone today."],
    faith: ["Take 5 quiet minutes for yourself.", "Sit somewhere calm and breathe slowly for 2 minutes."],
  };
  const CONTACT = {
    low: ["Send one emoji or \"hi\" to someone you know.", "Say thank you to someone in a shop.", "Reply to one message."],
    mid: ["Text someone: \"How are you doing?\"", "Have a 2-minute chat with someone at home or next door.", "Share a song or a picture with someone."],
    high: ["Phone or video-call someone for 5 minutes.", "Ask someone to meet up for a drink or a walk.", "Go to one of your places and say hello to someone there."],
  };
  const OUTSIDE = {
    outdoor: ["Walk for 10 minutes. Notice 3 nice things.", "Sit in a park for 5 minutes.", "Walk to the end of your road and back."],
    indoor: ["Spend 10 minutes somewhere with people, like a library or cafe.", "Pop to a shop and buy one small thing.", "Stand outside your door for 2 minutes of fresh air."],
    nature: "Find a tree or plant you like on a short walk.",
    reading: "Visit a library and look at the books for 10 minutes.",
    acting: "Walk past a theatre or arts centre and see what's on.",
    animals: "Go somewhere you might see birds or dogs, like a park.",
  };

  // ---------- Places: what to look for on OpenStreetMap ----------
  // [key, value, friendly name]. Order matters: the first match names the place.
  const TAGS = [
    ["amenity", "theatre", "Theatre"], ["club", "theatre", "Drama club"], ["amenity", "arts_centre", "Arts centre"],
    ["amenity", "music_venue", "Music venue"], ["club", "music", "Music club"], ["club", "art", "Art club"],
    ["tourism", "gallery", "Art gallery"], ["tourism", "museum", "Museum"], ["amenity", "library", "Library"],
    ["shop", "books", "Bookshop"], ["club", "games", "Games club"], ["shop", "games", "Games shop"],
    ["leisure", "nature_reserve", "Nature reserve"], ["leisure", "park", "Park"], ["shop", "craft", "Craft shop"],
    ["leisure", "hackerspace", "Makerspace"], ["tourism", "zoo", "Zoo or animal farm"], ["amenity", "animal_shelter", "Animal rescue centre"],
    ["club", "sport", "Sports club"], ["leisure", "sports_centre", "Sports centre"], ["amenity", "cinema", "Cinema"],
    ["amenity", "community_centre", "Community centre"], ["amenity", "social_centre", "Social centre"], ["amenity", "cafe", "Cafe"],
    ["amenity", "place_of_worship", "Place of worship"],
  ];
  const HOBBY_TAGS = {
    acting: ["amenity=theatre", "club=theatre", "amenity=arts_centre", "amenity=community_centre"],
    music: ["amenity=music_venue", "club=music", "amenity=arts_centre"],
    art: ["amenity=arts_centre", "tourism=gallery", "club=art", "tourism=museum"],
    reading: ["amenity=library", "shop=books"],
    games: ["club=games", "shop=games", "amenity=library"],
    nature: ["leisure=park", "leisure=nature_reserve"],
    cooking: ["amenity=cafe", "amenity=community_centre"],
    crafts: ["shop=craft", "leisure=hackerspace", "amenity=arts_centre"],
    animals: ["tourism=zoo", "amenity=animal_shelter", "leisure=nature_reserve"],
    sport: ["club=sport", "leisure=sports_centre"],
    films: ["amenity=cinema"],
    chat: ["amenity=cafe", "amenity=community_centre", "amenity=social_centre"],
    faith: ["amenity=place_of_worship"],
  };
  const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]; // tried all at once
  const PER_TYPE = 6, MAX_PLACES = 40;

  // ---------- Acting (kept from the student's sheet / the BEFORE page) ----------
  const GUIDE = [
    { id: "body", emoji: "🤸", title: "Warm up your body", points: ["Stand with your feet apart. Shake out your hands, arms and legs.", "Roll your shoulders back 5 times. Gently.", "Stretch up tall. Then flop down loose, like a rag doll.", "Why? A loose body moves more freely in a scene, and it calms nerves."] },
    { id: "voice", emoji: "🗣️", title: "Warm up your voice", points: ["Breathe in through your nose for 4. Breathe out slowly for 6.", "Hum with your lips closed. Feel the buzz.", "Say a tongue twister slowly, then faster: \"Red lorry, yellow lorry.\"", "Speak from your belly, not your throat. Loud is not the same as shouting.", "Sip water. Never strain. If it hurts, stop."] },
    { id: "script", emoji: "📜", title: "Read a script", points: ["The name before a line tells you who is speaking.", "Words in brackets or slanted letters are stage directions. They tell you what to do. You don't say them out loud.", "A scene is one part of the story, in one place.", "Read the whole play first. Then read your part again.", "Ask yourself: Who am I? Where am I? What do I want?"] },
    { id: "lines", emoji: "🧠", title: "Learn your lines", points: ["Learn a few lines at a time, not the whole thing at once.", "Cover your line. Say it. Then check.", "Learn the line just before yours too. That is your \"cue\".", "Say your lines out loud while you walk. Moving helps you remember.", "Record yourself and listen back. A good sleep helps too.", "Try \"Practise lines\" at the bottom of this page."] },
    { id: "character", emoji: "🎭", title: "Get to know your character", points: ["What does my character want in this scene?", "What is stopping them getting it?", "How do they feel? Does it change?", "How do they stand, walk and talk? Like you, or different?", "Listen to the other actor. React to what they really say."] },
    { id: "improv", emoji: "💡", title: "Try improvisation (making it up)", points: ["Say \"Yes, and...\". Accept your partner's idea, then add to it.", "Don't block. If they say \"We're on the moon\", you're on the moon!", "Keep it simple. Help your partner look good.", "Mistakes are fine. They often make the best moments."] },
    { id: "groups", emoji: "👥", title: "Join a drama group or youth theatre", points: ["Many towns have drama clubs, youth theatres or amateur theatre groups. Some are free or low cost.", "Ask at school, college, the library or a community centre.", "Use \"Places near me\" in this app to find theatres, arts centres and community centres near you.", "It's a great way to make friends too. 💛"] },
    { id: "courses", emoji: "🎓", title: "Courses and training", points: ["Many colleges run Performing Arts courses, often at Level 1, 2 or 3.", "Some youth theatres run short courses or summer projects.", "Later, some people study acting at drama school or university. Not everyone does. Lots of actors start in local groups.", "Ask a careers adviser what's near you. Check what you need to get in, and any costs."] },
    { id: "auditions", emoji: "🎤", title: "Auditions", points: ["An audition is a short try-out for a part.", "You may be asked for a monologue: a short speech by one character, about 1 to 2 minutes.", "Pick a speech by a character close to your age.", "Learn it really well. Practise in front of a friend or family.", "Arrive early. It's okay to feel nervous. Breathe slowly.", "If you don't get the part, that's normal. Every actor hears \"no\" a lot. Keep going."] },
    { id: "showreel", emoji: "🎬", title: "Headshots and showreels", points: ["A headshot is a clear photo of your face that looks like you now. Plain background, natural look.", "A showreel is a short video of your acting: 1 to 2 minutes, best bit first, clear sound.", "You don't need these to start. Local groups don't ask for them.", "Under 18? A parent or carer should help, and decide where any photos go.", "Never send photos to strangers who message you."] },
    { id: "agents", emoji: "💼", title: "Agents and paid work", points: ["An agent helps actors find paid work. A real agent takes a share of your pay only when you get paid work.", "Never pay a fee just to join an agency.", "Still at school? Most paid acting work needs a child performance licence from your local council. The people making the show apply for it.", "Paid work is a long-term goal. Building skills and having fun comes first."] },
    { id: "safe", emoji: "🛡️", warn: true, title: "Stay safe: spot casting scams", points: ["NEVER pay upfront to be in a show, a film or an audition.", "Real castings don't ask for bank details or a \"registration fee\".", "Be careful of \"You're perfect! Just pay for photos and a course first.\"", "Auditions should be in a proper place, like a theatre, studio, school or college. Never a private home or a hotel room.", "Under 18? Always take a parent or carer.", "Never send photos or personal details to someone online you don't know.", "Not sure? Ask a trusted adult before you reply. If something felt wrong, tell someone."] },
    { id: "care", emoji: "💛", title: "Look after yourself", points: ["Go at your own pace. Acting should be fun.", "Watch plays, films and TV. Notice what the actors do with their face, voice and body.", "A \"no\" is about the part, not about you as a person.", "Feeling low? Use the \"Need help now?\" button at the top."] },
  ];
  const ACT_NUDGES = [
    "Do a 2-minute warm-up: shake out your arms and legs.", "Say \"Red lorry, yellow lorry\" 3 times, slowly then fast.",
    "Read one page of a play or story out loud.", "Say \"I can't believe it\" three ways: happy, sad, then scared.",
    "Watch one scene from a film or TV show. What does the actor do with their face?", "Learn 2 lines of a scene by heart.",
    "Hum for 30 seconds to warm up your voice.", "Stand tall. Breathe in for 4, out for 6. Do it 5 times.",
    "Play \"Yes, and...\" with someone at home.", "Walk across the room as a different character: tired, proud, then sneaky.",
    "Look at Places near me for a theatre or arts centre.", "Tell someone what you're practising.",
    "Practise one scene in \"Practise lines\".", "Tell a short story using only your face and hands. No words.",
  ];
  const SCENES = [
    { id: "club", title: "First day at drama club", about: "Two people meet at a new club.", roles: ["Finn", "Dot"], lines: [
      ["Finn", "Hi! Are you here for drama club?"], ["Dot", "Yes. I'm a bit nervous, to be honest."], ["Finn", "I was too, on my first day. Want to sit with me?"],
      ["Dot", "Yes please. What do we do here?"], ["Finn", "We play some games, then we read a short scene."], ["Dot", "What if I forget my words?"],
      ["Finn", "Then we laugh and try again. Everyone does it."], ["Dot", "Okay. I think I can do that."]] },
    { id: "key", title: "The lost key", about: "A funny scene at a front door.", roles: ["Mo", "Bea"], lines: [
      ["Mo", "Have you seen my key? I can't get in!"], ["Bea", "Did you check your coat pocket?"], ["Mo", "Twice! It's not there."],
      ["Bea", "What about your shoe? You hid it there last week."], ["Mo", "Why would I put it in my... oh. Here it is."], ["Bea", "Every single time! Come on, let's go in."]] },
  ];

  // ---------- State (on this phone only) ----------
  const fresh = () => ({ tab: "today", prefs: null, prefsDate: null, social: {}, routine: {}, shift: {}, checkins: {}, saved: [], lastPlaces: null, act: { steps: {}, days: {}, best: {} } });
  let S;
  try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { S = fresh(); }
  S.act = Object.assign({ steps: {}, days: {}, best: {} }, S.act || {});
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked: app still works this session */ } };
  const ui = { pc: "", quiz: false, editCheckin: false, prac: null, loc: null, town: "", busy: false };

  const dayKey = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => dayKey(new Date());
  const dayNum = (d) => Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5);
  const weekKey = (d) => { const m = new Date(d); m.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(m); };
  const nice = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
  const wakeText = (w) => { const [h, m] = w.split(":").map(Number); return (h > 12 ? h - 12 : h) + ":" + String(m).padStart(2, "0") + (h < 12 ? "am" : "pm"); };
  const pick = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];
  const hintOf = (s) => s.replace(/[\p{L}\p{N}']+/gu, (w) => w[0] + "_".repeat(w.length - 1));

  let toastT;
  const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600); };
  const buzz = () => { if (navigator.vibrate && !matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate(15); };

  const scaleHtml = (name, words, cur) => [1, 2, 3, 4, 5].map((n) =>
    `<label class="pick num"><input type="radio" name="${name}" value="${n}" ${cur === n ? "checked" : ""}><span><b>${n}</b><small>${esc(words[n])}</small></span></label>`).join("");

  // ---------- Views ----------
  function showTab(tab, focus) {
    const quiz = !S.prefs || ui.quiz;
    if (!quiz) { S.tab = tab; save(); }
    const show = quiz ? "quiz" : tab;
    $$(".view").forEach((v) => (v.hidden = v.id !== "view-" + show));
    $("#tabs").hidden = quiz;
    $$(".tab").forEach((b) => (b.dataset.tab === show ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
    if (focus) { const h = $("#view-" + show + " h2"); h.setAttribute("tabindex", "-1"); h.focus(); window.scrollTo(0, 0); }
  }

  // ---------- 0. Questionnaire ----------
  function renderQuiz() {
    const p = S.prefs || { hobbies: [], where: "both", company: "group", days: [], times: [], wake: "09:00", social: null };
    $("#hobbyChips").innerHTML = HOBBIES.map((h) => `<label class="pick chip-pick"><input type="checkbox" name="hobby" value="${h.id}" ${p.hobbies.includes(h.id) ? "checked" : ""}><span><span aria-hidden="true">${h.emoji}</span> ${esc(h.label)}</span></label>`).join("");
    $$("#quiz input[name=where]").forEach((r) => (r.checked = r.value === p.where));
    $$("#quiz input[name=company]").forEach((r) => (r.checked = r.value === p.company));
    $("#dayChips").innerHTML = DAYS.map((d) => `<label class="pick chip-pick"><input type="checkbox" name="day" value="${d}" ${p.days.includes(d) ? "checked" : ""}><span>${d}</span></label>`).join("");
    $("#timeChips").innerHTML = TIMES.map(([v, l]) => `<label class="pick chip-pick"><input type="checkbox" name="time" value="${v}" ${p.times.includes(v) ? "checked" : ""}><span>${l}</span></label>`).join("");
    $("#wake").innerHTML = WAKES.map((w) => `<option value="${w}" ${w === p.wake ? "selected" : ""}>${wakeText(w)}</option>`).join("");
    const soc = S.social[today()] || p.social;
    $("#quizSocial").innerHTML = scaleHtml("qsocial", SOCIAL_WORDS, soc || 3);
    $("#quizCancel").hidden = !S.prefs;
    $("#hobbyErr").hidden = true;
  }
  function saveQuiz(e) {
    e.preventDefault();
    const vals = (n) => $$(`#quiz input[name=${n}]:checked`).map((i) => i.value);
    const hobbies = vals("hobby");
    if (!hobbies.length) { $("#hobbyErr").hidden = false; $("#hobbyChips input").focus(); return; }
    const social = Number(vals("qsocial")[0] || 3);
    S.prefs = { hobbies, where: vals("where")[0] || "both", company: vals("company")[0] || "group", days: vals("day"), times: vals("time"), wake: $("#wake").value, social };
    S.prefsDate = today(); S.social[today()] = social;
    ui.quiz = false; save(); buzz();
    renderAll(); showTab("today", true); toast("Saved on this phone ✓");
  }

  // ---------- 1. Today: routine ----------
  const socialToday = () => S.social[today()] || (S.prefs && S.prefs.social) || 3;
  function routineSteps() {
    const p = S.prefs, d = new Date(), k = today(), n = dayNum(d), sh = S.shift[k] || {}, soc = socialToday();
    const tasks = TASKS.base.concat(...p.hobbies.map((h) => TASKS[h] || []));
    let contact = CONTACT[soc <= 2 ? "low" : soc === 3 ? "mid" : "high"].slice();
    if (p.company === "alone" && soc >= 4) contact = CONTACT.mid.concat(contact); // gentle even on good days
    if (p.hobbies.includes("acting")) contact.push("Tell someone what you're practising in the Acting corner.");
    let out = p.where === "indoor" ? OUTSIDE.indoor.slice() : p.where === "outdoor" ? OUTSIDE.outdoor.slice() : OUTSIDE.outdoor.concat(OUTSIDE.indoor);
    p.hobbies.forEach((h) => { if (typeof OUTSIDE[h] === "string") out.push(OUTSIDE[h]); });
    const goodDay = p.days.includes(DAYS[(d.getDay() + 6) % 7]) && soc >= 3;
    const outText = goodDay && !sh.out ? "Today is one of your good days. Try one place from Places near me." : pick(out, n + (sh.out || 0));
    return [
      { id: "up", emoji: "⏰", label: "Get up", text: `Get up by ${wakeText(p.wake)} and open the curtains.` },
      { id: "task", emoji: "✅", label: "One small task", text: pick(tasks, n + (sh.task || 0)), swap: true },
      { id: "contact", emoji: "👋", label: "One bit of contact", text: pick(contact, n + (sh.contact || 0)), swap: true },
      { id: "out", emoji: "🌤️", label: "One thing outside", text: outText, swap: true },
    ];
  }
  function renderToday() {
    if (!S.prefs) return;
    const k = today(), ticks = S.routine[k] || {}, steps = routineSteps();
    const picked = S.social[k] || null;
    $("#todaySocial").innerHTML = scaleHtml("tsocial", SOCIAL_WORDS, picked);
    $("#socialNote").textContent = picked ? "Your steps fit how you feel today. You can change it any time." : `Pick one. Until then, your steps use your quiz answer (${S.prefs.social}).`;
    $("#routine").innerHTML = steps.map((s) => `<li class="step-row ${ticks[s.id] ? "done" : ""}">
        <label class="tick-label"><input type="checkbox" data-routine="${s.id}" ${ticks[s.id] ? "checked" : ""}>
          <span><span class="step-kind"><span aria-hidden="true">${s.emoji}</span> ${s.label}</span><span class="step-text" id="rt-${s.id}">${esc(s.text)}</span></span></label>
        ${s.swap ? `<button class="btn small-btn" type="button" data-swap="${s.id}" aria-label="Show a different ${s.label.toLowerCase()}">Different one</button>` : ""}
      </li>`).join("");
    const done = steps.filter((s) => ticks[s.id]).length;
    $("#routineMsg").textContent = done === 4 ? "All 4 done today. Well done! 💚" : done ? `${done} of 4 done. Every step counts.` : "Start with any step. One is enough.";
    $("#routineMsg").classList.toggle("quiet", done === 0);
    // Last check-in's "small thing" shows here
    const last = Object.keys(S.checkins).sort().reverse().map((w) => S.checkins[w]).find((c) => c.next);
    $("#weekThing").hidden = !last;
    if (last) $("#weekThingText").textContent = last.next;
    const n = GUIDE.filter((g) => S.act.steps[g.id]).length;
    $("#actingMini").textContent = n ? `${n} of ${GUIDE.length} steps tried` : `${GUIDE.length} easy steps`;
    $("#checkinMini").textContent = S.checkins[weekKey(new Date())] ? "Done this week ✓" : "3 quick questions";
    const p = S.prefs;
    const hob = p.hobbies.map((h) => HOBBIES.find((x) => x.id === h).label.toLowerCase()).join(", ");
    const when = p.days.length || p.times.length ? ` Best: ${[p.days.join(", "), p.times.join(", ")].filter(Boolean).join(", ")}.` : "";
    $("#answersSummary").textContent = `You like ${hob}. You like being ${WHERE_WORDS[p.where]}, ${COMPANY_WORDS[p.company]}. Get up: ${wakeText(p.wake)}.${when}`;
  }

  // ---------- 2. Places (OpenStreetMap) ----------
  function wantedTags() {
    const p = S.prefs, set = new Set();
    p.hobbies.forEach((h) => (HOBBY_TAGS[h] || []).forEach((t) => set.add(t)));
    if (p.where !== "indoor") set.add("leisure=park");
    if (p.where === "indoor" || p.company === "alone") set.add("amenity=library");
    if (p.company !== "alone") set.add("amenity=community_centre");
    return Array.from(set);
  }
  function buildQuery(lat, lon, r) {
    const parts = wantedTags().map((t) => { const [k, v] = t.split("="); return `nwr["${k}"="${v}"](around:${r},${lat},${lon});out center tags 60;`; });
    return `[out:json][timeout:25];\n${parts.join("\n")}`;
  }
  async function overpassEls(query) {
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
  async function overpass(q) { return { elements: await overpassEls(q) }; }
  const km = (a, b, c, d) => { const R = 6371, r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const safeUrl = (u) => { try { let t = String(u).trim(); if (t && !/^[a-z][a-z0-9+.-]*:/i.test(t)) t = "https://" + t; const x = new URL(t); return x.protocol === "https:" || x.protocol === "http:" ? x.href : null; } catch (e) { return null; } };
  function toPlaces(json, lat, lon) {
    const want = wantedTags(), seen = new Set(), perType = {}, out = [];
    const items = [];
    for (const e of json.elements) {
      const tg = e.tags || {}, id = e.type + "/" + e.id;
      if (seen.has(id)) continue; seen.add(id);
      const name = typeof tg.name === "string" ? tg.name.trim().slice(0, 120) : "";
      if (!name) continue; // unnamed places are hard to find - skip them
      if (tg.leisure === "fitness_centre" || /fitness|gym/i.test(tg.sport || "")) continue; // no gym, on purpose
      const plat = Number(e.lat != null ? e.lat : e.center && e.center.lat), plon = Number(e.lon != null ? e.lon : e.center && e.center.lon);
      if (!isFinite(plat) || !isFinite(plon)) continue;
      const tag = TAGS.find(([k, v]) => tg[k] === v && want.includes(k + "=" + v));
      if (!tag) continue;
      const t = tag[0] + "=" + tag[1];
      const fits = S.prefs.hobbies.filter((h) => (HOBBY_TAGS[h] || []).includes(t)).map((h) => HOBBIES.find((x) => x.id === h).label);
      items.push({ key: id, name, type: tag[2], lat: plat, lon: plon, dist: km(lat, lon, plat, plon), fits,
        hours: typeof tg.opening_hours === "string" ? tg.opening_hours.slice(0, 120) : "",
        web: safeUrl(tg.website || tg["contact:website"] || tg.url || tg["contact:url"] || tg["contact:facebook"] || tg.facebook || ""),
        town: String(tg["addr:city"] || tg["addr:town"] || tg["addr:village"] || tg["addr:suburb"] || tg["addr:postcode"] || ui.town || "").trim().slice(0, 60) });
    }
    items.sort((a, b) => a.dist - b.dist);
    for (const it of items) { perType[it.type] = (perType[it.type] || 0) + 1; if (perType[it.type] <= PER_TYPE) out.push(it); if (out.length >= MAX_PLACES) break; }
    return out;
  }
  const miles = (k) => { const m = k * 0.621371; return m < 0.1 ? "Very close" : m.toFixed(1) + " miles away"; };
  const osmLink = (p) => `https://www.openstreetmap.org/?mlat=${p.lat.toFixed(6)}&mlon=${p.lon.toFixed(6)}#map=18/${p.lat.toFixed(6)}/${p.lon.toFixed(6)}`;
  // "Get directions": Google Maps route to the exact spot. "Visit their page": their own website, or a Google search for name + town.
  const dirLink = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat.toFixed(6)},${p.lon.toFixed(6)}`;
  const pageLink = (p) => p.web || `https://www.google.com/search?q=${encodeURIComponent([p.name, p.town].filter(Boolean).join(" "))}`;
  function linkEl(href, text, label) { const a = el("a", "btn small-btn link", text); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; if (label) a.setAttribute("aria-label", label); return a; }

  // ---------- People (Facebook groups + Meetup): search links only, this app never talks to those sites ----------
  const fbGroups = (what, where) => "https://www.facebook.com/search/groups/?q=" + encodeURIComponent([what, where].filter(Boolean).join(" "));
  const meetupFind = (what, where) => "https://www.meetup.com/find/?keywords=" + encodeURIComponent(what) + (where ? "&location=" + encodeURIComponent(where) : "");
  const whereText = () => ui.town || (S.lastPlaces && S.lastPlaces.items.map((p) => p.town).find(Boolean)) || ui.pc || "";
  function peopleBtns(what, where, name) {
    const row = el("div", "place-btns people-btns");
    const fb = linkEl(fbGroups(what, where), "👥 Find a group on Facebook", `Find a Facebook group for ${name || what} (opens Facebook)`); fb.className = "btn small-btn link fb-group";
    const mu = linkEl(meetupFind(what, where), "📅 Find a meetup", `Find a Meetup event for ${name || what} (opens Meetup)`); mu.className = "btn small-btn link meetup";
    row.append(fb, mu); return row;
  }
  function renderPeople() {
    const ul = $("#peopleList"); if (!ul) return; ul.textContent = "";
    const p = S.prefs, where = whereText();
    $("#peopleWhere").textContent = where ? "Searching near: " + where + "." : "Tip: search for places above first, so we know your town. You can also just tap a button.";
    if (!p) return;
    p.hobbies.forEach((h) => {
      const hb = HOBBIES.find((x) => x.id === h); if (!hb) return;
      const li = el("li", "people-item"); li.dataset.interest = h;
      li.append(el("strong", null, hb.emoji + " " + hb.label), peopleBtns(hb.label, where));
      ul.append(li);
    });
  }

  function placeCard(p) {
    const li = el("li", "card place"); li.dataset.place = p.key;
    li.append(el("h3", "place-name", p.name));
    const meta = el("p", "place-meta"); meta.append(el("span", "pill type", p.type), el("span", "pill dist", "🚶 " + miles(p.dist))); li.append(meta);
    if (p.fits && p.fits.length) li.append(el("p", "place-fits", "💛 Matches what you like: " + p.fits.join(", ")));
    if (p.hours) li.append(el("p", "small muted", "Hours on the map: " + p.hours));
    const row = el("div", "place-btns");
    const visit = linkEl(pageLink(p), "🌐 Visit their page", p.web ? `Visit the page for ${p.name}` : `Visit their page: search the web for ${p.name}`); visit.className = "btn big-btn visit";
    const dir = linkEl(dirLink(p), "🧭 Get directions", `Get directions to ${p.name} in Google Maps`); dir.className = "btn big-btn directions";
    if (!p.web) visit.dataset.search = "1";
    row.append(visit, dir);
    const on = S.saved.some((s) => s.key === p.key);
    const b = el("button", "btn small-btn save-btn", on ? "✓ Saved" : "💛 Save for later");
    b.type = "button"; b.dataset.save = p.key; b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", (on ? "Saved: " : "Save ") + p.name);
    li.append(row, el("p", "small muted people-label", "Meet people here:"), peopleBtns(p.name, p.town || ui.town || ui.pc, p.name), b);
    return li;
  }
  function renderPlaces() {
    const list = $("#placeList"); list.textContent = "";
    const lp = S.lastPlaces;
    if (lp && lp.items) lp.items.forEach((p) => list.append(placeCard(p)));
    if (!ui.busy && lp && !ui.statusSet) setStatus(lp.items.length ? `Last search on ${nice(lp.when)}: ${lp.items.length} places within ${lp.radius}. Search again for fresh results.` : "", "");
    renderSaved(); renderPeople();
    const p = S.prefs; if (!p) return;
    const when = p.days.length || p.times.length ? ` You said your best times are ${[p.days.join(", "), p.times.join(", ")].filter(Boolean).join(", ")}: check the place is open then.` : "";
    $("#placesIntro").textContent = "Real places near you that fit what you like. No sign-up. Just go along, or ask about groups when you are there." + when;
  }
  function renderSaved() {
    const ul = $("#savedList"); ul.textContent = "";
    $("#savedEmpty").hidden = S.saved.length > 0;
    S.saved.forEach((p) => {
      const li = el("li"), txt = el("span"); txt.append(el("strong", null, p.name), el("span", "small", p.type));
      const b = el("button", "btn small-btn", "Remove"); b.type = "button"; b.dataset.unsave = p.key; b.setAttribute("aria-label", "Remove " + p.name + " from my places");
      li.append(txt, linkEl(osmLink(p), "Map", `Open ${p.name} in maps`), b); ul.append(li);
    });
  }
  function setStatus(msg, kind) { const s = $("#placesStatus"); s.textContent = msg; s.className = "status" + (kind ? " " + kind : ""); }
  const radiusText = () => $("#radius").selectedOptions[0].textContent;

  async function searchAt(lat, lon) {
    // Round to about 100m before sending anywhere: enough to find places, kinder to privacy.
    lat = Math.round(lat * 1000) / 1000; lon = Math.round(lon * 1000) / 1000;
    ui.loc = { lat, lon }; ui.busy = true; ui.statusSet = true; clearMapFallback();
    $("#placeList").setAttribute("aria-busy", "true");
    setStatus("Looking for places near you…", "loading");
    try {
      const json = await overpass(buildQuery(lat, lon, Number($("#radius").value)));
      const items = toPlaces(json, lat, lon);
      S.lastPlaces = { when: today(), radius: radiusText(), items }; save();
      renderPlaces();
      setStatus(items.length ? `Found ${items.length} places within ${radiusText()}, nearest first.` : `No matching places found within ${radiusText()}. Try 5 miles, or add more things you enjoy.`, items.length ? "ok" : "");
    } catch (e) {
      if (navigator.onLine !== false) { const h0 = S.prefs.hobbies[0], hl = h0 && HOBBIES.find((x) => x.id === h0); mapFallback($("#placesStatus"), hl ? hl.label.toLowerCase() + " places" : "parks", lat, lon); }
      setStatus("Sorry, the map service is busy or you are offline. Please try again in a minute.", "error");
    } finally { ui.busy = false; $("#placeList").removeAttribute("aria-busy"); }
  }
  // Best effort: turn a rough location into a town name for the Facebook / Meetup buttons. Fine if it fails.
  async function townFromLocation(lat, lon) {
    try {
      const r = await fetch("https://api.postcodes.io/postcodes?lon=" + lon.toFixed(3) + "&lat=" + lat.toFixed(3) + "&limit=1");
      const d = r.ok ? await r.json() : null, res = d && d.result && d.result[0];
      if (res) { const ad = res.admin_district; ui.town = String((res.parish && !/^\(/.test(res.parish) ? res.parish : ad) || "").replace(/,.*$/, "").slice(0, 60); renderPlaces(); }
    } catch (e) { /* no town: the buttons still work without one */ }
  }
  function useLocation() {
    ui.statusSet = true;
    if (!("geolocation" in navigator)) { setStatus("This phone can't share its location here. Type a postcode instead.", "error"); return $("#postcode").focus(); }
    setStatus("Finding where you are…", "loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => { ui.town = ""; ui.pc = ""; townFromLocation(pos.coords.latitude, pos.coords.longitude); searchAt(pos.coords.latitude, pos.coords.longitude); },
      (err) => {
        setStatus(err && err.code === 1 ? "That's okay. You said no to location. Type a postcode instead." : "We couldn't find where you are. Type a postcode instead.", "error");
        $("#postcode").focus();
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  }
  async function searchPostcode(e) {
    e.preventDefault(); ui.statusSet = true;
    const raw = $("#postcode").value.toUpperCase().replace(/\s+/g, "");
    const full = /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(raw), out = /^[A-Z]{1,2}\d[A-Z\d]?$/.test(raw);
    if (!full && !out) { setStatus("That doesn't look like a UK postcode. Postcodes look like AB1 2CD.", "error"); return $("#postcode").focus(); }
    setStatus("Finding that postcode…", "loading");
    try {
      const r = await fetch(`https://api.postcodes.io/${full ? "postcodes" : "outcodes"}/${encodeURIComponent(raw)}`);
      if (r.status === 404) { setStatus("We couldn't find that postcode. Check it and try again.", "error"); return; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json(), res = j && j.result;
      const lat = res && Number(res.latitude), lon = res && Number(res.longitude);
      if (!res || res.latitude == null || !isFinite(lat) || !isFinite(lon)) { setStatus("We couldn't find that postcode on the map. Try a nearby one.", "error"); return; }
      const ad = res.admin_district, tn = res.parish && !/^\(/.test(res.parish) ? res.parish : Array.isArray(ad) ? ad[0] : ad;
      ui.town = String(tn || "").replace(/,.*$/, "").slice(0, 60); ui.pc = full ? raw.slice(0, -3) + " " + raw.slice(-3) : raw;
      searchAt(lat, lon);
    } catch (err) { setStatus("Sorry, we couldn't look up the postcode. Are you online? Please try again.", "error"); }
  }

  // ---------- 3. Weekly check-in ----------
  const ENC = {
    first: "Thank you for your first check-in. This is your starting point. 💛",
    up: "You felt more connected than last time. That's real progress. 🌱",
    same: "Steady is good. Small steps still add up.",
    down: "This week was harder. That's normal, and checking in still counts. Be kind to yourself.",
  };
  function encouragement(wk) {
    const keys = Object.keys(S.checkins).sort(), i = keys.indexOf(wk);
    if (i <= 0) return ENC.first;
    const a = S.checkins[keys[i - 1]].conn, b = S.checkins[wk].conn;
    return b > a ? ENC.up : b === a ? ENC.same : ENC.down;
  }
  function nextIdeas() {
    const p = S.prefs || { hobbies: [] }, ideas = ["Send one message a day", "Try one place from Places near me", "Keep my get-up time 3 days"];
    if (p.hobbies.includes("acting")) ideas.push("Do the acting warm-up twice");
    if (p.hobbies.includes("nature") || p.where !== "indoor") ideas.push("Go for 2 short walks");
    return ideas.slice(0, 4);
  }
  function renderCheckin() {
    const wk = weekKey(new Date()), cur = S.checkins[wk];
    const showForm = !cur || ui.editCheckin;
    $("#checkinForm").hidden = !showForm; $("#checkinDone").hidden = showForm;
    $("#connScale").innerHTML = scaleHtml("conn", CONN_WORDS, cur ? cur.conn : null);
    if (showForm) { $("#wentWell").value = cur ? cur.well : ""; $("#nextThing").value = cur ? cur.next : ""; }
    $("#nextIdeas").innerHTML = nextIdeas().map((t) => `<button class="chip" type="button" data-idea="${esc(t)}">${esc(t)}</button>`).join("");
    $("#connErr").hidden = true;
    $("#checkinIntro").textContent = cur ? `This week's check-in is saved (${nice(cur.date)}). See you next week, no rush.` : "Once a week. 3 kind questions. Saved on this phone with the date.";
    if (cur) $("#encourage").textContent = encouragement(wk);
    $("#checkinHelp").hidden = !(cur && cur.conn <= 2);
    renderChart();
  }
  function saveCheckin(e) {
    e.preventDefault();
    const c = $("#checkinForm input[name=conn]:checked");
    if (!c) { $("#connErr").hidden = false; $("#connScale input").focus(); return; }
    const wk = weekKey(new Date());
    S.checkins[wk] = { date: today(), conn: Number(c.value), well: $("#wentWell").value.trim().slice(0, 300), next: $("#nextThing").value.trim().slice(0, 140) };
    ui.editCheckin = false; save(); buzz();
    renderCheckin(); renderToday();
    $("#encourage").setAttribute("tabindex", "-1"); $("#encourage").focus();
    toast("Check-in saved ✓");
  }
  function renderChart() {
    const keys = Object.keys(S.checkins).sort().slice(-12), pts = keys.map((k) => ({ k, v: S.checkins[k].conn }));
    const box = $("#chart"), txt = $("#chartText"), list = $("#historyList");
    list.textContent = "";
    Object.keys(S.checkins).sort().reverse().forEach((k) => {
      const c = S.checkins[k], li = el("li");
      li.append(el("strong", null, `Week of ${nice(k)}: ${c.conn} of 5 (${CONN_WORDS[c.conn].toLowerCase()})`));
      if (c.well) li.append(el("span", "small", "Went well: " + c.well));
      if (c.next) li.append(el("span", "small", "Small thing: " + c.next));
      list.append(li);
    });
    $("#chartTable").hidden = !pts.length;
    if (!pts.length) { box.innerHTML = ""; txt.textContent = "Your line starts after your first check-in."; return; }
    const W = 340, H = 180, L = 34, R = 16, T = 14, B = 32;
    // Space points by real date, so a gap between check-ins shows as a gap (no judgement attached).
    const ms = pts.map((p) => new Date(p.k + "T12:00:00").getTime()), span = ms[ms.length - 1] - ms[0] || 1;
    const x = (i) => (pts.length === 1 ? (L + W - R) / 2 : L + ((ms[i] - ms[0]) * (W - L - R)) / span);
    const y = (v) => T + ((5 - v) * (H - T - B)) / 4;
    let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-labelledby="chartTitle chartDesc"><desc id="chartDesc">${esc(chartSummary(pts))}</desc>`;
    for (let v = 1; v <= 5; v++) svg += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${v}</text>`;
    if (pts.length > 1) svg += `<polyline class="line" points="${pts.map((p, i) => x(i) + "," + y(p.v)).join(" ")}"/>`;
    pts.forEach((p, i) => { svg += `<circle class="dot-pt" cx="${x(i)}" cy="${y(p.v)}" r="6"><title>Week of ${esc(nice(p.k))}: ${p.v} of 5</title></circle>`; });
    svg += `<text class="axis" x="${x(0)}" y="${H - 8}" text-anchor="${pts.length === 1 ? "middle" : "start"}">${esc(nice(pts[0].k))}</text>`;
    if (pts.length > 1) svg += `<text class="axis" x="${x(pts.length - 1)}" y="${H - 8}" text-anchor="end">${esc(nice(pts[pts.length - 1].k))}</text>`;
    box.innerHTML = svg + "</svg>";
    txt.textContent = chartSummary(pts);
  }
  function chartSummary(pts) {
    if (pts.length === 1) return `1 check-in so far: ${pts[0].v} of 5. Your line grows each week you check in.`;
    const a = pts[0].v, b = pts[pts.length - 1].v;
    return `${pts.length} check-ins. From ${a} of 5 to ${b} of 5.` + (b > a ? " Going up. 🌱" : "");
  }

  // ---------- 4. Acting ----------
  function actNudge() {
    const d = S.act.days[today()] || {};
    return { text: pick(ACT_NUDGES, dayNum(new Date()) + 5 + (d.shift || 0)), done: !!d.done };
  }
  const stepsDone = () => GUIDE.filter((g) => S.act.steps[g.id]).length;
  function renderActCount() {
    const n = stepsDone();
    $("#actProgress").max = GUIDE.length; $("#actProgress").value = n;
    $("#actCount").textContent = n === GUIDE.length ? `All ${GUIDE.length} steps tried. Brilliant! 🎉` : `${n} of ${GUIDE.length} steps tried`;
  }
  function renderActing() {
    const n = actNudge();
    $("#actNudgeText").textContent = n.text;
    $("#actNudgeBtns").hidden = n.done; $("#actNudgeDone").hidden = !n.done;
    const open = new Set($$("#guide details[open]").map((d) => d.id));
    $("#guide").innerHTML = GUIDE.map((g, i) => {
      const done = !!S.act.steps[g.id];
      return `<details class="gstep ${g.warn ? "warn" : ""} ${done ? "done" : ""}" id="step-${g.id}" ${open.has("step-" + g.id) ? "open" : ""}>
        <summary><span class="step-n" aria-hidden="true">${done ? "✓" : i + 1}</span><span aria-hidden="true">${g.emoji}</span> <span class="step-t">${esc(g.title)}</span><span class="sr">${done ? " (tried)" : ""}</span></summary>
        <ul>${g.points.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        <label class="tick-label boxed"><input type="checkbox" data-step="${g.id}" ${done ? "checked" : ""}> <span>I've tried this step</span></label>
      </details>`;
    }).join("");
    renderActCount(); renderPractice();
  }
  function renderPractice() {
    const p = ui.prac, body = $("#pracBody");
    if (!p) {
      body.innerHTML = `<p>Pick a scene and a part. You see the line before yours (your cue). Say your line out loud, then check.</p>` +
        SCENES.map((s) => `<div class="scene" data-scene="${s.id}"><p><strong>${esc(s.title)}</strong><span class="small muted">${esc(s.about)} ${s.lines.length} lines.</span></p>
          <div class="row">${s.roles.map((r) => { const best = S.act.best[s.id + ":" + r]; return `<button class="btn" type="button" data-prac="${s.id}" data-role="${esc(r)}">Be ${esc(r)}${best != null ? ` (best ${best}/${s.lines.filter((l) => l[0] === r).length})` : ""}</button>`; }).join("")}</div></div>`).join("");
      return;
    }
    const s = SCENES.find((x) => x.id === p.scene), mine = s.lines.map((l, i) => i).filter((i) => s.lines[i][0] === p.role);
    if (p.k >= mine.length) {
      body.innerHTML = `<div class="done-card" id="pracDone"><p><strong>Scene done! 🎉</strong> You got <strong>${p.got} of ${mine.length}</strong> lines right as ${esc(p.role)}.</p>
        <p>${p.got === mine.length ? "Every line. Amazing work." : "Good practice. Try again and it will get easier."}</p>
        <div class="row"><button class="btn" type="button" data-prac="${s.id}" data-role="${esc(p.role)}">Try again</button><button class="btn" type="button" id="pracQuit">Pick another scene</button></div></div>`;
      return;
    }
    const li = mine[p.k], cue = li > 0 ? s.lines[li - 1] : null, text = s.lines[li][1];
    body.innerHTML = `<p class="muted"><strong>${esc(s.title)}</strong>. You are <strong>${esc(p.role)}</strong>. Line ${p.k + 1} of ${mine.length}.</p>
      <div class="cue-box" id="pracCue">${cue ? `<p class="small muted">${esc(cue[0])} says:</p><p class="cue">"${esc(cue[1])}"</p>` : `<p class="cue">You start the scene.</p>`}</div>
      <p class="tiny-label">Your line</p>
      ${p.shown
        ? `<p class="cue" id="lineText">"${esc(text)}"</p><p>Did you say it right?</p>
           <div class="row"><button class="btn primary" type="button" data-mark="1" id="gotIt">✓ I got it</button><button class="btn" type="button" data-mark="0" id="notYet">Not quite</button></div>`
        : `${p.hint ? `<p class="cue hint" id="hintText">${esc(hintOf(text))}</p>` : `<p>Say your line out loud. Then check.</p>`}
           <div class="row">${p.hint ? "" : `<button class="btn" type="button" id="hintBtn">Show a hint</button>`}<button class="btn primary" type="button" id="showLine">Show my line</button></div>`}
      <button class="link-btn" type="button" id="pracQuit">Stop and pick another scene</button>`;
  }

  const renderAll = () => { if (S.prefs) { renderToday(); renderPlaces(); renderCheckin(); renderActing(); } renderQuiz(); };

  // ---------- Events ----------
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a"); if (!t) return;
    if (t.matches(".tab")) return showTab(t.dataset.tab, true);
    if (t.matches("[data-go]")) return showTab(t.dataset.go, true);
    if (t.id === "redoQuiz") { ui.quiz = true; renderQuiz(); return showTab(S.tab, true); }
    if (t.id === "quizCancel") { ui.quiz = false; return showTab(S.tab || "today", true); }
    if (t.matches("[data-swap]")) {
      const k = today(), id = t.dataset.swap; S.shift[k] = S.shift[k] || {}; S.shift[k][id] = (S.shift[k][id] || 0) + 1;
      if (S.routine[k]) delete S.routine[k][id];
      save(); renderToday(); const again = $(`[data-swap="${id}"]`); if (again) again.focus(); return;
    }
    if (t.id === "useLocation") return useLocation();
    if (t.matches("[data-save]")) {
      const key = t.dataset.save, lp = (S.lastPlaces && S.lastPlaces.items) || [], p = lp.find((x) => x.key === key);
      if (S.saved.some((s) => s.key === key)) { S.saved = S.saved.filter((s) => s.key !== key); toast("Removed from My places"); }
      else if (p) { S.saved.push({ key: p.key, name: p.name, type: p.type, lat: p.lat, lon: p.lon }); buzz(); toast("Saved to My places ✓"); }
      save(); renderPlaces(); const again = $(`[data-save="${CSS.escape(key)}"]`); if (again) again.focus(); return;
    }
    if (t.matches("[data-unsave]")) { S.saved = S.saved.filter((s) => s.key !== t.dataset.unsave); save(); renderPlaces(); toast("Removed from My places"); return; }
    if (t.matches("[data-idea]")) { $("#nextThing").value = t.dataset.idea; $("#nextThing").focus(); return; }
    if (t.id === "checkinEdit") { ui.editCheckin = true; renderCheckin(); $("#connScale input:checked, #connScale input").focus(); return; }
    if (t.id === "actDone" || t.id === "actSwap" || t.id === "actUndo") {
      const k = today(), d = S.act.days[k] = S.act.days[k] || {};
      if (t.id === "actSwap") d.shift = (d.shift || 0) + 1; else d.done = t.id === "actDone";
      if (t.id === "actDone") { buzz(); toast("Nice one ✓"); }
      save(); renderActing(); renderToday(); (t.id === "actSwap" ? $("#actSwap") : t.id === "actDone" ? $("#actUndo") : $("#actDone")).focus(); return;
    }
    if (t.matches("[data-prac]")) { ui.prac = { scene: t.dataset.prac, role: t.dataset.role, k: 0, got: 0, shown: false, hint: false }; renderPractice(); return focusPrac(); }
    if (t.id === "hintBtn") { ui.prac.hint = true; renderPractice(); return focusPrac(); }
    if (t.id === "showLine") { ui.prac.shown = true; renderPractice(); return focusPrac(); }
    if (t.matches("[data-mark]")) {
      const p = ui.prac, s = SCENES.find((x) => x.id === p.scene), total = s.lines.filter((l) => l[0] === p.role).length;
      if (t.dataset.mark === "1") p.got++;
      p.k++; p.shown = false; p.hint = false;
      if (p.k >= total) { const bk = p.scene + ":" + p.role; S.act.best[bk] = Math.max(S.act.best[bk] || 0, p.got); save(); }
      renderPractice(); return focusPrac();
    }
    if (t.id === "pracQuit") { ui.prac = null; renderPractice(); return focusPrac(); }
    if (t.id === "helpBtn" || t.matches("[data-open-help]")) return $("#helpSheet").showModal();
    if (t.matches("[data-close]")) return t.closest("dialog").close();
    if (t.id === "resetBtn") {
      if (confirm("Start again? This clears your answers, routine ticks, check-ins and saved places on this phone.")) {
        S = fresh(); ui.quiz = false; ui.prac = null; ui.statusSet = false; save(); setStatus("", ""); renderAll(); showTab("today", true); toast("All cleared");
      }
    }
  });
  const focusPrac = () => { const b = $("#pracBody button"); if (b) b.focus(); };

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches("[data-routine]")) {
      const k = today(); S.routine[k] = S.routine[k] || {};
      if (t.checked) { S.routine[k][t.dataset.routine] = true; buzz(); } else delete S.routine[k][t.dataset.routine];
      save(); const id = t.dataset.routine; renderToday(); $(`[data-routine="${id}"]`).focus(); return;
    }
    if (t.name === "tsocial") { S.social[today()] = Number(t.value); save(); renderToday(); $(`#todaySocial input[value="${t.value}"]`).focus(); toast("Steps updated to fit today"); return; }
    if (t.matches("[data-step]")) {
      if (t.checked) { S.act.steps[t.dataset.step] = true; buzz(); toast("Nice one! Step ticked ✓"); } else delete S.act.steps[t.dataset.step];
      save();
      const d = t.closest("details"), done = t.checked, i = GUIDE.findIndex((g) => g.id === t.dataset.step);
      d.classList.toggle("done", done); d.querySelector(".step-n").textContent = done ? "✓" : String(i + 1); d.querySelector(".sr").textContent = done ? " (tried)" : "";
      renderActCount(); renderToday(); return;
    }
    if (t.name === "hobby") $("#hobbyErr").hidden = true;
    if (t.name === "conn") $("#connErr").hidden = true;
    if (t.id === "radius" && ui.loc && !ui.busy) searchAt(ui.loc.lat, ui.loc.lon);
  });
  $("#quiz").addEventListener("submit", saveQuiz);
  $("#pcForm").addEventListener("submit", searchPostcode);
  $("#checkinForm").addEventListener("submit", saveCheckin);
  $("#helpSheet").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

  // ---------- Start ----------
  renderAll();
  showTab(S.tab || "today");
  window.BCA = { state: () => S, GUIDE, buildQuery: (a, b, r) => buildQuery(a, b, r), wantedTags: () => wantedTags() };

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();

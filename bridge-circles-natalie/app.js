/* Bridge Circles - a bridge to real people, not an AI friend.
   No AI, no accounts, no server. Everything is saved on this phone (localStorage).
   People and circles below are invented examples for the demo. */
(function () {
  "use strict";

  const KEY = "bridge-circles-v1";
  const MAX_SEATS = 5;
  const MIN_SEATS = 3;
  const ADULT_RULE = "Adults can only post in group circles with a safeguarding lead present. No private messages between adults and under-18s.";

  // ---------- Example data (all invented) ----------
  const PEOPLE = {
    p1: { nick: "Pip", role: "young" },     p2: { nick: "Sunny", role: "young" },
    p3: { nick: "Pixel", role: "young" },   p4: { nick: "Bean", role: "young" },
    p5: { nick: "Comet", role: "young" },   p6: { nick: "Maple", role: "young" },
    p7: { nick: "Echo", role: "young" },    p8: { nick: "Biscuit", role: "young" },
    p9: { nick: "Nova", role: "young" },    p10: { nick: "Rocket", role: "young" },
    p11: { nick: "Fern", role: "young" },   p12: { nick: "Ziggy", role: "young" },
    p13: { nick: "Pebble", role: "young" }, p14: { nick: "Moss", role: "young" },
    p15: { nick: "Blue", role: "young" },   p16: { nick: "Tango", role: "young" },
    s1: { nick: "Lead Ash", role: "supporter" },   s2: { nick: "Lead Robin", role: "supporter" },
    s3: { nick: "Lead Sam", role: "supporter" },   s4: { nick: "Lead Kai", role: "supporter" },
    s5: { nick: "Lead Jules", role: "supporter" }, s6: { nick: "Lead Rae", role: "supporter" },
    s7: { nick: "Lead Mo", role: "supporter" },
  };

  const TOPICS = [["all", "All"], ["acting", "Acting"], ["games", "Games"], ["drawing", "Drawing"], ["walks", "Walks"], ["music", "Music"], ["football", "Football"], ["cooking", "Cooking"]];

  const CIRCLES = [
    { id: "acting", topic: "acting", emoji: "🎭", name: "Drama Games Circle", about: "Fun acting games and reading short scenes together. Shy people very welcome. Nobody has to perform on their own.",
      when: "Wednesdays, 6pm", where: "Community centre hall (public place)", lead: "s7", leadPresent: true,
      members: ["p3", "p9", "p13"], wall: [["s7", "Welcome to the new person! 🌟"], ["p9", "That was fun!"]] },
    { id: "games", topic: "games", emoji: "🎲", name: "Board Game Buddies", about: "Easy card and board games. New players welcome, rules explained.",
      when: "Tuesdays, 4pm", where: "Online group call, hosted by a trusted adult", lead: "s1", leadPresent: true,
      members: ["p1", "p2", "p3"], wall: [["p1", "Who's coming on Tuesday? 🎲"], ["s1", "Welcome to the new person! 🌟"]] },
    { id: "drawing", topic: "drawing", emoji: "✏️", name: "Doodle Club", about: "Draw anything. No skill needed. Pens and paper there.",
      when: "Wednesdays, 4:30pm", where: "Library meeting room (public place)", lead: "s2", leadPresent: true,
      members: ["p4", "p5", "p6", "p7"], wall: [["p5", "That was fun!"], ["p7", "Looking forward to next time"]] },
    { id: "walks", topic: "walks", emoji: "🌳", name: "Park Walkers", about: "A slow, chatty walk. Fresh air, no rush.",
      when: "Saturdays, 11am", where: "Meets at the main park gates (public place)", lead: "s3", leadPresent: true,
      members: ["p8", "p9", "p10", "p11", "p12"], wall: [["p9", "Well done, everyone!"]] },
    { id: "music", topic: "music", emoji: "🎧", name: "Music Swap", about: "Share a song you like. Listen to someone else's.",
      when: "Thursdays, 5pm", where: "Online group call, hosted by a trusted adult", lead: "s4", leadPresent: false,
      members: ["p13", "p14"], wall: [["p13", "Anyone want to try something new next time?"]] },
    { id: "football", topic: "football", emoji: "⚽", name: "Kickabout", about: "Friendly football. Any level. Just for fun.",
      when: "Mondays, 5pm", where: "Leisure centre pitch (public place)", lead: "s6", leadPresent: true,
      members: ["p15", "p16", "p2"], wall: [["p16", "Can't make it this time, see you soon"]] },
    { id: "cooking", topic: "cooking", emoji: "🍳", name: "Easy Cooking", about: "Make simple snacks together. Then eat them.",
      when: "Fridays, 4pm", where: "Community centre kitchen (public place)", lead: "s5", leadPresent: true,
      members: ["p6", "p11", "p10", "p14"], wall: [["p6", "Hi everyone! 👋"]] },
  ];

  // Hand-written tiny nudges. One per day, in rotation.
  const NUDGES = [
    "Say hi to someone in your circle.",
    "Share one thing you liked today.",
    "Ask someone what music they're into.",
    "Send your buddy a 'hope your day is okay'.",
    "Tell someone about something that made you smile.",
    "Say thanks to someone who helped you this week.",
    "Ask someone what they're drawing, playing or making.",
    "Check in with your buddy.",
    "Share a small win. Even a tiny one counts.",
    "Say hello to someone new in your circle.",
    "Ask someone how their week is going.",
    "Say something kind to someone at home, school or college.",
    "Offer to do the activity together next time.",
    "Say hi to a neighbour or someone you know.",
    "Tell a trusted adult one thing about your day.",
    "Share a song you like with your circle.",
    "Ask your circle a fun question: cats or dogs?",
  ];

  const CHIPS_PRIVATE = ["Hi! 👋", "Hope your day is going okay", "Thinking of you 💛", "Want to do the activity together?", "Thanks for checking in", "See you at circle!", "Well done today!"];
  const CHIPS_GROUP = ["Hi everyone! 👋", "Looking forward to next time", "That was fun!", "Can't make it this time, see you soon", "Well done, everyone!", "Welcome to the new person! 🌟", "Anyone want to try something new next time?"];
  const REASONS = ["They were unkind", "They made me feel uncomfortable", "They asked for my contact details or to meet alone", "They asked for photos", "Something else felt wrong"];
  const CHECKINS = [["ok", "🙂", "I'm okay"], ["meh", "😐", "Could be better"], ["chat", "💬", "I need a chat"]];

  // ---------- Acting option (student rework, 16 Oct 2026) ----------
  // A plain, original beginner guide. General tips only - no real people or companies.
  const GUIDE = [
    { id: "body", emoji: "🤸", title: "Warm up your body", points: [
      "Stand with your feet apart. Shake out your hands, arms and legs.",
      "Roll your shoulders back 5 times. Gently.",
      "Stretch up tall. Then flop down loose, like a rag doll.",
      "Why? A loose body moves more freely in a scene, and it calms nerves."] },
    { id: "voice", emoji: "🗣️", title: "Warm up your voice", points: [
      "Breathe in through your nose for 4. Breathe out slowly for 6.",
      "Hum with your lips closed. Feel the buzz.",
      "Say a tongue twister slowly, then faster: \"Red lorry, yellow lorry.\"",
      "Speak from your belly, not your throat. Loud is not the same as shouting.",
      "Sip water. Never strain. If it hurts, stop."] },
    { id: "script", emoji: "📜", title: "Read a script", points: [
      "The name before a line tells you who is speaking.",
      "Words in brackets or slanted letters are stage directions. They tell you what to do. You don't say them out loud.",
      "A scene is one part of the story, in one place.",
      "Read the whole play first. Then read your part again.",
      "Ask yourself: Who am I? Where am I? What do I want?"] },
    { id: "lines", emoji: "🧠", title: "Learn your lines", points: [
      "Learn a few lines at a time, not the whole thing at once.",
      "Cover your line. Say it. Then check.",
      "Learn the line just before yours too. That is your \"cue\".",
      "Say your lines out loud while you walk. Moving helps you remember.",
      "Record yourself and listen back. A good sleep helps too.",
      "Try the \"Practise lines\" tool in this app."] },
    { id: "character", emoji: "🎭", title: "Get to know your character", points: [
      "What does my character want in this scene?",
      "What is stopping them getting it?",
      "How do they feel? Does it change?",
      "How do they stand, walk and talk? Like you, or different?",
      "Listen to the other actor. React to what they really say."] },
    { id: "improv", emoji: "💡", title: "Try improvisation (making it up)", points: [
      "Say \"Yes, and...\". Accept your partner's idea, then add to it.",
      "Don't block. If they say \"We're on the moon\", you're on the moon!",
      "Keep it simple. Help your partner look good.",
      "Mistakes are fine. They often make the best moments."] },
    { id: "groups", emoji: "👥", title: "Join a drama group or youth theatre", points: [
      "Many towns have drama clubs, youth theatres or amateur theatre groups. Some are free or low cost.",
      "Ask at school, college, the library or a community centre.",
      "With a trusted adult, search online for \"youth theatre near me\" or \"amateur drama near me\".",
      "It's a great way to make friends too. 💛",
      "Try the Drama Games Circle in this app (an example circle)."] },
    { id: "courses", emoji: "🎓", title: "Courses and training", points: [
      "Many colleges run Performing Arts courses, often at Level 1, 2 or 3.",
      "Some youth theatres run short courses or summer projects.",
      "Later, some people study acting at drama school or university. Not everyone does. Lots of actors start in local groups.",
      "Ask a careers adviser what's near you. Check what you need to get in, and any costs."] },
    { id: "auditions", emoji: "🎤", title: "Auditions", points: [
      "An audition is a short try-out for a part.",
      "You may be asked for a monologue: a short speech by one character, about 1 to 2 minutes.",
      "Pick a speech by a character close to your age.",
      "Learn it really well. Practise in front of a friend or family.",
      "Arrive early. It's okay to feel nervous. Breathe slowly.",
      "If you don't get the part, that's normal. Every actor hears \"no\" a lot. Keep going."] },
    { id: "showreel", emoji: "🎬", title: "Headshots and showreels", points: [
      "A headshot is a clear photo of your face that looks like you now. Plain background, natural look.",
      "A showreel is a short video of your acting: 1 to 2 minutes, best bit first, clear sound.",
      "You don't need these to start. Local groups don't ask for them.",
      "Under 18? A parent or carer should help, and decide where any photos go.",
      "Never send photos to strangers who message you."] },
    { id: "agents", emoji: "💼", title: "Agents and paid work", points: [
      "An agent helps actors find paid work. A real agent takes a share of your pay only when you get paid work.",
      "Never pay a fee just to join an agency.",
      "Still at school? Most paid acting work needs a child performance licence from your local council. The people making the show apply for it.",
      "Paid work is a long-term goal. Building skills and having fun comes first."] },
    { id: "safe", emoji: "🛡️", warn: true, title: "Stay safe: spot casting scams", points: [
      "NEVER pay upfront to be in a show, a film or an audition.",
      "Real castings don't ask for bank details or a \"registration fee\".",
      "Be careful of \"You're perfect! Just pay for photos and a course first.\"",
      "Auditions should be in a proper place, like a theatre, studio, school or college. Never a private home or a hotel room.",
      "Under 18? Always take a parent or carer.",
      "Never send photos or personal details to someone online you don't know.",
      "Not sure? Ask a trusted adult before you reply. If something felt wrong, tell someone."] },
    { id: "care", emoji: "💛", title: "Look after yourself", points: [
      "Go at your own pace. Acting should be fun.",
      "Watch plays, films and TV. Notice what the actors do with their face, voice and body.",
      "A \"no\" is about the part, not about you as a person.",
      "Feeling low? Use the \"Need help now?\" button at the top."] },
  ];

  const ACT_NUDGES = [
    "Do a 2-minute warm-up: shake out your arms and legs.",
    "Say \"Red lorry, yellow lorry\" 3 times, slowly then fast.",
    "Read one page of a play or story out loud.",
    "Say \"I can't believe it\" three ways: happy, sad, then scared.",
    "Watch one scene from a film or TV show. What does the actor do with their face?",
    "Learn 2 lines of a scene by heart.",
    "Hum for 30 seconds to warm up your voice.",
    "Stand tall. Breathe in for 4, out for 6. Do it 5 times.",
    "Play \"Yes, and...\" with someone at home.",
    "Walk across the room as a different character: tired, proud, then sneaky.",
    "With a trusted adult, look up a drama group near you.",
    "Tell someone in your circle what you're practising.",
    "Practise one scene in the \"Practise lines\" tool.",
    "Tell a short story using only your face and hands. No words.",
  ];

  // Original short practice scenes (invented characters).
  const SCENES = [
    { id: "club", title: "First day at drama club", about: "Two people meet at a new club.", roles: ["Finn", "Dot"], lines: [
      ["Finn", "Hi! Are you here for drama club?"],
      ["Dot", "Yes. I'm a bit nervous, to be honest."],
      ["Finn", "I was too, on my first day. Want to sit with me?"],
      ["Dot", "Yes please. What do we do here?"],
      ["Finn", "We play some games, then we read a short scene."],
      ["Dot", "What if I forget my words?"],
      ["Finn", "Then we laugh and try again. Everyone does it."],
      ["Dot", "Okay. I think I can do that."]] },
    { id: "key", title: "The lost key", about: "A funny scene at a front door.", roles: ["Mo", "Bea"], lines: [
      ["Mo", "Have you seen my key? I can't get in!"],
      ["Bea", "Did you check your coat pocket?"],
      ["Mo", "Twice! It's not there."],
      ["Bea", "What about your shoe? You hid it there last week."],
      ["Mo", "Why would I put it in my... oh. Here it is."],
      ["Bea", "Every single time! Come on, let's go in."]] },
  ];

  // ---------- Saved state ----------
  const fresh = () => ({ me: null, tab: "home", joined: [], buddy: null, days: {}, checkins: {}, sent: [], posts: {}, reports: [], blocked: [], act: { steps: {}, days: {}, best: {} } });
  let state;
  try { state = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { state = fresh(); }
  state.act = Object.assign({ steps: {}, days: {}, best: {} }, state.act || {});
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked: app still works this session */ } };

  // Not saved: what is open right now
  const freshUi = () => ({ circle: null, filter: "all", flash: "", nickErr: "", editing: false, sheet: null, actView: null, prac: null });
  let ui = freshUi();

  // ---------- Helpers ----------
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const today = () => dayKey(new Date());
  const dayNum = (d) => Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5);
  const circleById = (id) => CIRCLES.find((c) => c.id === id);
  const isBlocked = (id) => state.blocked.includes(id);
  const nameOf = (id) => (PEOPLE[id] ? PEOPLE[id].nick : id);
  const isSupporter = () => state.me && state.me.role === "supporter";

  // ---------- Rules (kept as plain functions so they are easy to test) ----------
  function checkNick(raw) {
    const s = String(raw || "").trim();
    if (s.length < 2) return "Please use at least 2 letters.";
    if (s.length > 16) return "Please keep it to 16 letters or fewer.";
    if (/@/.test(s) || /https?:|www\.|\.(com|co|uk|net|org|io|me|app)\b/i.test(s)) return "That looks like an email or website. Please use a nickname only.";
    if (s.replace(/\D/g, "").length >= 5) return "That looks like a phone number. Please use a nickname only.";
    if (/\b(snap|snapchat|insta|instagram|tiktok|discord|whatsapp|telegram|kik)\b/i.test(s)) return "Please don't add app names or usernames. A nickname only.";
    if (!/^[\p{L}\p{N} '_-]+$/u.test(s)) return "Please use letters, numbers and spaces only.";
    return "";
  }

  const seatsTaken = (c) => c.members.length + (state.joined.includes(c.id) ? 1 : 0);

  function canJoin(c) {
    if (isSupporter()) return { ok: false, why: "Circles are for young people. " + ADULT_RULE };
    if (state.joined.includes(c.id)) return { ok: false, why: "You're already in this circle." };
    if (seatsTaken(c) >= MAX_SEATS) return { ok: false, why: "Sorry, " + c.name + " is full (" + MAX_SEATS + " of " + MAX_SEATS + "). Circles stay small on purpose. Try another one." };
    return { ok: true };
  }

  // Private messages and buddy pairs: never between an adult and a young person.
  function adultChildPair(otherId) {
    const other = PEOPLE[otherId];
    if (!state.me || !other) return false;
    return state.me.role !== other.role;
  }
  const sharesCircle = (id) => state.joined.some((cid) => circleById(cid).members.includes(id));

  function canPrivate(otherId) {
    if (adultChildPair(otherId)) return { ok: false, why: ADULT_RULE };
    if (isSupporter()) return { ok: false, why: ADULT_RULE };
    if (isBlocked(otherId)) return { ok: false, why: "You blocked this person." };
    if (!sharesCircle(otherId)) return { ok: false, why: "You can only message people in circles you've joined." };
    return { ok: true };
  }

  function canPair(otherId) {
    if (isSupporter() || adultChildPair(otherId)) return { ok: false, why: "Supporters can't be buddies with young people. " + ADULT_RULE };
    return canPrivate(otherId);
  }

  function canPost(c) {
    if (isSupporter()) return c.leadPresent ? { ok: true } : { ok: false, why: "No safeguarding lead is in this circle right now, so adults can't post. " + ADULT_RULE };
    if (!state.joined.includes(c.id)) return { ok: false, why: "Join this circle first to post." };
    return { ok: true };
  }

  // ---------- Feedback ----------
  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = ""; clearTimeout(toastT);
    requestAnimationFrame(() => { t.textContent = msg; });
    toastT = setTimeout(() => { t.textContent = ""; }, 4000);
  }
  function flash(msg) { ui.flash = msg; render(); const f = $("#flash"); if (f) f.scrollIntoView({ block: "nearest" }); }

  // ---------- Nudge ----------
  function todayNudge() {
    const d = state.days[today()] || {};
    const i = (dayNum(new Date()) + (d.shift || 0)) % NUDGES.length;
    return { text: NUDGES[(i + NUDGES.length) % NUDGES.length], done: !!d.done };
  }
  const daysReached = () => Object.values(state.days).filter((d) => d.done).length;
  function actNudge() {
    const d = state.act.days[today()] || {};
    const i = (dayNum(new Date()) + 5 + (d.shift || 0)) % ACT_NUDGES.length;
    return { text: ACT_NUDGES[(i + ACT_NUDGES.length) % ACT_NUDGES.length], done: !!d.done };
  }
  const stepsDone = () => GUIDE.filter((g) => state.act.steps[g.id]).length;
  const sceneById = (id) => SCENES.find((s) => s.id === id);
  // Hint = first letter of each word, the rest hidden: "Yes please" -> "Y__ p_____"
  const hintOf = (s) => s.replace(/[\p{L}\p{N}']+/gu, (w) => w[0] + "_".repeat(w.length - 1));

  // ---------- Screens ----------
  const flashHtml = () => ui.flash ? `<div class="notice rule" id="flash" role="alert"><strong>✋ Hold on.</strong> ${esc(ui.flash)}</div>` : "";

  function nickForm(isEdit) {
    const me = state.me || {};
    return `<form id="nickForm" class="card" novalidate>
      <div>
        <label for="nick">Your nickname</label>
        <p class="small muted" id="nickHelp" style="margin-bottom:8px">Not your real name. No phone numbers, emails or usernames.</p>
        <input type="text" id="nick" autocomplete="off" maxlength="30" value="${esc(me.nick || "")}" aria-describedby="nickHelp nickErr" ${ui.nickErr ? 'aria-invalid="true"' : ""}>
        <p class="err" id="nickErr" role="alert">${esc(ui.nickErr)}</p>
      </div>
      <fieldset style="margin-top:16px">
        <legend>Who are you?</legend>
        <label class="choice"><input type="radio" name="role" value="young" ${me.role !== "supporter" ? "checked" : ""}> <span>A young person</span></label>
        <label class="choice"><input type="radio" name="role" value="supporter" ${me.role === "supporter" ? "checked" : ""}> <span>A supporter (an adult helper)</span></label>
      </fieldset>
      <div class="row" style="margin-top:18px">
        <button class="btn wide" type="submit" id="startBtn">${isEdit ? "Save" : "Start"}</button>
        ${isEdit ? '<button class="btn quiet wide" type="button" data-act="cancelEdit">Cancel</button>' : ""}
      </div>
    </form>`;
  }

  function screenWelcome() {
    return `<section class="card soft">
        <h2>Feel less lonely. Learn to act.</h2>
        <p><strong>⭕ Circles:</strong> find a small group of 3 to 5 people who like the same things as you. Get a tiny nudge each day to reach out. Check in with a buddy.</p>
        <p><strong>🎭 Acting:</strong> a step-by-step guide to acting and becoming an actor, a daily acting nudge, and a tool to practise lines.</p>
        <p><strong>No AI friend here.</strong> This app helps you meet real people. It's for everyone.</p>
      </section>
      ${nickForm(false)}
      <p class="small muted">Demo: everything stays on this phone. The circles and people are made up.</p>`;
  }

  function screenHome() {
    const n = todayNudge();
    const start = new Date(); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const labels = ["M", "T", "W", "T", "F", "S", "S"];
    let week = "";
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const k = dayKey(d), on = state.days[k] && state.days[k].done;
      week += `<span class="${on ? "on" : ""} ${k === today() ? "today" : ""}"><i></i>${labels[i]}<span class="sr">${on ? " reached out" : ""}</span></span>`;
    }
    const total = daysReached();
    const buddyCard = isSupporter()
      ? `<section class="card"><h3>You're a supporter</h3><p>You can post friendly messages in group circles that have a safeguarding lead.</p><button class="btn ghost" data-go="circles">See circles</button></section>`
      : !state.joined.length
        ? `<section class="card"><h3>Find your circle</h3><p>Pick a small group around something you like.</p><button class="btn" data-go="circles">Browse circles</button></section>`
        : state.buddy
          ? `<section class="card"><h3>Your buddy: ${esc(nameOf(state.buddy))}</h3><p>${state.checkins[today()] ? "You've checked in today. 💛" : "How are you today? Let your buddy know."}</p><button class="btn ghost" data-go="buddy">Go to buddy</button></section>`
          : `<section class="card"><h3>Pick a buddy</h3><p>Someone from your circle to check in with each day.</p><button class="btn" data-go="buddy">Pick a buddy</button></section>`;
    const sd = stepsDone();
    return `<h2>Hi, ${esc(state.me.nick)} 👋</h2>
      <section class="card" aria-labelledby="pickH">
        <h3 id="pickH">Pick an option</h3>
        <div class="options">
          <button class="option" data-go="circles" id="optLonely"><span class="opt-emoji" aria-hidden="true">⭕</span><span><strong>Feel less lonely</strong><span class="small muted">Small circles of real people</span></span></button>
          <button class="option" data-go="acting" id="optActing"><span class="opt-emoji" aria-hidden="true">🎭</span><span><strong>Acting help</strong><span class="small muted">${sd ? `Guide: ${sd} of ${GUIDE.length} steps done` : "The full guide to acting"}</span></span></button>
        </div>
      </section>
      <section class="card ${n.done ? "calm pop" : ""}" aria-labelledby="nudgeH">
        <h3 id="nudgeH">Today's tiny nudge</h3>
        <p class="nudge-text" id="nudgeText">${esc(n.text)}</p>
        ${n.done
          ? `<p id="nudgeDone"><strong>Nice one. That's a real connection.</strong></p><button class="linkish" data-act="undoNudge">Oops, not done yet</button>`
          : `<div class="row"><button class="btn calm" data-act="doneNudge" id="doneBtn">✓ I did it</button><button class="btn quiet" data-act="swapNudge" id="swapBtn">Show me a different one</button></div>`}
      </section>
      <section class="card" aria-labelledby="weekH">
        <h3 id="weekH">This week</h3>
        <div class="week">${week}</div>
        <p style="margin-top:10px" id="streak">${total ? `You've reached out on <strong>${total}</strong> ${total === 1 ? "day" : "days"}.` : "Your first one is the hardest. You've got this."}</p>
        <p class="small muted">No pressure. Missed days don't count against you. Any day is a fresh start.</p>
      </section>
      ${buddyCard}
      <p class="small muted">No AI chat here, just real people. Demo: everything stays on this phone.</p>`;
  }

  function seatsHtml(c) {
    const t = seatsTaken(c);
    let s = ""; for (let i = 0; i < MAX_SEATS; i++) s += `<i class="${i < t ? "f" : ""}"></i>`;
    return `<div class="seats" aria-hidden="true">${s}</div><span class="sr">${t} of ${MAX_SEATS} places taken.</span>`;
  }
  function seatBadge(c) {
    const t = seatsTaken(c);
    if (state.joined.includes(c.id)) return `<span class="badge ok">✓ You're in</span>`;
    if (t >= MAX_SEATS) return `<span class="badge full">Full</span>`;
    if (t < MIN_SEATS) return `<span class="badge">Needs ${MIN_SEATS - t} more to start</span>`;
    return `<span class="badge ok">${MAX_SEATS - t} ${MAX_SEATS - t === 1 ? "space" : "spaces"} left</span>`;
  }

  function screenCircles() {
    if (ui.circle) return screenCircle(circleById(ui.circle));
    const list = CIRCLES.filter((c) => !isBlocked(c.id) && (ui.filter === "all" || c.topic === ui.filter));
    const hidden = CIRCLES.filter((c) => isBlocked(c.id)).length;
    return `<h2>Circles</h2>
      ${flashHtml()}
      <p>Small groups of 3 to 5 people around one thing you like.</p>
      <div class="filters" role="group" aria-label="Show circles about">
        ${TOPICS.map(([id, label]) => `<button class="chip" data-act="filter" data-id="${id}" aria-pressed="${ui.filter === id}">${label}</button>`).join("")}
      </div>
      ${list.length ? list.map((c) => `<article class="card circle-card" data-circle="${c.id}">
          <div class="circle-emoji" aria-hidden="true">${c.emoji}</div>
          <div class="circle-body">
            <h3>${esc(c.name)}</h3>
            <p class="small muted">${esc(c.when)} <span class="tag">example</span></p>
            ${seatsHtml(c)} ${seatBadge(c)}
            <div style="margin-top:10px"><button class="btn ghost" data-act="open" data-id="${c.id}" aria-label="Open ${esc(c.name)}">Open</button></div>
          </div>
        </article>`).join("")
        : `<div class="card empty"><span class="big" aria-hidden="true">🔍</span><p>No circles here right now.</p><button class="linkish" data-act="filter" data-id="all">Show all circles</button></div>`}
      ${hidden ? `<p class="small muted">${hidden} blocked ${hidden === 1 ? "circle is" : "circles are"} hidden. You can unblock in Me.</p>` : ""}
      <div class="notice"><strong>Safe by design:</strong> every circle meets at a public place, or online in a group call hosted by a trusted adult.</div>`;
  }

  function personRow(id, opts) {
    const p = PEOPLE[id];
    const lead = p.role === "supporter";
    return `<li data-person="${id}">
      <span class="avatar" aria-hidden="true">${esc(p.nick.replace("Lead ", "")[0])}</span>
      <span class="who"><strong>${esc(p.nick)}</strong> ${lead ? '<span class="badge lead">Safeguarding lead</span>' : ""}${opts && opts.buddy ? ' <span class="badge ok">Your buddy</span>' : ""}</span>
      <span class="tools">
        ${opts && opts.pick ? `<button data-act="pick" data-id="${id}">Pick as buddy</button>` : ""}
        <button data-act="hi" data-id="${id}" ${canPrivate(id).ok ? "" : 'aria-disabled="true"'}>Say hi</button>
        <button data-act="report" data-type="person" data-id="${id}" aria-label="Report ${esc(p.nick)}">Report</button>
        <button data-act="block" data-id="${id}" aria-label="Block ${esc(p.nick)}">Block</button>
      </span>
    </li>`;
  }

  function screenCircle(c) {
    if (!c) { ui.circle = null; return screenCircles(); }
    const joined = state.joined.includes(c.id);
    const members = c.members.filter((id) => !isBlocked(id));
    const hiddenN = c.members.length - members.length;
    const posts = c.wall.map(([from, text]) => ({ from, text })).concat((state.posts[c.id] || []).map((t) => ({ from: "me", text: t })))
      .filter((p) => p.from === "me" || !isBlocked(p.from));
    return `<button class="linkish" data-act="back">← All circles</button>
      ${flashHtml()}
      <section class="card">
        <div class="row"><span class="circle-emoji" aria-hidden="true">${c.emoji}</span><h2 style="margin:0" id="circleName">${esc(c.name)}</h2></div>
        <p style="margin-top:10px">${esc(c.about)}</p>
        <p><strong>When:</strong> ${esc(c.when)}<br><strong>Where:</strong> ${esc(c.where)}</p>
        <p class="small muted">Example circle, made up for this demo. Time and place are not real.</p>
        ${seatsHtml(c)} ${seatBadge(c)}
        <div class="row" style="margin-top:14px">
          ${joined ? `<button class="btn quiet" data-act="leave" data-id="${c.id}" id="leaveBtn">Leave circle</button>`
                   : `<button class="btn" data-act="join" data-id="${c.id}" id="joinBtn">Join circle</button>`}
        </div>
      </section>
      <section class="card" aria-labelledby="whoH">
        <h3 id="whoH">Who's in it</h3>
        <ul class="people">
          ${isBlocked(c.lead) ? "" : personRow(c.lead)}
          ${joined ? `<li><span class="avatar" aria-hidden="true">${esc(state.me.nick[0])}</span><span class="who"><strong>${esc(state.me.nick)}</strong> (you)</span></li>` : ""}
          ${members.map((id) => personRow(id, { buddy: state.buddy === id })).join("")}
        </ul>
        ${hiddenN ? `<p class="small muted">${hiddenN} blocked ${hiddenN === 1 ? "person is" : "people are"} hidden.</p>` : ""}
        <p class="small muted" style="margin-top:8px">${c.leadPresent ? "A safeguarding lead is in this circle." : "The safeguarding lead is away this week. Adults can't post until they're back."}</p>
      </section>
      <section class="card" aria-labelledby="wallH">
        <h3 id="wallH">Group messages</h3>
        <ul class="wall" id="wall">${posts.map((p) => `<li><b>${p.from === "me" ? "You" : esc(nameOf(p.from))}</b>${esc(p.text)}</li>`).join("") || "<li>No messages yet. Say hi!</li>"}</ul>
        <button class="btn ghost" style="margin-top:12px" data-act="post" data-id="${c.id}" id="postBtn">Post a friendly message</button>
      </section>
      <div class="notice rule">${esc(ADULT_RULE)}</div>
      <div class="row">
        <button class="btn quiet" data-act="report" data-type="circle" data-id="${c.id}">Report this circle</button>
        <button class="btn quiet" data-act="block" data-id="${c.id}">Block this circle</button>
      </div>`;
  }

  function screenBuddy() {
    if (isSupporter()) {
      return `<h2>Buddy</h2>
        <section class="card warn" id="supporterRule"><h3>Supporters don't have buddies</h3><p>${esc(ADULT_RULE)}</p><p>Buddies are always two young people from the same circle.</p></section>
        <button class="btn ghost" data-go="circles">See circles</button>`;
    }
    if (!state.buddy) {
      const ids = [...new Set(state.joined.flatMap((cid) => circleById(cid).members))].filter((id) => !isBlocked(id));
      if (!state.joined.length) {
        return `<h2>Buddy</h2><div class="card empty"><span class="big" aria-hidden="true">🤝</span><p>Join a circle first. Then you can pick a buddy from it.</p><button class="btn" data-go="circles">Browse circles</button></div>`;
      }
      return `<h2>Pick a buddy</h2>
        ${flashHtml()}
        <p>A buddy is someone from your circle you check in with each day. Just a tap. No typing.</p>
        <section class="card"><ul class="people" id="buddyChoices">${ids.map((id) => personRow(id, { pick: true })).join("") || "<li>Everyone here is blocked.</li>"}</ul></section>
        <p class="small muted">Leads are adults, so they can't be buddies.</p>`;
    }
    const b = state.buddy, mine = state.checkins[today()];
    const sent = state.sent.filter((m) => m.to === b).slice(-5).reverse();
    return `<h2>Buddy</h2>
      ${flashHtml()}
      <section class="card">
        <ul class="people">${personRow(b, { buddy: true })}</ul>
      </section>
      <section class="card" aria-labelledby="checkH">
        <h3 id="checkH">How are you today?</h3>
        <div class="chips" role="group" aria-labelledby="checkH">
          ${CHECKINS.map(([id, emo, label]) => `<button class="chip" data-act="checkin" data-id="${id}" aria-pressed="${mine === id}"><span aria-hidden="true">${emo}</span> ${label}</button>`).join("")}
        </div>
        ${mine === "ok" ? `<p style="margin-top:12px" id="checkMsg">Great. ${esc(nameOf(b))} will see you're okay.</p>` : ""}
        ${mine === "meh" ? `<p style="margin-top:12px" id="checkMsg">Thanks for being honest. ${esc(nameOf(b))} will get a nudge to say hi.</p>` : ""}
        ${mine === "chat" ? `<div class="card warn" style="margin-top:12px" id="checkMsg"><p><strong>Thanks for saying.</strong> ${esc(nameOf(b))} will get a nudge to check on you.</p><p>If it feels big, talk to a trusted adult, or call Childline free on <a href="tel:08001111">0800 1111</a>.</p><button class="btn" data-act="help" style="margin-top:10px">Need help now?</button></div>` : ""}
      </section>
      <section class="card" aria-labelledby="sendH">
        <h3 id="sendH">Friendly messages</h3>
        <button class="btn ghost" data-act="hi" data-id="${b}" id="sendBuddy">Send a friendly message</button>
        <ul class="wall" style="margin-top:12px" id="sentList">${sent.map((m) => `<li><b>You sent</b>${esc(m.text)}</li>`).join("")}</ul>
      </section>
      <p class="small muted">Demo: messages and check-ins stay on this phone. In the shared version your buddy would see them.</p>
      <button class="linkish" data-act="unbuddy">Stop being buddies</button>`;
  }

  // ---------- Acting screens ----------
  function screenActing() {
    if (ui.actView === "guide") return screenGuide();
    if (ui.actView === "practice") return screenPractice();
    const n = actNudge(), sd = stepsDone();
    return `<h2>Acting 🎭</h2>
      <p>Help with acting and becoming an actor. Go at your own pace.</p>
      <section class="card ${n.done ? "calm pop" : ""}" aria-labelledby="actNudgeH">
        <h3 id="actNudgeH">Today's acting nudge</h3>
        <p class="nudge-text" id="actNudgeText">${esc(n.text)}</p>
        ${n.done
          ? `<p id="actNudgeDone"><strong>Brilliant. Every bit of practice counts.</strong></p><button class="linkish" data-act="actUndo">Oops, not done yet</button>`
          : `<div class="row"><button class="btn calm" data-act="actDone" id="actDoneBtn">✓ I did it</button><button class="btn quiet" data-act="actSwap" id="actSwapBtn">Show me a different one</button></div>`}
      </section>
      <div class="options">
        <button class="option" data-act="actView" data-id="guide" id="openGuide"><span class="opt-emoji" aria-hidden="true">📖</span><span><strong>The full guide to acting</strong><span class="small muted" id="guideSummary">${sd} of ${GUIDE.length} steps done</span></span></button>
        <button class="option" data-act="actView" data-id="practice" id="openPractice"><span class="opt-emoji" aria-hidden="true">🧠</span><span><strong>Practise lines</strong><span class="small muted">Learn a short scene, line by line</span></span></button>
        <button class="option" data-act="openActCircle" id="openActCircle"><span class="opt-emoji" aria-hidden="true">👥</span><span><strong>Drama Games Circle</strong><span class="small muted">Act with a small, safe group</span></span></button>
      </div>
      <div class="notice warn-note"><strong>🛡️ Stay safe:</strong> never pay upfront for an audition, casting or agent. Real ones don't ask for money.</div>`;
  }

  function guideProgressHtml() {
    const sd = stepsDone(), pct = Math.round((sd / GUIDE.length) * 100);
    return `<p id="guideCount"><strong>${sd} of ${GUIDE.length}</strong> steps done${sd === GUIDE.length ? " 🎉 You've done the whole guide!" : ""}</p>
      <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>`;
  }

  function screenGuide() {
    return `<button class="linkish" data-act="actView" data-id="">← Acting</button>
      <h2>The full guide to acting</h2>
      <p>Tap a step to open it. Tick it when you've tried it. Your ticks are saved on this phone.</p>
      <section class="card" id="guideProgress">${guideProgressHtml()}</section>
      <div class="guide">
        ${GUIDE.map((g, i) => {
          const done = !!state.act.steps[g.id];
          return `<details class="step ${g.warn ? "warn" : ""} ${done ? "done" : ""}" id="step-${g.id}">
            <summary><span class="step-n" aria-hidden="true">${done ? "✓" : i + 1}</span><span aria-hidden="true">${g.emoji}</span> <span class="step-t">${esc(g.title)}</span><span class="sr">${done ? " (done)" : ""}</span></summary>
            <ul>${g.points.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
            <label class="choice tick"><input type="checkbox" data-step="${g.id}" ${done ? "checked" : ""}> <span>I've tried this step</span></label>
          </details>`;
        }).join("")}
      </div>
      <p class="small muted">General beginner tips written for this app. It's not advice from a drama school or agent. For advice about you, ask a drama teacher, youth theatre or college careers adviser.</p>`;
  }

  function screenPractice() {
    const back = `<button class="linkish" data-act="actView" data-id="">← Acting</button>`;
    const p = ui.prac;
    if (!p) {
      return `${back}
        <h2>Practise lines</h2>
        <p>Pick a scene and a part. The app shows the line before yours (your cue). You say your line out loud, then check.</p>
        ${SCENES.map((s) => `<section class="card" data-scene="${s.id}">
            <h3>${esc(s.title)}</h3>
            <p class="small muted">${esc(s.about)} ${s.lines.length} lines.</p>
            <div class="row" style="margin-top:10px">
              ${s.roles.map((r) => {
                const best = state.act.best[s.id + ":" + r];
                return `<button class="btn ghost" data-act="pracStart" data-id="${s.id}" data-role="${esc(r)}">Be ${esc(r)}${best != null ? ` <span class="small">(best ${best}/${s.lines.filter((l) => l[0] === r).length})</span>` : ""}</button>`;
              }).join("")}
            </div>
          </section>`).join("")}
        <p class="small muted">Tip: read it with a friend or family member. Or say both parts yourself.</p>`;
    }
    const s = sceneById(p.scene), mine = s.lines.map((l, i) => i).filter((i) => s.lines[i][0] === p.role);
    if (p.k >= mine.length) {
      return `${back}
        <section class="card calm pop" id="pracDone">
          <h2>Scene done! 🎉</h2>
          <p>You got <strong>${p.got} of ${mine.length}</strong> lines right as ${esc(p.role)}.</p>
          <p>${p.got === mine.length ? "Every line. Amazing work." : "Good practice. Try again and it will get easier."}</p>
          <div class="row" style="margin-top:12px">
            <button class="btn" data-act="pracStart" data-id="${s.id}" data-role="${esc(p.role)}">Try again</button>
            <button class="btn ghost" data-act="pracStart" data-id="${s.id}" data-role="${esc(s.roles.find((r) => r !== p.role))}">Swap parts</button>
            <button class="btn quiet" data-act="pracQuit">Pick another scene</button>
          </div>
        </section>`;
    }
    const li = mine[p.k], cue = li > 0 ? s.lines[li - 1] : null, text = s.lines[li][1];
    return `${back}
      <h2>${esc(s.title)}</h2>
      <p class="muted">You are <strong>${esc(p.role)}</strong>. Line ${p.k + 1} of ${mine.length}.</p>
      <section class="card soft" id="pracCue">
        ${cue ? `<p class="small muted">${esc(cue[0])} says:</p><p class="cue">"${esc(cue[1])}"</p>` : `<p class="cue">You start the scene.</p>`}
      </section>
      <section class="card" aria-labelledby="yourLineH" id="pracLine">
        <h3 id="yourLineH">Your line</h3>
        ${p.shown
          ? `<p class="cue" id="lineText">"${esc(text)}"</p>
             <p>Did you say it right?</p>
             <div class="row" style="margin-top:10px"><button class="btn calm" data-act="pracMark" data-id="1" id="gotIt">✓ I got it</button><button class="btn quiet" data-act="pracMark" data-id="0" id="notYet">Not quite</button></div>`
          : `${p.hint ? `<p class="cue hint" id="hintText" aria-label="Hint: first letters">${esc(hintOf(text))}</p>` : `<p>Say your line out loud. Then check.</p>`}
             <div class="row" style="margin-top:10px">
               ${p.hint ? "" : `<button class="btn quiet" data-act="pracHint" id="hintBtn">Show a hint</button>`}
               <button class="btn" data-act="pracShow" id="showLine">Show my line</button>
             </div>`}
      </section>
      <button class="linkish" data-act="pracQuit">Stop and pick another scene</button>`;
  }

  function screenMe() {
    if (ui.editing) return `<h2>Change my details</h2>${nickForm(true)}`;
    const reports = state.reports.slice().reverse();
    return `<h2>Me</h2>
      <section class="card">
        <p><strong>Nickname:</strong> <span id="meNick">${esc(state.me.nick)}</span><br><strong>I'm:</strong> ${isSupporter() ? "a supporter (adult helper)" : "a young person"}</p>
        <button class="btn ghost" style="margin-top:10px" data-act="edit">Change</button>
      </section>
      <section class="card" aria-labelledby="rulesH">
        <h3 id="rulesH">Our safety rules</h3>
        <ul style="padding-left:20px">
          <li>Nicknames only. No real names, ages, phone numbers or emails.</li>
          <li>Messages are friendly picks. No typing, so no contact details.</li>
          <li>Circles meet in public places, or online in a group call hosted by a trusted adult.</li>
          <li>${esc(ADULT_RULE)}</li>
          <li>Report or block anyone, any time.</li>
          <li>Acting: never pay upfront for an audition, casting or agent.</li>
        </ul>
      </section>
      <section class="card" aria-labelledby="blockH">
        <h3 id="blockH">Blocked</h3>
        ${state.blocked.length ? `<ul class="people">${state.blocked.map((id) => `<li><span class="who">${esc(PEOPLE[id] ? PEOPLE[id].nick : (circleById(id) || {}).name || id)}</span><span class="tools"><button data-act="unblock" data-id="${id}">Unblock</button></span></li>`).join("")}</ul>` : `<p class="muted">Nobody blocked.</p>`}
      </section>
      <section class="card" aria-labelledby="repH">
        <h3 id="repH">My reports</h3>
        ${reports.length ? `<ul class="wall" id="reportList">${reports.map((r) => `<li><b>${esc(r.name)}</b>${esc(r.reason)}</li>`).join("")}</ul>` : `<p class="muted">No reports.</p>`}
        <p class="small muted" style="margin-top:8px">In the shared version, a trained moderator would see these. In this demo they stay on this phone.</p>
      </section>
      <section class="card soft">
        <h3>About this app</h3>
        <p><strong>No AI chat. No AI friend.</strong> Bridge Circles is a bridge to real people, with an acting option too.</p>
        <p>This is a demo on one phone. The circles and people are made up. A real launch needs moderators, DBS-checked leads and a safeguarding policy.</p>
      </section>
      <button class="btn quiet wide" data-act="wipe">Clear everything on this phone</button>`;
  }

  // ---------- Render ----------
  function render() {
    const scr = $("#screen");
    const tabs = $("#tabs");
    if (!state.me) { tabs.hidden = true; scr.innerHTML = screenWelcome(); return; }
    tabs.hidden = false;
    document.querySelectorAll(".tab").forEach((t) => { if (t.dataset.tab === state.tab) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current"); });
    scr.innerHTML = ({ home: screenHome, circles: screenCircles, acting: screenActing, buddy: screenBuddy, me: screenMe }[state.tab] || screenHome)();
  }

  function go(tab) {
    state.tab = tab; ui.flash = ""; ui.circle = null; ui.editing = false; ui.actView = null; ui.prac = null; save(); render();
    window.scrollTo(0, 0); $("#main").focus({ preventScroll: true });
  }

  // ---------- Sheets ----------
  function openSheet(id) { const d = $(id); if (!d.open) d.showModal(); }
  function closeSheets() { document.querySelectorAll("dialog[open]").forEach((d) => d.close()); }

  function openChips(mode) {
    ui.sheet = mode;
    const list = mode.kind === "group" ? CHIPS_GROUP : CHIPS_PRIVATE;
    $("#chipTitle").textContent = mode.kind === "group" ? "Post to " + circleById(mode.id).name : "Send to " + nameOf(mode.id);
    $("#chipList").innerHTML = list.map((t, i) => `<button class="chip" data-act="sendChip" data-i="${i}">${esc(t)}</button>`).join("");
    openSheet("#chipSheet");
  }

  function openReport(type, id) {
    ui.sheet = { kind: "report", type, id };
    const name = type === "circle" ? circleById(id).name : nameOf(id);
    $("#reportWhat").innerHTML = "You're reporting <strong>" + esc(name) + "</strong>.";
    $("#reportReasons").innerHTML = REASONS.map((r, i) => `<button class="chip" data-act="reportReason" data-i="${i}">${esc(r)}</button>`).join("");
    openSheet("#reportSheet");
  }

  // ---------- Actions ----------
  const actions = {
    doneNudge() { const k = today(); state.days[k] = Object.assign({}, state.days[k], { done: true }); save(); render(); toast("Nice one. 💛"); },
    undoNudge() { const k = today(); state.days[k] = Object.assign({}, state.days[k], { done: false }); save(); render(); },
    swapNudge() { const k = today(); const d = state.days[k] || {}; state.days[k] = Object.assign({}, d, { shift: (d.shift || 0) + 1 }); save(); render(); $("#swapBtn") && $("#swapBtn").focus(); },
    filter(el) { ui.filter = el.dataset.id; render(); },
    open(el) { ui.circle = el.dataset.id; ui.flash = ""; render(); window.scrollTo(0, 0); $("#main").focus({ preventScroll: true }); },
    back() { ui.circle = null; ui.flash = ""; render(); },
    join(el) {
      const c = circleById(el.dataset.id), r = canJoin(c);
      if (!r.ok) return flash(r.why);
      state.joined.push(c.id); ui.flash = ""; save(); render(); toast("You joined " + c.name + ". Welcome! 🌟");
    },
    leave(el) {
      const c = circleById(el.dataset.id);
      state.joined = state.joined.filter((id) => id !== c.id);
      if (state.buddy && !sharesCircle(state.buddy)) state.buddy = null;
      save(); render(); toast("You left " + c.name + ". You can come back any time.");
    },
    hi(el) {
      const r = canPrivate(el.dataset.id);
      if (!r.ok) return flash(r.why);
      ui.flash = ""; openChips({ kind: "private", id: el.dataset.id });
    },
    post(el) {
      const c = circleById(el.dataset.id), r = canPost(c);
      if (!r.ok) return flash(r.why);
      ui.flash = ""; openChips({ kind: "group", id: c.id });
    },
    sendChip(el) {
      const m = ui.sheet; if (!m) return;
      if (m.kind === "group") {
        const c = circleById(m.id); if (!canPost(c).ok) return;
        (state.posts[m.id] = state.posts[m.id] || []).push(CHIPS_GROUP[+el.dataset.i]);
      } else {
        if (!canPrivate(m.id).ok) return;
        state.sent.push({ to: m.id, text: CHIPS_PRIVATE[+el.dataset.i], at: Date.now() });
      }
      save(); closeSheets(); render(); toast("Sent. 💛");
    },
    pick(el) {
      const r = canPair(el.dataset.id);
      if (!r.ok) return flash(r.why);
      state.buddy = el.dataset.id; ui.flash = ""; save(); render(); toast(nameOf(state.buddy) + " is your buddy now. 🤝");
    },
    unbuddy() { state.buddy = null; save(); render(); toast("Okay. You can pick a new buddy any time."); },
    checkin(el) { state.checkins[today()] = el.dataset.id; save(); render(); if (el.dataset.id === "chat") toast("Thanks for telling us."); },
    report(el) { openReport(el.dataset.type, el.dataset.id); },
    reportReason(el) {
      const s = ui.sheet; if (!s || s.kind !== "report") return;
      const name = s.type === "circle" ? circleById(s.id).name : nameOf(s.id);
      state.reports.push({ type: s.type, id: s.id, name, reason: REASONS[+el.dataset.i], at: Date.now() });
      save(); closeSheets(); render(); toast("Report saved. Thank you for telling us. You can also block.");
    },
    block(el) {
      const id = el.dataset.id; if (isBlocked(id)) return;
      state.blocked.push(id);
      if (state.buddy === id) state.buddy = null;
      if (circleById(id)) { state.joined = state.joined.filter((c) => c !== id); if (state.buddy && !sharesCircle(state.buddy)) state.buddy = null; ui.circle = null; }
      const name = PEOPLE[id] ? PEOPLE[id].nick : circleById(id).name;
      save(); render(); toast("Blocked " + name + ". You won't see them. Undo in Me.");
    },
    unblock(el) { state.blocked = state.blocked.filter((x) => x !== el.dataset.id); save(); render(); toast("Unblocked."); },
    edit() { ui.editing = true; ui.nickErr = ""; render(); $("#nick").focus(); },
    cancelEdit() { ui.editing = false; ui.nickErr = ""; render(); },
    help() { openSheet("#helpSheet"); },
    wipe() {
      if (!confirm("Clear everything on this phone? This can't be undone.")) return;
      localStorage.removeItem(KEY); state = fresh(); ui = freshUi(); render();
    },
    // Acting
    actDone() { const k = today(); state.act.days[k] = Object.assign({}, state.act.days[k], { done: true }); save(); render(); toast("Brilliant. 🎭"); },
    actUndo() { const k = today(); state.act.days[k] = Object.assign({}, state.act.days[k], { done: false }); save(); render(); },
    actSwap() { const k = today(); const d = state.act.days[k] || {}; state.act.days[k] = Object.assign({}, d, { shift: (d.shift || 0) + 1 }); save(); render(); $("#actSwapBtn") && $("#actSwapBtn").focus(); },
    actView(el) { ui.actView = el.dataset.id || null; ui.prac = null; render(); window.scrollTo(0, 0); $("#main").focus({ preventScroll: true }); },
    openActCircle() { go("circles"); ui.circle = "acting"; render(); },
    pracStart(el) { ui.prac = { scene: el.dataset.id, role: el.dataset.role, k: 0, got: 0, shown: false, hint: false }; render(); window.scrollTo(0, 0); },
    pracHint() { ui.prac.hint = true; render(); $("#showLine") && $("#showLine").focus(); },
    pracShow() { ui.prac.shown = true; render(); $("#gotIt") && $("#gotIt").focus(); },
    pracMark(el) {
      const p = ui.prac; if (!p) return;
      if (el.dataset.id === "1") p.got++;
      p.k++; p.shown = false; p.hint = false;
      const s = sceneById(p.scene), total = s.lines.filter((l) => l[0] === p.role).length;
      if (p.k >= total) {
        const key = p.scene + ":" + p.role;
        state.act.best[key] = Math.max(state.act.best[key] || 0, p.got); save();
      }
      render();
      const f = $("#showLine") || $("#pracDone .btn"); if (f) f.focus();
    },
    pracQuit() { ui.prac = null; render(); },
  };

  // Guide ticks: update in place so open steps stay open
  document.addEventListener("change", (e) => {
    const box = e.target.closest("input[data-step]"); if (!box) return;
    const id = box.dataset.step;
    if (box.checked) state.act.steps[id] = Date.now(); else delete state.act.steps[id];
    save();
    const d = $("#step-" + id); d.classList.toggle("done", box.checked);
    d.querySelector(".step-n").textContent = box.checked ? "✓" : GUIDE.findIndex((g) => g.id === id) + 1;
    d.querySelector("summary .sr").textContent = box.checked ? " (done)" : "";
    $("#guideProgress").innerHTML = guideProgressHtml();
    if (box.checked) toast(stepsDone() === GUIDE.length ? "You've done the whole guide! 🎉" : "Step ticked. " + stepsDone() + " of " + GUIDE.length + ".");
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) { closeSheets(); return; }
    const g = e.target.closest("[data-go]"); if (g) { go(g.dataset.go); return; }
    const t = e.target.closest(".tab"); if (t) { go(t.dataset.tab); return; }
    const a = e.target.closest("[data-act]");
    if (a && actions[a.dataset.act]) { e.preventDefault(); actions[a.dataset.act](a); }
  });
  // Tap on the dark backdrop closes a sheet
  document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));
  $("#helpBtn").addEventListener("click", () => openSheet("#helpSheet"));

  document.addEventListener("submit", (e) => {
    if (e.target.id !== "nickForm") return;
    e.preventDefault();
    const nick = $("#nick").value.trim(), err = checkNick(nick);
    const role = (document.querySelector('input[name="role"]:checked') || {}).value || "young";
    if (err) { ui.nickErr = err; render(); $("#nick").value = nick; document.querySelector('input[name="role"][value="' + role + '"]').checked = true; $("#nick").focus(); return; }
    const wasEdit = !!state.me, roleChanged = state.me && state.me.role !== role;
    state.me = { nick, role }; ui.nickErr = ""; ui.editing = false;
    if (role === "supporter" && (state.joined.length || state.buddy)) {
      state.joined = []; state.buddy = null;
      toast("Supporters don't join circles or have buddies, so those were cleared.");
    } else if (wasEdit) toast(roleChanged ? "Saved. Your role changed." : "Saved.");
    save(); render();
    if (!wasEdit) $("#main").focus();
  });

  // For tests (no secrets here, just the rule functions)
  window.BC = { checkNick, canJoin: (id) => canJoin(circleById(id)), canPair, canPrivate, canPost: (id) => canPost(circleById(id)), nudges: NUDGES.length, guide: GUIDE.length, actNudges: ACT_NUDGES.length, hintOf };

  render();
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { /* offline mode not available */ }));
  }
})();

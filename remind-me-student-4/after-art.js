/* Remind me AFTER: the sticker artwork. All drawn as inline SVG (no outside files, no brand logos).
   window.ART = list of stickers. window.artSVG(id, label) = the SVG text. node make-art.js turns each into art/<id>.png
   (those PNGs are used for the big picture in phone notifications). Add a sticker = add one line in ART. */
(function (root) {
  "use strict";
  const O = 'stroke="#3b2250" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';   // sticker outline
  const draw = {
    bag: `<path d="M44 46V38a16 16 0 0 1 32 0v8" fill="none" ${O}/>
      <path d="M26 46H94L100 104Q100 110 94 110H26Q20 110 20 104Z" fill="#ff5d8f" ${O}/>
      <path d="M22 62H98" stroke="#fff" stroke-width="5" opacity=".45" fill="none"/>
      <path d="M60 94C46 84 46 72 54 70C58 69 60 73 60 73C60 73 62 69 66 70C74 72 74 84 60 94Z" fill="#fff" ${O}/>`,
    moon: `<path d="M74 12A48 48 0 1 0 108 80A40 40 0 0 1 74 12Z" fill="#ffd84d" ${O}/>
      <circle cx="42" cy="70" r="6" fill="#f0b400" opacity=".7"/><circle cx="58" cy="90" r="4" fill="#f0b400" opacity=".7"/>
      <path d="M40 52Q46 48 52 52M62 56Q68 52 74 56" fill="none" ${O}/>
      <path d="M50 70Q56 76 62 70" fill="none" ${O}/>
      <path d="M92 20L104 20L92 32L104 32" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M108 8L114 8L108 14L114 14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    water: `<path d="M30 24H90L84 106Q83.5 112 78 112H42Q36.5 112 36 106Z" fill="#dff6ff" ${O}/>
      <path d="M33 54H87L84 106Q83.5 112 78 112H42Q36.5 112 36 106Z" fill="#4cc3ff" ${O}/>
      <path d="M33 54Q46 48 60 54T87 54" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>
      <circle cx="50" cy="78" r="4" fill="#fff" opacity=".8"/><circle cx="68" cy="90" r="3" fill="#fff" opacity=".8"/><circle cx="62" cy="68" r="2.5" fill="#fff" opacity=".8"/>
      <path d="M70 10L76 40" fill="none" stroke="#ff5d8f" stroke-width="7" stroke-linecap="round"/>
      <path d="M42 34L42 60" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
    pill: `<g transform="rotate(-38 60 60)">
      <rect x="14" y="40" width="92" height="40" rx="20" fill="#fff" ${O}/>
      <path d="M60 40H34A20 20 0 0 0 34 80H60Z" fill="#ff5d6c" ${O}/>
      <path d="M26 50H54" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/></g>
      <circle cx="94" cy="96" r="13" fill="#ffd84d" ${O}/><path d="M85 96H103" stroke="#3b2250" stroke-width="3" stroke-linecap="round"/>`,
    book: `<path d="M60 30Q40 18 12 24V98Q40 92 60 104Z" fill="#fff7d6" ${O}/>
      <path d="M60 30Q80 18 108 24V98Q80 92 60 104Z" fill="#fff" ${O}/>
      <path d="M20 40Q38 38 52 44M20 54Q38 52 52 58M20 68Q38 66 52 72M68 44Q82 38 100 40M68 58Q82 52 100 54M68 72Q82 66 100 68" fill="none" stroke="#9a86c9" stroke-width="3" stroke-linecap="round"/>
      <path d="M12 98Q40 92 60 104Q80 92 108 98V108Q80 102 60 114Q40 102 12 108Z" fill="#7c4dff" ${O}/>
      <path d="M90 22V50L97 44L104 50V24Z" fill="#ff5d8f" ${O}/>`,
    dog: `<ellipse cx="25" cy="58" rx="13" ry="26" transform="rotate(14 25 58)" fill="#8a5a2b" ${O}/>
      <ellipse cx="95" cy="58" rx="13" ry="26" transform="rotate(-14 95 58)" fill="#8a5a2b" ${O}/>
      <ellipse cx="60" cy="62" rx="35" ry="38" fill="#e8b26a" ${O}/>
      <ellipse cx="60" cy="78" rx="20" ry="16" fill="#fbe3c0" ${O}/>
      <circle cx="46" cy="54" r="5" fill="#3b2250"/><circle cx="74" cy="54" r="5" fill="#3b2250"/><circle cx="47.5" cy="52.5" r="1.7" fill="#fff"/><circle cx="75.5" cy="52.5" r="1.7" fill="#fff"/>
      <ellipse cx="60" cy="70" rx="8" ry="6" fill="#3b2250"/>
      <path d="M60 76V82M50 84Q60 94 70 84" fill="none" ${O}/>
      <path d="M55 88Q60 100 66 88Z" fill="#ff7a9a" ${O}/>`,
    phone: `<path d="M18 40Q10 60 18 80M102 40Q110 60 102 80M10 34Q-2 60 10 86M110 34Q122 60 110 86" fill="none" stroke="#ff9f1c" stroke-width="4" stroke-linecap="round"/>
      <rect x="34" y="8" width="52" height="104" rx="12" fill="#ff7ab8" ${O}/>
      <rect x="40" y="20" width="40" height="76" rx="5" fill="#fff7c2" ${O}/>
      <rect x="45" y="30" width="30" height="20" rx="7" fill="#7dd3fc" ${O}/><path d="M52 50L50 58L60 50Z" fill="#7dd3fc" ${O}/>
      <path d="M52 40H68" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <rect x="49" y="64" width="22" height="9" rx="4.5" fill="#ffd84d" ${O}/><circle cx="60" cy="104" r="3.5" fill="#fff" stroke="#3b2250" stroke-width="2"/>`,
    sun: `<g stroke="#ff9f1c" stroke-width="6" stroke-linecap="round"><path d="M60 6V20M60 100V114M6 60H20M100 60H114M22 22L32 32M88 88L98 98M98 22L88 32M32 88L22 98"/></g>
      <circle cx="60" cy="60" r="32" fill="#ffd23f" ${O}/>
      <circle cx="49" cy="55" r="4" fill="#3b2250"/><circle cx="71" cy="55" r="4" fill="#3b2250"/>
      <path d="M48 68Q60 80 72 68" fill="none" ${O}/><ellipse cx="42" cy="68" rx="5" ry="3.5" fill="#ff8fa3" opacity=".7"/><ellipse cx="78" cy="68" rx="5" ry="3.5" fill="#ff8fa3" opacity=".7"/>`,
    heart: `<path d="M60 108C16 78 8 48 24 30C38 15 56 22 60 38C64 22 82 15 96 30C112 48 104 78 60 108Z" fill="#ff4d7d" ${O}/>
      <path d="M28 44Q32 34 42 33" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>
      <circle cx="48" cy="58" r="3.5" fill="#3b2250"/><circle cx="72" cy="58" r="3.5" fill="#3b2250"/><path d="M52 70Q60 78 68 70" fill="none" ${O}/>`,
    star: `<path d="M60 8L74 42L111 45L83 69L92 105L60 86L28 105L37 69L9 45L46 42Z" fill="#ffd23f" ${O}/>
      <circle cx="50" cy="56" r="3.8" fill="#3b2250"/><circle cx="70" cy="56" r="3.8" fill="#3b2250"/><path d="M52 67Q60 75 68 67" fill="none" ${O}/>
      <path d="M44 34L50 28" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
    cake: `<rect x="18" y="66" width="84" height="40" rx="8" fill="#ff9ec4" ${O}/>
      <rect x="28" y="40" width="64" height="30" rx="8" fill="#ffd6e8" ${O}/>
      <path d="M28 52Q36 62 44 52Q52 62 60 52Q68 62 76 52Q84 62 92 52" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <path d="M18 84H102" stroke="#fff" stroke-width="4" opacity=".55"/>
      <path d="M45 40V22M60 40V18M75 40V22" stroke="#3b2250" stroke-width="3" stroke-linecap="round"/>
      <path d="M45 16Q41 10 45 6Q49 10 45 16ZM60 12Q56 6 60 2Q64 6 60 12ZM75 16Q71 10 75 6Q79 10 75 16Z" fill="#ff9f1c" stroke="#3b2250" stroke-width="2"/>`,
  };
  /* id, spoken name, the words a new reminder starts with, small emoji for the pop-up title */
  const ART = [
    { id: "choc", name: "Chocolate bar", title: "Go to the shop and get chocolate", emoji: "🍫" },
    { id: "bag", name: "Shopping bag", title: "Go shopping", emoji: "🛍️" },
    { id: "moon", name: "Sleepy moon", title: "Time to go to sleep", emoji: "🌙" },
    { id: "water", name: "Glass of water", title: "Drink some water", emoji: "💧" },
    { id: "pill", name: "Medicine", title: "Take my medicine", emoji: "💊" },
    { id: "book", name: "Book", title: "Read my book", emoji: "📖" },
    { id: "dog", name: "Dog", title: "Walk the dog", emoji: "🐶" },
    { id: "phone", name: "Phone", title: "Call my friend", emoji: "📱" },
    { id: "sun", name: "Sun", title: "Good morning!", emoji: "☀️" },
    { id: "heart", name: "Heart", title: "Do something kind", emoji: "💖" },
    { id: "star", name: "Star", title: "Do my best today", emoji: "⭐" },
    { id: "cake", name: "Cake", title: "Treat time", emoji: "🍰" },
  ];
  function artSVG(id, label, key) {   // key = a name for this spot on the page (keeps gradient ids unique + steady)
    const aria = label ? `role="img" aria-label="${label}"` : `aria-hidden="true" focusable="false"`;
    if (id === "choc" && root.chocSVG) return root.chocSVG(key || "x", label);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" ${aria}>${draw[id] || draw.star}</svg>`;
  }
  const api = { ART, artSVG, draw };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.ART = ART; root.artSVG = artSVG; }
})(this);

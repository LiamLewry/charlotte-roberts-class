// Gift ideas for the FIND screen of the AFTER page only (/after). The BEFORE page never loads this file.
// The old short list in ideas.js is kept ONLY so old saved lists and sent links still open (BEFORE still uses it, unchanged).
// Everything the Find screen SHOWS comes from the rows below (audited 2026-10-22: every row has to match its label).
//
// Row: [id, name, short line, q (the exact words searched in the shop), lowest £, highest £, shops (first = main button), age, not]
//   age: "" = good for anyone, "a" = adults only, "k" = made for children.
//   not: recipients who should NOT see it, e.g. "Nan Grandad". (Kids see "k" and "" rows; everyone else sees "a" and "".)
// Prices are TYPICAL UK prices, a guide by hand and NOT live. The shop shows today's price.
// To add an idea: add a row with a NEW id (never reuse or change old ids: sent links use them).
// Run `node link-check.js` after adding, so every shop link is tested.
(function () {
  const T = [
    { id: "football", label: "Football", icon: "⚽" },
    { id: "running", label: "Running", icon: "👟" },
    { id: "gym", label: "Gym & fitness", icon: "💪" },
    { id: "cosy", label: "Cosy & warm", icon: "🧣" },
    { id: "outdoor", label: "Outdoors", icon: "🥾" },
    { id: "kids", label: "For kids", icon: "🎈", kidsType: true },
    { id: "swim", label: "Swim & rackets", icon: "🏸" },
    { id: "bags", label: "Bags & bits", icon: "🎒" },
    { id: "toys", label: "Games & toys", icon: "🧸" },
    { id: "tech", label: "Music & gadgets", icon: "🎧" }
  ];
  const F = (cat, rows) => rows.map((r) => ({ id: r[0], name: r[1], line: r[2], cat, q: r[3], lo: r[4], hi: r[5], shops: r[6].split(" "), age: r[7] || "", not: r[8] || "" }));

  window.AFTER_FIND_TYPES = T;
  window.AFTER_FIND_IDEAS = [].concat(
    F("football", [
      ["f1", "Football", "A new ball for the park or the garden.", "football", 10, 30, "sd jd amazon jl"],
      ["fn1", "Football scarf", "Warm, and shows who they support.", "football scarf", 8, 20, "sd amazon"],
      ["f4", "Shin pads", "Small, useful, and they always go missing.", "shin pads", 5, 20, "sd jd amazon"],
      ["f2", "Football shirt", "Their team's shirt. Check the size first.", "football shirt", 35, 85, "sd jd amazon"],
      ["fn2", "Football annual", "Stats, stars and stories for fans.", "football annual", 7, 15, "waterstones amazon"],
      ["f3", "Goalkeeper gloves", "Grippy gloves for the keeper in the family.", "goalkeeper gloves", 10, 40, "sd jd amazon"],
      ["f6", "Pop-up goal", "A goal for the garden.", "pop up football goal", 20, 60, "sd amazon thetoyshop"],
      ["f5", "Football boots", "A big gift. Ask for their shoe size.", "football boots", 30, 120, "sd jd amazon"],
      ["fn3", "Table football", "A family favourite for the games room.", "table football", 25, 120, "amazon very thetoyshop"],
      ["fn4", "Football kit bag", "Boots in one side, kit in the other.", "football kit bag", 10, 30, "sd jd amazon"],
      ["fn5", "Football training cones", "Cones and markers for practice.", "football training cones", 8, 20, "sd amazon"],
      ["fn6", "Football gift", "Personalised mug, print or keyring.", "personalised football gift", 10, 40, "notonhs amazon"]
    ]),
    F("running", [
      ["r2", "Running socks", "Soft, padded socks. A good small gift.", "running socks", 5, 15, "sd jd amazon"],
      ["rn1", "Running ear warmers", "Keeps ears warm on cold mornings.", "running ear warmers", 5, 15, "sd amazon"],
      ["r3", "Running belt", "Holds a phone and keys on a run.", "running belt", 10, 25, "sd amazon"],
      ["r1", "Running trainers", "A proper pair for runners. Know the size.", "running trainers", 50, 140, "sd jd amazon", "a"],
      ["r4", "Hi-vis running vest", "Bright and safe for dark winter runs.", "hi vis running vest", 8, 25, "sd amazon go"],
      ["rn2", "Running tights", "Warm, stretchy legs for winter runs.", "running tights", 20, 50, "sd jd amazon", "a"],
      ["rn3", "Lightweight running jacket", "Shower-proof and packs small.", "running jacket", 25, 80, "sd jd amazon", "a"],
      ["rn4", "GPS running watch", "Tracks pace, distance and heart rate.", "gps running watch", 70, 300, "currys amazon jd", "a"],
      ["rn5", "Running head torch", "Light for dark winter evenings.", "running head torch", 12, 40, "go amazon sd"],
      ["rn6", "Massage ball", "Eases tight calves and feet after a run.", "massage ball", 5, 15, "sd amazon"],
      ["rn7", "Running book", "Training tips and inspiring stories.", "running book", 8, 20, "waterstones amazon"],
      ["rn8", "Kids' running trainers", "Light, flexible trainers for young runners.", "kids running trainers", 25, 50, "sd jd amazon", "k"]
    ]),
    F("gym", [
      ["g4", "Skipping rope", "Cheap, quick cardio anywhere.", "skipping rope", 4, 15, "sd amazon"],
      ["g3", "Resistance bands", "Home workouts, easy to pack.", "resistance bands", 6, 20, "sd amazon"],
      ["g8", "Gym towel", "Quick-dry towel for the gym bag.", "gym towel", 5, 15, "sd amazon"],
      ["g1", "Yoga mat", "Non-slip and cushioned.", "yoga mat", 12, 40, "sd jd amazon go"],
      ["g5", "Foam roller", "Eases tight muscles after training.", "foam roller", 12, 30, "sd amazon"],
      ["gn1", "Gym bag", "Room for kit, trainers and a towel.", "gym bag", 15, 50, "sd jd amazon gymshark"],
      ["g7", "Protein shaker bottle", "Mix a drink on the go.", "protein shaker", 4, 12, "sd amazon", "a"],
      ["g2", "Dumbbells", "A set for home. Check the weight.", "dumbbells", 20, 120, "sd amazon go", "a"],
      ["g6", "Kettlebell", "One weight, lots of exercises.", "kettlebell", 15, 50, "sd amazon go", "a", "Nan Grandad"],
      ["gn2", "Pull-up bar", "Fits in a doorway for home workouts.", "pull up bar", 15, 40, "sd amazon", "a", "Nan Grandad"],
      ["gn3", "Sweat-proof earbuds", "Music that stays put in a workout.", "sports earbuds", 15, 80, "currys amazon"],
      ["gn4", "Gym top", "Light, breathable and quick to dry.", "gym top", 12, 40, "sd jd gymshark amazon"]
    ]),
    F("cosy", [
      ["c8", "Fluffy bed socks", "Soft warm socks for chilly nights.", "fluffy bed socks", 4, 12, "sd jl very amazon"],
      ["cn1", "Hot water bottle with cover", "A knitted or fleece cover keeps it snug.", "hot water bottle with cover", 8, 22, "jl very amazon"],
      ["cn2", "Hot chocolate gift set", "Cocoa, marshmallows and a mug to wrap up in.", "hot chocolate gift set", 8, 25, "jl amazon notonhs"],
      ["cn3", "Sherpa fleece blanket", "Soft and warm for the sofa.", "sherpa fleece blanket", 15, 40, "jl very amazon"],
      ["cn4", "Scented candle", "A calm, cosy smell for a winter evening.", "scented candle", 8, 30, "jl amazon notonhs", "a"],
      ["c5", "Slippers", "Cosy feet on Christmas morning.", "slippers", 10, 40, "sd jl very amazon", "a"],
      ["cn5", "Fleece pyjamas", "Warm to wear all Christmas morning.", "fleece pyjamas", 15, 40, "sd jl very amazon", "a"],
      ["cn6", "Wearable hoodie blanket", "A giant soft hoodie to curl up in.", "wearable blanket hoodie", 20, 45, "amazon very"],
      ["cn7", "Dressing gown", "Fluffy and soft for lazy mornings.", "fluffy dressing gown", 25, 70, "jl very amazon", "a"],
      ["cn8", "Chunky knit throw", "A big, snuggly throw for the sofa.", "chunky knit throw", 25, 70, "jl very amazon", "a"],
      ["cn9", "Heated throw", "Plug in, warm up, relax.", "heated throw", 30, 80, "jl very currys amazon", "a", "Kids"],
      ["cn10", "Personalised mug", "A big mug with their name for tea or cocoa.", "personalised mug", 8, 18, "notonhs amazon"],
      ["ck1", "Kids' slippers", "Warm, grippy slippers for little feet.", "kids slippers", 8, 25, "sd jl very amazon", "k"],
      ["ck2", "Kids' fleece dressing gown", "Soft and cosy for after bath time.", "kids dressing gown", 12, 30, "jl very amazon", "k"],
      ["ck3", "Kids' fleece pyjamas", "Snug pyjamas for cold nights.", "kids fleece pyjamas", 10, 25, "sd jl very amazon", "k"],
      ["ck4", "Kids' hot water bottle", "A cuddly animal cover to hug.", "kids hot water bottle", 8, 18, "jl very amazon", "k"]
    ]),
    F("outdoor", [
      ["on1", "Hand warmers", "Pocket warmers for cold walks.", "hand warmers", 4, 12, "go amazon sd"],
      ["on2", "Beanie hat and gloves", "A warm set for winter walks.", "beanie hat gloves set", 6, 20, "sd go amazon"],
      ["o6", "Insulated water bottle", "Keeps drinks cold or hot all day.", "insulated water bottle", 8, 25, "go sd amazon jl"],
      ["on3", "Walking socks", "Padded socks for blister-free walks.", "walking socks", 6, 18, "go sd amazon"],
      ["o3", "Vacuum flask", "Keeps drinks hot on a day out.", "vacuum flask", 10, 35, "go sd jl amazon"],
      ["o4", "Head torch", "Hands-free light for dark evenings.", "head torch", 10, 35, "go amazon currys sd"],
      ["o5", "Folding camping chair", "A comfy seat for camping or matches.", "folding camping chair", 15, 50, "go amazon sd"],
      ["on4", "Picnic blanket", "Waterproof back, soft top.", "picnic blanket", 12, 35, "go amazon jl"],
      ["on5", "Binoculars", "For birds, hills and match days.", "binoculars", 20, 80, "go amazon currys", "a"],
      ["on6", "Daysack", "A comfy rucksack for day walks.", "walking rucksack", 20, 70, "go sd amazon", "a"],
      ["o2", "Waterproof jacket", "Keeps the rain out on wet days.", "waterproof jacket", 40, 150, "go sd amazon", "a"],
      ["o1", "Walking boots", "For hills, muddy paths and dog walks.", "walking boots", 45, 150, "go sd amazon", "a"],
      ["ok1", "Kids' binoculars", "Spot birds and animals on a walk.", "kids binoculars", 8, 25, "amazon thetoyshop go", "k"],
      ["ok2", "Kids' waterproof jacket", "Dry and bright for muddy walks.", "kids waterproof jacket", 15, 40, "go sd amazon", "k"],
      ["ok3", "Kids' wellies", "Splash in every puddle.", "kids wellies", 12, 30, "go sd amazon", "k"]
    ]),
    F("kids", [
      ["k5", "Swingball", "A classic garden game.", "swingball", 15, 35, "thetoyshop amazon sd"],
      ["kn1", "Kite", "A windy day out, made easy.", "kite", 5, 18, "thetoyshop amazon go"],
      ["k3", "Garden games set", "Fun for the whole family outside.", "garden games set", 12, 35, "thetoyshop amazon sd"],
      ["kn2", "Kids' wellies", "Splash in every puddle.", "kids wellies", 12, 30, "go sd amazon"],
      ["k4", "Kids' tracksuit", "Comfy and warm. Check the age size.", "kids tracksuit", 15, 40, "sd jd amazon"],
      ["kn3", "Roller skates", "Adjustable skates for beginners.", "kids roller skates", 20, 50, "sd amazon thetoyshop"],
      ["kn4", "Mini basketball hoop", "Hangs on the door or wall.", "mini basketball hoop", 10, 40, "sd amazon thetoyshop"],
      ["kn5", "Kids' explorer set", "Binoculars, torch and compass for adventures.", "kids explorer set", 10, 25, "thetoyshop amazon"],
      ["k1", "Scooter", "A big gift for younger kids.", "kids scooter", 25, 80, "sd thetoyshop amazon"],
      ["kn6", "Balance bike", "A first bike with no pedals.", "balance bike", 30, 90, "thetoyshop amazon halfords"],
      ["kn7", "Skateboard", "A starter board for older kids.", "kids skateboard", 20, 60, "sd amazon thetoyshop"],
      ["kn8", "Kids' puddle suit", "All-in-one waterproof for mud and rain.", "kids puddle suit", 15, 40, "go amazon jl"]
    ]),
    F("swim", [
      ["s1", "Swim goggles", "Clear goggles for the pool.", "swimming goggles", 5, 25, "sd jd amazon"],
      ["sn1", "Swim caps", "Keeps hair out of the way.", "swimming cap", 3, 10, "sd amazon"],
      ["sn2", "Microfibre swim towel", "Quick-dry and packs small.", "microfibre swim towel", 6, 20, "sd amazon go"],
      ["s5", "Table tennis bats", "Bats and balls for ping pong.", "table tennis bats", 8, 30, "sd amazon thetoyshop"],
      ["sn3", "Tennis balls", "A fresh tube for the park.", "tennis balls", 4, 12, "sd amazon"],
      ["s3", "Badminton set", "Two rackets and shuttles. Easy fun.", "badminton set", 12, 35, "sd amazon thetoyshop"],
      ["s2", "Swim bag", "Keeps wet kit away from dry clothes.", "swim bag", 8, 25, "sd jd amazon"],
      ["sn4", "Swimming costume or trunks", "Check the size before you buy.", "swimming costume", 10, 30, "sd jd jl amazon", "a"],
      ["s4", "Tennis racket", "For a new or keen player.", "tennis racket", 20, 100, "sd amazon", "a"],
      ["sn5", "Pickleball paddle set", "Easy to learn, great fun for all.", "pickleball set", 20, 50, "sd amazon", "a"],
      ["sn6", "Table tennis table", "A folding table for the garage or garden.", "table tennis table", 80, 250, "sd amazon very"],
      ["sk1", "Kids' tennis racket", "A light racket for little hands.", "kids tennis racket", 10, 30, "sd amazon", "k"],
      ["sk2", "Kids' hooded towel", "A cuddly towel for after the pool.", "kids hooded towel", 8, 20, "jl very amazon", "k"]
    ]),
    F("bags", [
      ["bn1", "Drawstring bag", "Light, simple bag for kit.", "drawstring bag", 3, 10, "sd jd amazon"],
      ["b4", "Cap", "A simple sporty cap.", "baseball cap", 8, 25, "sd jd amazon"],
      ["bn2", "Tote bag", "A strong everyday shopper.", "tote bag", 5, 20, "jl amazon notonhs"],
      ["b3", "Sliders", "Easy shoes for after sport.", "sliders", 8, 25, "sd jd amazon"],
      ["bn3", "Insulated lunch bag", "Keeps lunch cool all morning.", "insulated lunch bag", 8, 25, "jl amazon lakeland"],
      ["bn4", "Wash bag", "Tidy bag for the sink and the suitcase.", "wash bag", 8, 25, "jl amazon very"],
      ["bn5", "Bum bag", "Phone, keys and cards close at hand.", "bum bag", 8, 25, "sd jd amazon"],
      ["b2", "Holdall", "A bag for sports kit or a night away.", "holdall bag", 15, 50, "sd jd amazon jl"],
      ["b1", "Backpack", "For school, work or the gym.", "backpack", 20, 70, "sd jd jl amazon"],
      ["bn6", "Weekender bag", "For a weekend away.", "weekender bag", 30, 80, "jl very amazon", "a"],
      ["bn7", "Laptop bag", "Padded bag for a laptop.", "laptop bag", 20, 70, "jl very amazon", "a"],
      ["b5", "Sports watch", "Counts steps and time.", "sports watch", 30, 150, "sd jd currys amazon", "a"],
      ["bk1", "Kids' backpack", "A bright bag for school or trips.", "kids backpack", 10, 30, "sd jl amazon thetoyshop", "k"],
      ["bk2", "Pencil case", "Fun pencil case for school.", "pencil case", 3, 12, "jl amazon thetoyshop", "k"]
    ]),
    F("toys", [
      ["tn1", "Rubik's cube", "A classic puzzle in your pocket.", "rubik's cube", 5, 15, "thetoyshop amazon"],
      ["t5", "Family card game", "Small, quick, and great for travel.", "family card game", 5, 12, "thetoyshop amazon jl"],
      ["tn2", "Chess set", "A classic to learn together.", "chess set", 10, 40, "jl amazon thetoyshop"],
      ["t1", "Family board game", "Fun for the whole family on Christmas Day.", "family board game", 15, 40, "thetoyshop amazon jl"],
      ["tn3", "Family quiz game", "Bring on the Christmas quiz.", "family quiz game", 10, 25, "thetoyshop amazon jl"],
      ["t4", "Remote control car", "Zoom round the house or the park.", "remote control car", 15, 60, "thetoyshop amazon very"],
      ["t3", "LEGO set", "Pick one that fits their age.", "lego set", 15, 100, "thetoyshop amazon jl"],
      ["tn4", "1000-piece jigsaw", "A calm thing to do together.", "1000 piece jigsaw", 8, 25, "jl amazon thetoyshop", "a"],
      ["tn5", "Escape room game", "Solve the clues at the table.", "escape room game", 10, 25, "thetoyshop amazon jl", "a"],
      ["tn6", "Model kit", "Build and paint a detailed model.", "model kit", 15, 50, "hobbycraft amazon thetoyshop", "a"],
      ["tk1", "Nerf blaster", "Foam dart fun for the garden.", "nerf blaster", 8, 30, "thetoyshop amazon", "k"],
      ["tk2", "Play-Doh set", "Squish, roll and make.", "play doh set", 6, 20, "thetoyshop amazon jl", "k"],
      ["tk3", "Magnetic building tiles", "Click together shapes and towers.", "magnetic building tiles", 15, 60, "thetoyshop amazon", "k"],
      ["tk4", "Kids' science kit", "Safe experiments to try at home.", "kids science kit", 10, 30, "thetoyshop amazon jl", "k"],
      ["tk5", "Kids' jigsaw", "A big-piece puzzle for little hands.", "kids jigsaw puzzle", 5, 15, "thetoyshop amazon jl", "k"],
      ["t6", "Kids' art set", "Pens, paints and paper for drawing.", "kids art set", 8, 25, "hobbycraft thetoyshop amazon jl", "k"]
    ]),
    F("tech", [
      ["mn1", "Bluetooth tracker", "Find keys and bags.", "bluetooth tracker", 15, 35, "currys amazon jl"],
      ["m3", "Power bank", "Charges a phone when out and about.", "power bank", 12, 40, "currys amazon jl"],
      ["mn2", "Wireless charger", "Just put the phone down to charge.", "wireless charger", 12, 35, "currys amazon jl"],
      ["mn3", "LED strip lights", "Colourful glow for a bedroom or desk.", "led strip lights", 8, 25, "currys amazon very"],
      ["m2", "Bluetooth speaker", "Play music in any room.", "bluetooth speaker", 20, 100, "currys jl amazon"],
      ["mn4", "Smart speaker", "Ask for music, news and weather.", "smart speaker", 25, 100, "currys amazon jl"],
      ["m1", "Wireless earbuds", "Music on the bus or at the gym.", "wireless earbuds", 20, 200, "currys amazon jl"],
      ["m4", "Fitness tracker", "Counts steps and sleep.", "fitness tracker", 30, 120, "currys amazon jl", "a"],
      ["m5", "Instant camera", "Prints a photo straight away.", "instant camera", 60, 110, "currys amazon jl"],
      ["m6", "Digital photo frame", "Shows family photos. Lovely for Nan.", "digital photo frame", 40, 130, "currys amazon jl", "a"],
      ["mn5", "E-reader", "A whole library in one hand.", "e-reader", 80, 200, "currys amazon jl", "a"],
      ["mn6", "Noise-cancelling headphones", "Quiet on trains, planes and in a busy house.", "noise cancelling headphones", 60, 300, "currys jl amazon", "a"],
      ["mk1", "Kids' headphones", "Volume-limited headphones for young ears.", "kids headphones", 10, 30, "currys amazon jl", "k"],
      ["mk2", "Kids' camera", "A tough first camera for little hands.", "kids camera", 20, 50, "currys amazon thetoyshop", "k"],
      ["mk3", "Karaoke microphone", "Sing along with a built-in speaker.", "karaoke microphone", 15, 40, "currys amazon thetoyshop", "k"]
    ])
  );

  // Kept so old extra-idea ids in sent links still open.
  window.AFTER_EXTRA_TYPES = [];
  window.AFTER_EXTRA_IDEAS = [
    { id: "t2", name: "Jigsaw puzzle", line: "A calm thing to do together.", cat: "toys", q: "jigsaw puzzle", shops: ["jl", "amazon", "thetoyshop"] }
  ];

  // Which shops each Find kind shows when a row has no shops of its own.
  window.FIND_SHOP_ORDER = { _default: ["sd", "jd", "amazon", "jl"] };
})();

// Gift ideas by HOBBY for the AFTER page (/after). The BEFORE page never loads this file.
// Prices are TYPICAL UK prices (a guide, checked by hand, NOT live). The shop shows today's price.
// Row: [id, name, short line, q (the exact words searched in the shop), lowest £, highest £, shops (first = main button), age]
//   age: "" = good for anyone, "a" = adults only, "k" = made for children.
//   not: people who should NOT see it, e.g. "Nan Grandad". gone: true = retired (kept so old links open, never shown).
// To add an idea: add a row with a NEW id (never reuse or change old ids: sent links use them).
// Shops are keys in retailers.js. Run `node link-check.js` after adding, so every link is tested.
(function () {
  const H = (id, label, icon, rows) => ({
    id, label, icon,
    ideas: rows.map((r) => ({ id: r[0], name: r[1], line: r[2], cat: "h-" + id, q: r[3], lo: r[4], hi: r[5], shops: r[6].split(" "), age: r[7] || "", not: r[8] || "", gone: !!r[9] }))
  });

  window.HOBBIES = [
    H("fishing", "Fishing", "🎣", [
      ["fi1", "Tackle box", "Keeps hooks, floats and weights tidy.", "tackle box", 10, 30, "ad go amazon sd"],
      ["fi2", "Folding fishing chair", "A comfy seat for a long day on the bank.", "fishing chair", 30, 90, "ad go amazon"],
      ["fi3", "Head torch", "Hands-free light for early starts and night fishing.", "head torch", 10, 35, "go amazon ad sd"],
      ["fi4", "Bite alarms", "Beeps when a fish takes the bait.", "bite alarm", 25, 120, "ad amazon", "a"],
      ["fi5", "Landing net", "Lifts the catch safely out of the water.", "landing net", 15, 50, "ad go amazon"],
      ["fi6", "Unhooking mat", "Protects the fish and keeps the bank clean.", "unhooking mat", 20, 60, "ad amazon", "a"],
      ["fi7", "Rod and reel set", "Ready to fish straight out of the box.", "fishing rod and reel", 40, 150, "ad go amazon sd"],
      ["fi8", "Waterproof jacket", "Stays dry in the rain on the bank.", "waterproof jacket", 40, 120, "go sd amazon", "a"],
      ["fi9", "Vacuum flask", "Hot tea on a cold morning.", "vacuum flask", 10, 30, "go amazon jl sd"],
      ["fi10", "Fishing book", "Tips and stories for a quiet evening.", "fishing book", 8, 20, "waterstones amazon"],
      ["fi11", "Personalised fishing gift", "A mug, print or keyring with their name on.", "fishing gift", 10, 40, "notonhs amazon"],
      ["fi12", "Kids' fishing rod", "A first rod for a young angler.", "kids fishing rod", 15, 40, "amazon go sd thetoyshop", "k"]
    ]),
    H("golf", "Golf", "⛳", [
      ["go1", "Golf balls", "A dozen for the next round.", "golf balls", 15, 45, "golfonline sd amazon jd"],
      ["go2", "Golf glove", "Better grip on cold or wet days.", "golf glove", 8, 20, "golfonline sd amazon"],
      ["go3", "Golf umbrella", "Big enough to cover them and the bag.", "golf umbrella", 15, 40, "golfonline sd amazon jl"],
      ["go4", "Golf towel", "Keeps clubs and balls clean.", "golf towel", 5, 15, "golfonline amazon sd"],
      ["go5", "Golf rangefinder", "Shows the distance to the flag.", "golf rangefinder", 80, 250, "golfonline amazon", "a"],
      ["go6", "Golf shoes", "Waterproof and grippy. Ask their size.", "golf shoes", 50, 130, "golfonline sd jd amazon", "a"],
      ["go7", "Golf waterproof jacket", "Keeps the swing free and the rain out.", "golf waterproof jacket", 40, 120, "golfonline sd amazon", "a"],
      ["go8", "Putting mat", "Practise putting at home.", "putting mat", 20, 60, "golfonline amazon sd"],
      ["go9", "Golf bag", "Light carry bag for the course.", "golf bag", 60, 200, "golfonline sd amazon", "a"],
      ["go10", "Golf polo shirt", "Smart and easy to move in.", "golf polo shirt", 20, 50, "sd golfonline amazon jd"],
      ["go11", "Kids' golf set", "A mini set for a young beginner.", "kids golf set", 25, 70, "amazon sd golfonline thetoyshop", "k"],
      ["go12", "Golf gift", "Personalised mug, print or ball marker.", "golf gift", 10, 40, "notonhs amazon"]
    ]),
    H("football", "Football", "⚽", [
      ["fb1", "Football", "A new ball for the park or garden.", "football", 10, 30, "sd jd amazon jl"],
      ["fb2", "Football shirt", "Their team's shirt. Check the size first.", "football shirt", 35, 85, "sd jd amazon"],
      ["fb3", "Football boots", "A big gift. Ask for their shoe size.", "football boots", 30, 120, "sd jd amazon"],
      ["fb4", "Shin pads", "Small, useful, and they always go missing.", "shin pads", 5, 20, "sd jd amazon"],
      ["fb5", "Goalkeeper gloves", "Grippy gloves for the keeper.", "goalkeeper gloves", 10, 40, "sd jd amazon"],
      ["fb6", "Pop-up football goal", "A goal for the garden.", "pop up football goal", 20, 60, "sd amazon thetoyshop"],
      ["fb7", "Training cones", "Cones and markers for practice.", "football training cones", 8, 20, "sd amazon"],
      ["fb8", "Football scarf", "Warm and shows who they support.", "football scarf", 8, 20, "sd amazon"],
      ["fb9", "Thermal base layer", "Warm layer under the kit.", "thermal base layer", 15, 40, "sd jd amazon", "a"],
      ["fb10", "Football book", "Stories and facts for fans.", "football book", 8, 20, "waterstones amazon"],
      ["fb11", "Kids' football", "A lighter ball for young players.", "kids football", 8, 25, "sd amazon thetoyshop", "k"],
      ["fb12", "Football gift", "Personalised mug, print or keyring.", "football gift", 10, 40, "notonhs amazon"]
    ]),
    H("gaming", "Gaming", "🎮", [
      ["ga1", "Wireless controller", "A spare pad for two-player games.", "wireless game controller", 40, 70, "currys amazon cex very"],
      ["ga2", "Gaming headset", "Clear sound and a mic to chat.", "gaming headset", 25, 120, "currys amazon very cex"],
      ["ga3", "Controller charging station", "Keeps pads charged and tidy.", "controller charging station", 15, 30, "amazon currys very"],
      ["ga4", "Gaming mouse", "Faster and more precise on PC.", "gaming mouse", 15, 80, "currys amazon very", "a"],
      ["ga5", "Gaming keyboard", "Light-up keys for PC gamers.", "gaming keyboard", 25, 120, "currys amazon very", "a"],
      ["ga6", "Video game", "Ask which console they have first.", "video game", 30, 70, "cex amazon currys very"],
      ["ga7", "Gaming chair", "Comfy for long sessions.", "gaming chair", 100, 250, "currys amazon very", "a"],
      ["ga8", "Desk mat", "Big mat for mouse and keyboard.", "gaming desk mat", 8, 25, "amazon currys very", "a"],
      ["ga9", "Retro games console", "Classic games on the TV.", "retro games console", 40, 120, "amazon currys very cex"],
      ["ga10", "Board game", "For game night with family.", "board game", 15, 40, "thetoyshop amazon jl waterstones"],
      ["ga11", "Video game guide book", "Maps, tips and art.", "video game book", 10, 25, "waterstones amazon", "", "", true],
      ["ga13", "Gaming gift card", "Let them pick their own game.", "gaming gift card", 10, 50, "amazon currys cex very"],
      ["ga12", "Kids' video game", "Easy and fun for young players.", "kids video game", 25, 50, "amazon currys very thetoyshop", "k"]
    ]),
    H("cooking", "Cooking & baking", "🍳", [
      ["co1", "Chef's knife", "A sharp, balanced knife for every meal.", "chef knife", 20, 90, "lakeland jl amazon very"],
      ["co2", "Chopping board", "Sturdy board, easy to clean.", "chopping board", 10, 35, "lakeland jl amazon"],
      ["co3", "Cast iron frying pan", "Lasts for years. Great for steak.", "cast iron frying pan", 25, 90, "lakeland jl amazon very"],
      ["co4", "Air fryer", "Quick, crispy meals.", "air fryer", 60, 150, "very currys jl amazon", "a"],
      ["co5", "Digital kitchen scales", "Exact weights for baking.", "digital kitchen scales", 10, 30, "lakeland jl amazon"],
      ["co6", "Cookbook", "New recipes to try.", "cookbook", 10, 25, "waterstones amazon"],
      ["co7", "Cooking apron", "Keeps clothes clean.", "cooking apron", 10, 30, "lakeland jl amazon notonhs"],
      ["co8", "Salt and pepper mills", "A neat matching pair.", "salt and pepper mill set", 10, 35, "lakeland jl amazon"],
      ["co9", "Baking set", "Tins, trays and cutters.", "baking set", 15, 50, "lakeland jl amazon very"],
      ["co10", "Slow cooker", "Stews and soups while they relax.", "slow cooker", 25, 70, "currys very jl lakeland", "a"],
      ["co11", "Stand mixer", "A big gift for keen bakers.", "stand mixer", 120, 400, "jl currys very lakeland", "a"],
      ["co12", "Kids' baking set", "Mini tools for little bakers.", "kids baking set", 10, 25, "amazon jl lakeland thetoyshop", "k"]
    ]),
    H("gardening", "Gardening", "🌱", [
      ["gd1", "Gardening gloves", "Tough gloves for thorns and soil.", "gardening gloves", 5, 15, "dobbies amazon go", "a"],
      ["gd2", "Garden hand tool set", "Trowel, fork and more.", "garden hand tool set", 15, 40, "dobbies amazon jl", "a"],
      ["gd3", "Garden kneeler", "Kind to the knees.", "garden kneeler", 15, 40, "dobbies amazon", "a"],
      ["gd4", "Secateurs", "Sharp, easy cutting for pruning.", "secateurs", 10, 35, "dobbies amazon jl", "a"],
      ["gd5", "Bird feeder", "Watch the birds from the window.", "bird feeder", 10, 30, "dobbies amazon jl"],
      ["gd6", "Watering can", "A good size for pots and borders.", "watering can", 10, 30, "dobbies amazon jl"],
      ["gd7", "Raised planter", "Grow veg or flowers at a good height.", "raised garden planter", 25, 80, "dobbies amazon", "a"],
      ["gd8", "Vegetable seeds", "A mixed set to start in spring.", "vegetable seeds", 8, 25, "dobbies amazon"],
      ["gd9", "Gardening book", "Ideas and how-to for every season.", "gardening book", 8, 20, "waterstones amazon"],
      ["gd10", "Solar garden lights", "Cosy light with no wires.", "solar garden lights", 15, 45, "dobbies amazon jl"],
      ["gd11", "Wellies", "Dry feet in the muddy garden.", "wellies", 25, 60, "dobbies go sd amazon", "a"],
      ["gd12", "Kids' gardening set", "Child-size tools and gloves.", "kids gardening set", 8, 20, "amazon dobbies thetoyshop", "k"],
      ["gd13", "Kids' wellies", "Dry feet for little gardeners.", "kids wellies", 12, 30, "dobbies go sd amazon", "k"],
      ["gd14", "Kids' grow-your-own kit", "Watch cress or sunflowers sprout.", "kids grow your own kit", 6, 20, "dobbies amazon thetoyshop", "k"],
      ["gd15", "Kids' watering can", "A small can that is easy to carry.", "kids watering can", 4, 12, "dobbies amazon thetoyshop", "k"]
    ]),
    H("music", "Music", "🎸", [
      ["mu1", "Headphones", "Clear sound for listening or playing.", "headphones", 25, 150, "currys jl amazon thomann"],
      ["mu2", "Bluetooth speaker", "Music in any room.", "bluetooth speaker", 20, 100, "currys jl amazon"],
      ["mu3", "Guitar strings", "Fresh strings sound better.", "guitar strings", 5, 20, "thomann amazon"],
      ["mu4", "Clip-on guitar tuner", "Keeps the guitar in tune.", "guitar tuner", 8, 20, "thomann amazon"],
      ["mu5", "Ukulele", "Easy to learn and fun.", "ukulele", 25, 80, "thomann amazon jl"],
      ["mu6", "Music stand", "Holds the sheet music.", "music stand", 12, 35, "thomann amazon"],
      ["mu7", "Record player", "For vinyl, old or new.", "record player", 60, 200, "currys jl amazon very", "a"],
      ["mu8", "Digital piano", "A big gift. Weighted keys feel real.", "digital piano", 150, 450, "thomann currys jl amazon", "a"],
      ["mu9", "Songbook", "Songs to play and sing.", "songbook", 8, 20, "waterstones amazon thomann"],
      ["mu10", "USB microphone", "To record songs or podcasts.", "usb microphone", 25, 100, "thomann currys amazon", "a"],
      ["mu11", "Kids' keyboard", "A small keyboard to start on.", "kids keyboard", 10, 35, "amazon jl thetoyshop thomann", "k"],
      ["mu12", "Music gift", "Personalised mug, print or plectrum case.", "music gift", 10, 40, "notonhs amazon"]
    ]),
    H("reading", "Reading", "📚", [
      ["re1", "Bestselling novel", "A page-turner for the holidays.", "bestselling novel", 8, 20, "waterstones amazon", "a"],
      ["re2", "Book light", "Read in bed without waking anyone.", "book light", 8, 20, "amazon jl waterstones"],
      ["re3", "E-reader", "A whole library in one hand.", "e-reader", 80, 200, "currys amazon jl very", "a"],
      ["re4", "Bookends", "Keeps the shelf tidy.", "bookends", 10, 30, "jl amazon notonhs", "a"],
      ["re5", "Cosy throw", "To curl up under with a book.", "throw blanket", 15, 50, "jl very amazon"],
      ["re6", "Bookmarks", "A little set they will use.", "bookmark", 3, 10, "waterstones amazon notonhs"],
      ["re7", "Book box set", "A whole series in one gift.", "book box set", 20, 60, "waterstones amazon"],
      ["re8", "Reading pillow", "Props them up in comfort.", "reading pillow", 15, 40, "amazon jl very"],
      ["re9", "Personalised book gift", "A name inside the cover.", "personalised book", 10, 35, "notonhs amazon"],
      ["re10", "Tea gift set", "A hot drink to go with the book.", "tea gift set", 8, 25, "jl amazon notonhs", "a"],
      ["re11", "Bookshelf", "More room for more books.", "bookshelf", 30, 90, "jl very amazon", "a"],
      ["re12", "Kids' picture book", "A story to share at bedtime.", "children's picture book", 6, 15, "waterstones amazon", "k"],
      ["re13", "Kids' book box set", "A whole series for young readers.", "children's book box set", 12, 35, "waterstones amazon", "k"]
    ]),
    H("gym", "Gym & fitness", "💪", [
      ["gy1", "Gym bag", "Room for kit and a towel.", "gym bag", 15, 50, "sd gymshark jd amazon"],
      ["gy2", "Water bottle", "Big bottle to keep topped up.", "water bottle", 8, 25, "sd gymshark amazon go"],
      ["gy3", "Resistance bands", "Home workouts, easy to pack.", "resistance bands", 8, 20, "sd amazon gymshark"],
      ["gy4", "Dumbbells", "Adjustable weights for home.", "dumbbells", 20, 120, "sd amazon go", "a"],
      ["gy5", "Yoga mat", "Non-slip and cushioned.", "yoga mat", 12, 40, "sd jd amazon go"],
      ["gy6", "Foam roller", "Eases tight muscles after training.", "foam roller", 12, 30, "sd amazon"],
      ["gy7", "Fitness tracker", "Counts steps, sleep and workouts.", "fitness tracker", 40, 150, "currys amazon jl very", "a"],
      ["gy8", "Gym top", "Light, breathable and quick to dry.", "gym top", 15, 45, "sd gymshark jd"],
      ["gy9", "Trainers", "A big gift. Ask for their shoe size.", "gym trainers", 45, 130, "sd jd amazon", "a"],
      ["gy10", "Protein shaker", "Mix a drink on the go.", "protein shaker", 5, 15, "sd gymshark amazon", "a"],
      ["gy11", "Skipping rope", "Cheap, quick cardio anywhere.", "skipping rope", 5, 15, "sd amazon"],
      ["gy12", "Kettlebell", "One weight, loads of exercises.", "kettlebell", 15, 50, "sd amazon go", "a", "Nan Grandad"],
      ["gy13", "Kids' trainers", "Light trainers for sport and play.", "kids trainers", 20, 50, "sd jd amazon", "k"],
      ["gy14", "Hula hoop", "Fun fitness for all ages.", "hula hoop", 5, 15, "sd amazon thetoyshop", "k"]
    ]),
    H("art", "Art & crafts", "🎨", [
      ["ar1", "Acrylic paint set", "Bright colours that dry fast.", "acrylic paint set", 10, 30, "hobbycraft amazon"],
      ["ar2", "Watercolour set", "A tin of paints for beginners and pros.", "watercolour paint set", 10, 35, "hobbycraft amazon"],
      ["ar3", "Sketchbook", "Thick paper for drawing.", "sketchbook", 5, 20, "hobbycraft amazon waterstones"],
      ["ar4", "Drawing pencil set", "Soft to hard pencils for shading.", "drawing pencil set", 8, 25, "hobbycraft amazon"],
      ["ar5", "Table easel", "Holds a canvas at a good angle.", "table easel", 20, 70, "hobbycraft amazon", "a"],
      ["ar6", "Canvases", "A pack ready to paint.", "canvas pack", 8, 25, "hobbycraft amazon"],
      ["ar7", "Paint brush set", "Different sizes and shapes.", "paint brush set", 6, 20, "hobbycraft amazon"],
      ["ar8", "Art markers", "Lots of colours for drawing.", "art markers", 10, 35, "hobbycraft amazon"],
      ["ar9", "Art book", "Ideas and step-by-step lessons.", "art book", 10, 30, "waterstones amazon"],
      ["ar10", "Paint by numbers", "Relaxing, and ends with a picture.", "paint by numbers", 8, 25, "hobbycraft amazon"],
      ["ar11", "Modelling clay kit", "Make small models at home.", "modelling clay kit", 12, 35, "hobbycraft amazon thetoyshop"],
      ["ar12", "Kids' art set", "Pens, paints and paper.", "kids art set", 8, 25, "hobbycraft amazon thetoyshop jl", "k"]
    ]),
    H("cycling", "Cycling", "🚴", [
      ["cy1", "Bike lights", "Front and back lights, USB charge.", "bike lights", 10, 35, "halfords sigma amazon sd"],
      ["cy2", "Bike helmet", "Safe and comfy. Check the size.", "bike helmet", 25, 90, "halfords sigma sd amazon"],
      ["cy3", "Bike lock", "Keeps the bike safe when parked.", "bike lock", 15, 60, "halfords sigma amazon"],
      ["cy4", "Cycling gloves", "Padded for a comfy grip.", "cycling gloves", 10, 30, "sigma halfords sd amazon"],
      ["cy5", "Bike pump", "Small pump for the saddle bag.", "bike pump", 10, 35, "halfords sigma amazon"],
      ["cy6", "Bike multi-tool", "Allen keys and tools for fixes.", "bike multi tool", 8, 25, "halfords sigma amazon", "a"],
      ["cy7", "Cycling water bottle", "Fits in the bottle cage.", "cycling water bottle", 5, 20, "sigma halfords sd"],
      ["cy8", "Cycling jacket", "Light, windproof and bright.", "cycling jacket", 40, 120, "sigma halfords sd go", "a"],
      ["cy9", "Bike phone holder", "Phone on the handlebars for maps.", "bike phone holder", 8, 25, "halfords sigma amazon"],
      ["cy10", "Bike pannier", "Carries shopping or work kit.", "bike pannier", 20, 80, "halfords sigma go amazon", "a"],
      ["cy11", "Cycling computer", "Speed, distance and routes.", "cycling computer", 30, 150, "sigma halfords amazon", "a"],
      ["cy12", "Kids' bike helmet", "Bright and light. Check the size.", "kids bike helmet", 15, 35, "halfords sigma sd amazon", "k"]
    ]),
    H("cars", "Cars", "🚗", [
      ["ca1", "Car cleaning kit", "Everything for a shiny car.", "car cleaning kit", 15, 40, "halfords amazon", "a"],
      ["ca2", "Car polish and wax", "Brings the shine back.", "car polish", 8, 25, "halfords amazon", "a"],
      ["ca3", "Dash cam", "Records the road ahead.", "dash cam", 40, 150, "halfords currys amazon very", "a"],
      ["ca4", "Car vacuum cleaner", "Gets crumbs out of the seats.", "car vacuum cleaner", 20, 60, "halfords amazon currys very", "a"],
      ["ca5", "Car phone holder", "Phone in view for maps.", "car phone holder", 8, 25, "halfords amazon currys", "a"],
      ["ca6", "Tyre inflator", "Top up tyres at home.", "tyre inflator", 20, 60, "halfords amazon", "a"],
      ["ca7", "Jump starter", "Starts a flat battery.", "jump starter", 40, 100, "halfords amazon", "a"],
      ["ca8", "Boot organiser", "Keeps the boot tidy.", "car boot organiser", 15, 35, "halfords amazon", "a"],
      ["ca9", "Microfibre cloths", "Soft cloths that don't scratch.", "microfibre cloths", 8, 20, "halfords amazon", "a"],
      ["ca10", "Car book", "Facts and pictures of great cars.", "car book", 10, 30, "waterstones amazon"],
      ["ca11", "Model car kit", "Build a model at the table.", "model car kit", 15, 50, "amazon thetoyshop hobbycraft"],
      ["ca12", "Kids' toy cars", "Small cars for racing round the floor.", "toy cars", 8, 25, "thetoyshop amazon jl", "k"],
      ["ca13", "Hot Wheels track set", "Loops, jumps and fast cars.", "hot wheels track set", 10, 40, "thetoyshop amazon jl", "k"],
      ["ca14", "Kids' remote control car", "Zoom round the garden.", "kids remote control car", 12, 40, "thetoyshop amazon very", "k"],
      ["ca15", "LEGO Speed Champions car", "A small, detailed model car to build.", "lego speed champions", 8, 30, "thetoyshop amazon jl"],
      ["ca16", "Toy garage", "A garage with ramps for toy cars.", "toy garage", 15, 50, "thetoyshop amazon jl", "k"],
      ["ca17", "Kids' ride-on car", "A pedal or battery car to drive round the garden.", "kids ride on car", 30, 100, "thetoyshop amazon halfords", "k"]
    ]),
    H("tech", "Tech & gadgets", "💻", [
      ["te1", "Wireless earbuds", "Music and calls with no wires.", "wireless earbuds", 20, 200, "currys amazon jl very"],
      ["te2", "Power bank", "Charges a phone on the go.", "power bank", 12, 40, "currys amazon jl very"],
      ["te3", "Smart speaker", "Ask for music, news and weather.", "smart speaker", 25, 100, "currys amazon jl very"],
      ["te4", "Smartwatch", "Messages and fitness on the wrist.", "smartwatch", 50, 250, "currys amazon jl very", "a"],
      ["te5", "Tablet", "Films, games and video calls.", "tablet", 80, 400, "currys amazon jl very", "a"],
      ["te6", "Phone case", "Protects the phone from drops.", "phone case", 8, 25, "currys amazon jl"],
      ["te7", "Wireless charger", "Just put the phone down to charge.", "wireless charger", 12, 35, "currys amazon jl very"],
      ["te8", "Bluetooth tracker", "Find keys and bags.", "bluetooth tracker", 15, 35, "currys amazon jl very", "a"],
      ["te9", "Smart plug", "Control lamps from the phone.", "smart plug", 8, 25, "currys amazon jl very", "a"],
      ["te10", "Mini projector", "A film night on the wall.", "mini projector", 70, 250, "currys amazon very", "a"],
      ["te11", "Webcam", "Clear video calls.", "webcam", 20, 80, "currys amazon very", "a"],
      ["te12", "Kids' tablet", "Tough tablet with parent controls.", "kids tablet", 50, 140, "amazon currys very jl", "k"],
      ["te13", "Kids' headphones", "Volume-limited for young ears.", "kids headphones", 10, 30, "currys amazon jl", "k"],
      ["te14", "Kids' smartwatch", "Games, a camera and a step counter.", "kids smart watch", 20, 60, "currys amazon very", "k"],
      ["te15", "Walkie talkies", "Chat across the garden.", "walkie talkies", 10, 30, "currys amazon thetoyshop", "k"],
      ["te16", "Kids' camera", "A tough first camera.", "kids camera", 20, 50, "currys amazon thetoyshop", "k"]
    ]),
    H("travel", "Travel", "✈️", [
      ["tr1", "Travel adapter", "Plugs for trips abroad.", "travel adapter", 8, 25, "currys amazon jl go"],
      ["tr2", "Packing cubes", "Keeps the suitcase tidy.", "packing cubes", 8, 25, "amazon go jl"],
      ["tr3", "Travel neck pillow", "Comfy on long journeys.", "travel pillow", 8, 30, "amazon jl go sd"],
      ["tr4", "Passport holder", "Keeps passport and tickets safe.", "passport holder", 8, 20, "amazon jl notonhs"],
      ["tr5", "Travel backpack", "Carry-on size for easy trips.", "travel backpack", 25, 80, "go sd amazon jl"],
      ["tr6", "Cabin suitcase", "Fits in the overhead locker.", "cabin suitcase", 40, 120, "jl very amazon go", "a"],
      ["tr7", "Travel guidebook", "Ideas for where to go.", "travel guide", 10, 25, "waterstones amazon"],
      ["tr8", "Power bank", "Charges a phone on the go.", "power bank", 12, 40, "currys amazon jl"],
      ["tr9", "Luggage tags", "Easy to spot at the carousel.", "luggage tags", 5, 15, "amazon jl notonhs"],
      ["tr10", "Scratch-off world map", "Scratch off places they have been.", "scratch map", 12, 30, "notonhs amazon waterstones"],
      ["tr11", "Noise-cancelling headphones", "Quiet on planes and trains.", "noise cancelling headphones", 60, 300, "currys jl amazon very", "a"],
      ["tr12", "Kids' travel backpack", "Small bag for colouring and snacks.", "kids backpack", 12, 30, "sd amazon jl thetoyshop", "k"]
    ]),
    H("pets", "Pets", "🐾", [
      ["pe1", "Dog lead and collar", "A smart matching set.", "dog lead and collar", 10, 30, "petsathome amazon"],
      ["pe2", "Dog toys", "Chew and tug toys.", "dog toys", 5, 20, "petsathome amazon"],
      ["pe3", "Cat toys", "Mice, balls and feathers.", "cat toys", 4, 15, "petsathome amazon"],
      ["pe4", "Pet bed", "A soft place to sleep.", "pet bed", 15, 60, "petsathome amazon jl very"],
      ["pe5", "Dog treats", "A tasty reward.", "dog treats", 3, 12, "petsathome amazon"],
      ["pe6", "Dog coat", "Keeps them warm and dry on walks.", "dog coat", 12, 35, "petsathome amazon"],
      ["pe7", "Cat scratching post", "Saves the sofa.", "cat scratching post", 15, 60, "petsathome amazon"],
      ["pe8", "Pet camera", "Check on them while out.", "pet camera", 30, 90, "amazon currys very", "a"],
      ["pe9", "Pet bowl set", "Food and water bowls.", "pet bowl", 5, 20, "petsathome amazon jl"],
      ["pe10", "Pet grooming brush", "Gets rid of loose fur.", "pet grooming brush", 6, 20, "petsathome amazon"],
      ["pe11", "Pet gift", "Personalised mug, print or keyring.", "pet gift", 10, 35, "notonhs amazon"],
      ["pe12", "Kids' cuddly pet toy", "A soft toy that looks like a pet.", "plush pet toy", 8, 25, "thetoyshop amazon jl", "k"]
    ])
  ];

  // "Something else": the person types the hobby. We only build SEARCHES from their words (no made-up prices).
  // q(h, kid): the words searched in the shop. h = their hobby text, kid = gift is for a child.
  window.OTHER_HOBBY_TEMPLATES = [
    { id: "x1", name: (h) => "A gift for a " + h + " fan", line: "Gift ideas other people search for.", q: (h) => h + " gift", shops: ["notonhs", "amazon", "jl", "very"] },
    { id: "x2", name: (h) => h + " book", line: "Read more about it.", q: (h, k) => (k ? "children's " : "") + h + " book", shops: ["waterstones", "amazon"] },
    { id: "x3", name: (h, k) => (k ? "Kids' " : "") + h + " starter kit", line: "Everything to get going.", q: (h, k) => (k ? "kids " : "") + h + " starter kit", shops: ["amazon", "jl", "very", "hobbycraft"] },
    { id: "x4", name: (h) => h + " accessories", line: "Handy extras for the hobby.", q: (h) => h + " accessories", shops: ["amazon", "jl", "very", "sd"] },
    { id: "x5", name: (h) => h + " t-shirt", line: "Wear what they love.", q: (h, k) => (k ? "kids " : "") + h + " t shirt", shops: ["notonhs", "amazon", "very", "jl"] },
    { id: "x6", name: (h) => h + " mug", line: "A tea or hot chocolate mug.", q: (h) => h + " mug", shops: ["notonhs", "amazon", "jl"] },
    { id: "x7", name: (h) => "Personalised " + h + " gift", line: "With their name on it.", q: (h) => "personalised " + h + " gift", shops: ["notonhs", "amazon"] },
    { id: "x8", name: (h) => h + " calendar", line: "A year of their favourite thing.", q: (h) => h + " calendar", shops: ["waterstones", "amazon", "notonhs"] }
  ];
})();

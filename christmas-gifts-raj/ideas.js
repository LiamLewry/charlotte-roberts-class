// The gift ideas list. Written for this app (not copied from any shop).
// To add an idea: copy a line, give it a NEW id (never reuse or change old ids:
// shared links use them), a name, a short line, a type (cat) and a budget band.
// Bands are GUIDES ONLY, not real prices: "u10" under £10, "10" £10-£25, "25" £25-£50, "50" £50+.
// q = the words we search for in the shop.
window.GIFT_TYPES = [
  { id: "football", label: "Football", icon: "⚽" },
  { id: "running", label: "Running", icon: "👟" },
  { id: "gym", label: "Gym & fitness", icon: "💪" },
  { id: "cosy", label: "Cosy & warm", icon: "🧣" },
  { id: "outdoor", label: "Outdoors", icon: "🥾" },
  { id: "kids", label: "For kids", icon: "🎈" },
  { id: "swim", label: "Swim & rackets", icon: "🏸" },
  { id: "bags", label: "Bags & bits", icon: "🎒" }
];

window.GIFT_BANDS = [
  { id: "u10", label: "Under £10" },
  { id: "10", label: "£10 to £25" },
  { id: "25", label: "£25 to £50" },
  { id: "50", label: "£50 or more" }
];

window.GIFT_IDEAS = [
  { id: "f1", name: "Football", line: "A new ball for the park or the garden.", cat: "football", band: "10", q: "football" },
  { id: "f2", name: "Football shirt", line: "Their team's shirt. Check the size first.", cat: "football", band: "50", q: "football shirt" },
  { id: "f3", name: "Goalkeeper gloves", line: "Grippy gloves for the keeper in the family.", cat: "football", band: "10", q: "goalkeeper gloves" },
  { id: "f4", name: "Shin pads", line: "Small, useful, and they always go missing.", cat: "football", band: "u10", q: "shin pads" },
  { id: "f5", name: "Football boots", line: "A big gift. Ask for their shoe size.", cat: "football", band: "25", q: "football boots" },
  { id: "f6", name: "Mini goal", line: "Pop-up goal for the garden.", cat: "football", band: "25", q: "pop up football goal" },

  { id: "r1", name: "Running trainers", line: "A proper pair for runners. Know the size.", cat: "running", band: "50", q: "running trainers" },
  { id: "r2", name: "Running socks", line: "Soft, padded socks. A good small gift.", cat: "running", band: "u10", q: "running socks" },
  { id: "r3", name: "Running belt", line: "Holds a phone and keys on a run.", cat: "running", band: "10", q: "running belt" },
  { id: "r4", name: "Hi-vis running top", line: "Bright and safe for dark winter runs.", cat: "running", band: "10", q: "hi vis running top" },
  { id: "r5", name: "Running headband", line: "Keeps ears warm on cold mornings.", cat: "running", band: "u10", q: "running headband" },

  { id: "g1", name: "Yoga mat", line: "For stretching, yoga or home workouts.", cat: "gym", band: "10", q: "yoga mat" },
  { id: "g2", name: "Dumbbells", line: "A small set for home. Check the weight.", cat: "gym", band: "25", q: "dumbbells" },
  { id: "g3", name: "Resistance bands", line: "Light, cheap and easy to store.", cat: "gym", band: "u10", q: "resistance bands" },
  { id: "g4", name: "Skipping rope", line: "Simple fitness fun for any age.", cat: "gym", band: "u10", q: "skipping rope" },
  { id: "g5", name: "Foam roller", line: "Helps sore muscles after exercise.", cat: "gym", band: "10", q: "foam roller" },
  { id: "g6", name: "Kettlebell", line: "One weight, lots of exercises.", cat: "gym", band: "25", q: "kettlebell" },
  { id: "g7", name: "Protein shaker bottle", line: "A handy extra for gym-goers.", cat: "gym", band: "u10", q: "protein shaker" },
  { id: "g8", name: "Gym towel", line: "Quick-dry towel for the gym bag.", cat: "gym", band: "u10", q: "gym towel" },

  { id: "c1", name: "Hoodie", line: "Always a winner. Check the size.", cat: "cosy", band: "25", q: "hoodie" },
  { id: "c2", name: "Joggers", line: "Comfy joggers for lazy days.", cat: "cosy", band: "10", q: "joggers" },
  { id: "c3", name: "Beanie hat", line: "Warm hat for winter walks.", cat: "cosy", band: "u10", q: "beanie hat" },
  { id: "c4", name: "Gloves and scarf", line: "A warm set for cold days.", cat: "cosy", band: "10", q: "gloves scarf set" },
  { id: "c5", name: "Slippers", line: "Cosy feet on Christmas morning.", cat: "cosy", band: "10", q: "slippers" },
  { id: "c6", name: "Puffer jacket", line: "A big, warm winter coat.", cat: "cosy", band: "50", q: "puffer jacket" },
  { id: "c7", name: "Thermal base layer", line: "Keeps you warm under clothes.", cat: "cosy", band: "10", q: "thermal base layer" },
  { id: "c8", name: "Fluffy socks", line: "A soft stocking filler.", cat: "cosy", band: "u10", q: "fluffy socks" },

  { id: "o1", name: "Walking boots", line: "For hills, muddy paths and dog walks.", cat: "outdoor", band: "50", q: "walking boots" },
  { id: "o2", name: "Rain jacket", line: "Light waterproof for wet days.", cat: "outdoor", band: "25", q: "waterproof jacket" },
  { id: "o3", name: "Flask", line: "Keeps drinks hot on a day out.", cat: "outdoor", band: "10", q: "flask" },
  { id: "o4", name: "Head torch", line: "Hands-free light for dark evenings.", cat: "outdoor", band: "10", q: "head torch" },
  { id: "o5", name: "Camping chair", line: "Folding chair for camping or matches.", cat: "outdoor", band: "10", q: "camping chair" },
  { id: "o6", name: "Water bottle", line: "A good bottle for every day.", cat: "outdoor", band: "u10", q: "water bottle" },
  { id: "o7", name: "Cycling helmet", line: "Safety first for bike riders.", cat: "outdoor", band: "25", q: "cycling helmet" },

  { id: "k1", name: "Scooter", line: "A big gift for younger kids.", cat: "kids", band: "25", q: "kids scooter" },
  { id: "k2", name: "Basketball", line: "For the hoop, the park or the yard.", cat: "kids", band: "10", q: "basketball" },
  { id: "k3", name: "Garden games set", line: "Fun for the whole family outside.", cat: "kids", band: "10", q: "garden games" },
  { id: "k4", name: "Kids tracksuit", line: "Comfy and warm. Check the age size.", cat: "kids", band: "25", q: "kids tracksuit" },
  { id: "k5", name: "Swing ball", line: "A classic garden game.", cat: "kids", band: "10", q: "swingball" },

  { id: "s1", name: "Swim goggles", line: "Clear goggles for the pool.", cat: "swim", band: "u10", q: "swimming goggles" },
  { id: "s2", name: "Swim bag", line: "Keeps wet kit away from dry clothes.", cat: "swim", band: "10", q: "swim bag" },
  { id: "s3", name: "Badminton set", line: "Two rackets and shuttles. Easy fun.", cat: "swim", band: "10", q: "badminton set" },
  { id: "s4", name: "Tennis racket", line: "For a new or keen player.", cat: "swim", band: "25", q: "tennis racket" },
  { id: "s5", name: "Table tennis bats", line: "Bats and balls for ping pong.", cat: "swim", band: "10", q: "table tennis bats" },

  { id: "b1", name: "Backpack", line: "For school, work or the gym.", cat: "bags", band: "25", q: "backpack" },
  { id: "b2", name: "Gym bag", line: "A holdall for sports kit.", cat: "bags", band: "10", q: "holdall bag" },
  { id: "b3", name: "Sliders", line: "Easy shoes for after sport.", cat: "bags", band: "10", q: "sliders" },
  { id: "b4", name: "Cap", line: "A simple sporty cap.", cat: "bags", band: "u10", q: "cap" },
  { id: "b5", name: "Sports watch", line: "Counts steps and time. A big gift.", cat: "bags", band: "50", q: "sports watch" }
];

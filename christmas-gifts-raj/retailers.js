// UK shops used by the AFTER page (/after). ONE place for every shop search link.
// Used by after.js (the page) AND link-check.js (the robot that tests them), so they can never drift apart.
//
// Each shop has:  name, url(term)  -> that shop's SEARCH RESULTS page for the exact item. NEVER a category page.
//                 test: two items to try in the link check.
// Add a shop only after `node link-check.js` shows it passes. Dropped after testing (could not be verified):
//   Argos (blocks robots, 403), Smyths Toys (blank page for robots), Boots (blank), Decathlon (403),
//   Mountain Warehouse (blocked), Gear4Music + HMV (search ignores the item), American Golf + CRC (redirect home).
(function (root) {
  const e = encodeURIComponent, dash = (q) => q.trim().replace(/\s+/g, "-");
  const RETAILERS = {
    amazon: { name: "Amazon UK", url: (q) => "https://www.amazon.co.uk/s?k=" + e(q), test: ["fishing chair", "head torch"] },
    sd: { name: "Sports Direct", url: (q) => "https://www.sportsdirect.com/search?q=" + e(q), test: ["scarf", "football boots"] },
    jd: { name: "JD Sports", url: (q) => "https://www.jdsports.co.uk/search/" + e(q) + "/", test: ["football boots", "gym bag"] },
    jl: { name: "John Lewis", url: (q) => "https://www.johnlewis.com/search?search-term=" + e(q), test: ["scarf", "chopping board"] },
    very: { name: "Very", url: (q) => "https://www.very.co.uk/e/q/" + dash(q) + ".end", test: ["golf balls", "air fryer"] },
    currys: { name: "Currys", url: (q) => "https://www.currys.co.uk/search?q=" + e(q), test: ["head torch", "wireless earbuds"] },
    ad: { name: "Angling Direct", url: (q) => "https://www.anglingdirect.co.uk/catalogsearch/result/?q=" + e(q), test: ["tackle box", "bite alarm"] },
    go: { name: "Go Outdoors", url: (q) => "https://www.gooutdoors.co.uk/search?q=" + e(q), test: ["head torch", "fishing chair"] },
    halfords: { name: "Halfords", url: (q) => "https://www.halfords.com/search/?q=" + e(q), test: ["bike lights", "car polish"] },
    waterstones: { name: "Waterstones", url: (q) => "https://www.waterstones.com/books/search/term/" + e(q), test: ["cookbook", "fishing book"] },
    hobbycraft: { name: "Hobbycraft", url: (q) => "https://www.hobbycraft.co.uk/search/?q=" + e(q), test: ["paint set", "sketchbook"] },
    dobbies: { name: "Dobbies", url: (q) => "https://www.dobbies.com/search?q=" + e(q), test: ["gardening gloves", "watering can"] },
    lakeland: { name: "Lakeland", url: (q) => "https://www.lakeland.co.uk/search?q=" + e(q), test: ["chopping board", "baking set"] },
    cex: { name: "CeX", url: (q) => "https://uk.webuy.com/search/?stext=" + e(q), test: ["ps5 controller", "retro games console"] },
    gymshark: { name: "Gymshark", url: (q) => "https://row.gymshark.com/search?q=" + e(q), test: ["gym bag", "water bottle"] },
    sigma: { name: "Sigma Sports", url: (q) => "https://www.sigmasports.com/search?q=" + e(q), test: ["bike lights", "cycling gloves"] },
    petsathome: { name: "Pets at Home", url: (q) => "https://www.petsathome.com/search?searchTerm=" + e(q), test: ["dog toys", "cat toys"] },
    thetoyshop: { name: "The Entertainer", url: (q) => "https://www.thetoyshop.com/search?text=" + e(q), test: ["board game", "lego set"] },
    notonhs: { name: "Not On The High Street", url: (q) => "https://www.notonthehighstreet.com/search?term=" + e(q), test: ["fishing gift", "personalised gift"] },
    golfonline: { name: "Online Golf", url: (q) => "https://www.golfonline.co.uk/search?q=" + e(q), test: ["golf balls", "golf glove"] },
    thomann: { name: "Thomann", url: (q) => "https://www.thomann.co.uk/search_dir.html?sw=" + e(q), test: ["ukulele", "guitar strings"] }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = RETAILERS;
  else root.RETAILERS = RETAILERS;
})(typeof window !== "undefined" ? window : globalThis);

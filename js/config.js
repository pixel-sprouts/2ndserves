// ===== Settings for 2ndServes =====
// Change the numbers and names here; the rest of the site reads them.

// ----- Home page video -----
// The hero banner can play a short video behind the title.
// Put the file in the media/ folder, then write its name here, e.g. "media/hero.mp4".
// Leave it empty ("") to show the floating food instead.
const HERO_VIDEO = "";

// ----- Impact -----
const IMPACT = {
  // Every this many items rescued, 2ndServes donates 1 free meal to a family in need
  itemsPerFreeMeal: 5,
  // Roughly how many kg of CO2 are avoided for each kg of food NOT wasted.
  // An estimate based on the UN FAO "Food Wastage Footprint" report
  // (about 3.3 billion tonnes of CO2 for 1.3 billion tonnes of wasted food).
  co2PerKgFood: 2.5,
  // About how many kg of CO2 a petrol car makes per km. Used for
  // "the same as driving X km". Also an estimate.
  co2PerCarKm: 0.17,
};

// ----- Tiers -----
// Shops and buyers move up a tier as they save more food (in kg).
// It's about food saved, not money, so small shops can reach the top too.
// ✏️ Emma: choose your own names and emojis!
const SHOP_TIERS = [
  { name: "Seedling", emoji: "🌱", fromKg: 0 },
  { name: "Sprout",   emoji: "🌿", fromKg: 5 },
  { name: "Tree",     emoji: "🌳", fromKg: 20 },
  { name: "Forest",   emoji: "🌲", fromKg: 50 },
];

const BUYER_TIERS = [
  { name: "Seedling", emoji: "🌱", fromKg: 0 },
  { name: "Sprout",   emoji: "🌿", fromKg: 2 },
  { name: "Tree",     emoji: "🌳", fromKg: 5 },
  { name: "Forest",   emoji: "🌲", fromKg: 10 },
];

// ----- Shop types (filter buttons and card labels) -----
const CATEGORIES = {
  bakery: "🥖 Bakery",
  supermarket: "🛒 Supermarket",
  hawker: "🍜 Hawker",
};

// ----- Food kinds that Leftover Chef knows recipes for -----
// The key must match a recipe key in js/leftover-chef.js
const KINDS = {
  croissants: { emoji: "🥐", name: "Croissants" },
  bread:      { emoji: "🍞", name: "Bread" },
  muffins:    { emoji: "🧁", name: "Muffins" },
  bananas:    { emoji: "🍌", name: "Bananas" },
  apples:     { emoji: "🍎", name: "Apples" },
  vegetables: { emoji: "🥦", name: "Vegetables" },
  rice:       { emoji: "🍚", name: "Rice" },
  chicken:    { emoji: "🍗", name: "Chicken" },
  dumplings:  { emoji: "🥟", name: "Dumplings" },
};

// Pictures a shop can choose for its food
const FOOD_EMOJIS = [
  "🥐", "🍞", "🧁", "🍰", "🍩", "🍌", "🍎", "🍊", "🥦", "🥕",
  "🍚", "🍗", "🥟", "🍜", "🍱", "🥪", "🍕",
];

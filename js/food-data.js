// ===== Tonight's food: the demo list =====
// These are PRETEND shops and food for the demo. Change them however you like!
//
// Each item has:
//   id         a short unique name (no spaces). Used later for reserving.
//   emoji      the picture on the card
//   name       what the food is
//   shop       the (pretend) shop name
//   area       where the shop is
//   category   "bakery", "supermarket" or "hawker"
//   price      normal price in S$
//   salePrice  2ndServes price in S$
//   pickup     when to collect it
//   left       how many are left tonight
//   weight     about how many kg of food it is (used for the impact counter)

window.FOOD = [
  {
    id: "croissants",
    emoji: "🥐",
    name: "Butter croissants (pack of 3)",
    shop: "Sunrise Bakery",
    area: "Tampines",
    category: "bakery",
    price: 7.5,
    salePrice: 3.0,
    pickup: "8:00 – 9:00 pm",
    left: 4,
    weight: 0.2,
  },
  {
    id: "bread",
    emoji: "🍞",
    name: "Wholemeal bread loaf",
    shop: "Sunrise Bakery",
    area: "Tampines",
    category: "bakery",
    price: 4.2,
    salePrice: 1.8,
    pickup: "8:00 – 9:00 pm",
    left: 6,
    weight: 0.4,
  },
  {
    id: "bananas",
    emoji: "🍌",
    name: "Ripe bananas (1 bunch)",
    shop: "FreshMart",
    area: "Bedok",
    category: "supermarket",
    price: 2.95,
    salePrice: 1.0,
    pickup: "9:00 – 10:00 pm",
    left: 8,
    weight: 0.8,
  },
  {
    id: "vegetables",
    emoji: "🥦",
    name: "Mixed vegetables bag",
    shop: "FreshMart",
    area: "Bedok",
    category: "supermarket",
    price: 5.0,
    salePrice: 2.0,
    pickup: "9:00 – 10:00 pm",
    left: 3,
    weight: 0.5,
  },
  {
    id: "rice",
    emoji: "🍚",
    name: "Plain rice (large box)",
    shop: "Uncle Lim's Kitchen",
    area: "Pasir Ris",
    category: "hawker",
    price: 2.0,
    salePrice: 0.8,
    pickup: "8:30 – 9:30 pm",
    left: 10,
    weight: 0.6,
  },
  {
    id: "chicken",
    emoji: "🍗",
    name: "Roast chicken (half)",
    shop: "Uncle Lim's Kitchen",
    area: "Pasir Ris",
    category: "hawker",
    price: 12.0,
    salePrice: 5.0,
    pickup: "8:30 – 9:30 pm",
    left: 2,
    weight: 0.6,
  },
  {
    id: "muffins",
    emoji: "🧁",
    name: "Blueberry muffins (pack of 4)",
    shop: "Sunrise Bakery",
    area: "Tampines",
    category: "bakery",
    price: 8.0,
    salePrice: 3.5,
    pickup: "8:00 – 9:00 pm",
    left: 5,
    weight: 0.4,
  },
  {
    id: "apples",
    emoji: "🍎",
    name: "Apples (bag of 6)",
    shop: "FreshMart",
    area: "Bedok",
    category: "supermarket",
    price: 4.5,
    salePrice: 2.0,
    pickup: "9:00 – 10:00 pm",
    left: 7,
    weight: 1.0,
  },
  {
    id: "dumplings",
    emoji: "🥟",
    name: "Steamed dumplings (6 pieces)",
    shop: "Golden Bamboo Dim Sum",
    area: "Jurong East",
    category: "hawker",
    price: 6.0,
    salePrice: 2.5,
    pickup: "9:00 – 9:45 pm",
    left: 3,
    weight: 0.3,
  },
];

// Settings for the "Your impact" counter
window.IMPACT = {
  // Every this many reservations, 2ndServes donates 1 free meal to a family in need
  reservationsPerFreeMeal: 5,
  // Roughly how many kg of CO2 (greenhouse gas) are avoided for each kg of food
  // NOT wasted. This is an estimate: check a trusted source (e.g. the UN FAO's
  // "Food Wastage Footprint" report) and write it in your journal.
  co2PerKgFood: 2.5,
};

// Names shown on the filter buttons and card labels
window.CATEGORIES = {
  bakery: "🥖 Bakery",
  supermarket: "🛒 Supermarket",
  hawker: "🍜 Hawker",
};

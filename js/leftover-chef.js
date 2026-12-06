// ===== Leftover Chef: saved AI recipes =====
//
// How this works:
//   1. I asked an AI tool (Claude) for recipes, using the prompt below.
//   2. I CHECKED every recipe myself (does it make sense? is it safe?).
//   3. The checked recipes are saved below.
//   4. My prompt and what I decided are in notes/prompt-journal.md.
//
// The site never calls an AI live and never needs an API key, so it works offline.

window.LEFTOVER_CHEF = {
  // Who checked the recipes (shown on every recipe card)
  checkedBy: "Emma",

  // The prompt I used. Visitors can read it with the "See the prompt" button.
  prompt:
    "You are a friendly chef helping kids and families in Singapore cook with leftover food from shops. " +
    "Suggest 1 simple recipe for each of these foods: croissants, bread, bananas, mixed vegetables, rice, " +
    "roast chicken, blueberry muffins, apples and dumplings. Also suggest 2 recipes that use two of the foods " +
    "together. For each recipe give a fun name, how long it takes, how easy it is, extra ingredients most homes " +
    "have, 4 short steps, and one sentence about how it saves food. Keep it safe for kids, and say when an adult " +
    "should help.",

  // Recipes for each food. The key is the food kind from KINDS in js/config.js.
  // Recipes that use TWO foods together join the ids with "+".
  recipes: {
    croissants: [
      {
        name: "Crispy Croissant French Toast",
        madeWith: "Claude",
        time: "15 min",
        difficulty: "Easy",
        extras: ["2 eggs", "a splash of milk", "a little butter"],
        steps: [
          "Cut each croissant in half.",
          "Whisk the eggs and milk in a bowl.",
          "Dip the croissant halves in the egg mix.",
          "With an adult, fry them in butter until golden on both sides.",
        ],
        saves: "Day-old croissants become a warm breakfast instead of rubbish.",
      },
    ],

    bread: [
      {
        name: "Cheesy Bread Pizza Toasts",
        madeWith: "Claude",
        time: "15 min",
        difficulty: "Easy",
        extras: ["tomato sauce or ketchup", "grated cheese", "toppings you like"],
        steps: [
          "Spread sauce on each slice of bread.",
          "Add cheese and toppings.",
          "With an adult, toast in a toaster oven for 5–8 minutes until the cheese melts.",
          "Let them cool for a minute: the cheese is hot!",
        ],
        saves: "Bread that's going stale turns into crunchy mini pizzas.",
      },
    ],

    bananas: [
      {
        name: "Banana \"Nice Cream\"",
        madeWith: "Claude",
        time: "10 min + 3 hours freezing",
        difficulty: "Easy",
        extras: ["nothing else needed!", "cocoa powder (optional)"],
        steps: [
          "Peel the bananas and slice them into coins.",
          "Freeze them for at least 3 hours.",
          "With an adult, blend the frozen slices until creamy.",
          "Eat it straight away, like soft-serve ice cream.",
        ],
        saves: "Spotty bananas become a healthy dessert.",
      },
    ],

    vegetables: [
      {
        name: "Easy Veggie Soup",
        madeWith: "Claude",
        time: "30 min",
        difficulty: "Easy",
        extras: ["1 stock cube", "water", "a pinch of salt and pepper"],
        steps: [
          "Wash the vegetables. An adult chops them into small pieces.",
          "Put them in a pot with water and the stock cube.",
          "With an adult, simmer for 15–20 minutes until soft.",
          "Eat it chunky, or an adult can blend it smooth.",
        ],
        saves: "Vegetables that look a bit tired still make a tasty soup.",
      },
    ],

    rice: [
      {
        name: "Rice Balls",
        madeWith: "Claude",
        time: "15 min",
        difficulty: "Easy",
        extras: ["a pinch of salt", "a small bowl of water", "a filling like tuna or chicken", "seaweed (optional)"],
        steps: [
          "With an adult, warm the rice until it's steaming hot, then let it cool until you can touch it.",
          "Wet your hands and rub on a pinch of salt.",
          "Take a scoop of rice, put a little filling in the middle, and squeeze it into a ball.",
          "Wrap it with seaweed if you like.",
        ],
        saves: "Leftover rice becomes a fun snack for school.",
      },
    ],

    chicken: [
      {
        name: "Chicken Wrap Rolls",
        madeWith: "Claude",
        time: "10 min",
        difficulty: "Easy",
        extras: ["wraps or bread", "lettuce", "a sauce like mayo"],
        steps: [
          "With an adult, take the chicken off the bones, checking carefully for small bones.",
          "Tear the chicken into small pieces.",
          "Put the chicken, lettuce and sauce on a wrap.",
          "Roll it up tightly and cut it in half.",
        ],
        saves: "Half a roast chicken makes lunch for the whole family.",
      },
    ],

    muffins: [
      {
        name: "Muffin Parfait Cups",
        madeWith: "Claude",
        time: "5 min",
        difficulty: "Easy",
        extras: ["yogurt", "fresh fruit"],
        steps: [
          "Crumble the muffins into small pieces.",
          "Spoon some yogurt into a cup.",
          "Add a layer of muffin crumbs, then some fruit.",
          "Repeat the layers and enjoy!",
        ],
        saves: "Muffins that are a bit dry become a yummy dessert.",
      },
    ],

    apples: [
      {
        name: "Warm Cinnamon Apples",
        madeWith: "Claude",
        time: "10 min",
        difficulty: "Easy",
        extras: ["cinnamon", "honey", "a splash of water"],
        steps: [
          "An adult cores and slices the apples.",
          "Put them in a microwave-safe bowl with water and cinnamon.",
          "With an adult, microwave for 2–3 minutes until soft. Careful, it's hot!",
          "Drizzle with honey and let it cool a little.",
        ],
        saves: "Apples that are going soft taste great warm.",
      },
    ],

    dumplings: [
      {
        name: "Crispy Pan-Fried Dumplings",
        madeWith: "Claude",
        time: "10 min",
        difficulty: "Medium",
        extras: ["a little oil", "water", "soy sauce"],
        steps: [
          "An adult heats a little oil in a pan.",
          "Put the dumplings in flat side down and fry for 2 minutes until golden.",
          "An adult adds a few spoons of water and covers the pan for 3 minutes. Watch out for splashes and steam!",
          "Serve with soy sauce for dipping.",
        ],
        saves: "Steamed dumplings get a crispy bottom, like new.",
      },
    ],

    // ===== Recipes that use two foods together =====
    "bananas+bread": [
      {
        name: "Banana Cinnamon Toast",
        madeWith: "Claude",
        time: "5 min",
        difficulty: "Easy",
        extras: ["a pinch of cinnamon"],
        steps: [
          "Toast the bread.",
          "Mash a ripe banana with a fork.",
          "Spread the banana on the toast.",
          "Sprinkle with cinnamon.",
        ],
        saves: "Uses up two leftovers in one quick breakfast.",
      },
    ],

    "rice+vegetables": [
      {
        name: "Rainbow Fried Rice",
        madeWith: "Claude",
        time: "20 min",
        difficulty: "Medium",
        extras: ["1 egg", "soy sauce", "a little oil"],
        steps: [
          "An adult chops the vegetables into small pieces.",
          "With an adult, heat oil in a pan and cook the vegetables for 3 minutes.",
          "Add the rice and stir until it's steaming hot all the way through.",
          "Push the rice to one side, scramble the egg, then mix everything with soy sauce.",
        ],
        saves: "Day-old rice is actually the best for fried rice!",
      },
    ],
  },
};

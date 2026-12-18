// ===== Demo play =====
// One button plays a short tour of 2ndServes' key features, all by itself:
// a shop lists food, a buyer reserves it, the shop marks it collected,
// the impact goes up, and Leftover Chef cooks up ideas.
//
// How it works:
// - Each step says which page to show, who is logged in, what to light up,
//   and (sometimes) a button to press, like a real visitor would.
// - The tour remembers where it is in sessionStorage, so it carries on
//   after it moves to another page.
// - Before it starts, it saves your data and starts from fresh demo data,
//   so it shows the same thing every time. When it ends, your data comes back.
//
// Start it with any button that has data-action="demo-play",
// or by opening a page with ?demo at the end (e.g. index.html?demo).
// Keys while it plays: → next, ← back, Space pause, Esc stop.

(() => {
  const STATE_KEY = "2ndserves-demo";
  const DATA_KEY = "2ndserves-data";
  const USER_KEY = "2ndserves-current-user";
  const STEP_TIME = 6000; // how long each step shows (milliseconds)

  // Demo accounts the tour logs in as (they are public, see login.html)
  const ACCOUNTS = {
    foodhero: "hero123",
    bakertan: "baker123",
  };

  // ===== The steps =====
  //  page   : which page (and part of it) to show
  //  as     : who is logged in (null = a guest)
  //  target : what to light up (a CSS selector)
  //  badge  : true to also light up the pink number in the side menu
  //  action : what the tour does on this step, like a visitor would
  const STEPS = [
    {
      page: "index.html", as: null, target: ".hero-content",
      title: "Welcome to 2ndServes 👋",
      text: "Shops sell their leftover food at a lower price, instead of throwing it away. Let's watch how it works!",
    },
    {
      page: "index.html", as: null, target: ".together .stats",
      title: "Our impact, live",
      text: "Food saved, CO₂ kept out of the air, and free meals for families. The numbers grow every time food is saved.",
    },
    {
      page: "shop.html#add", as: "bakertan", target: ".shop-form",
      title: "🏪 A shop lists leftover food",
      text: "It's closing time at Sunrise Bakery. Baker Tan types in the food, the price and the pickup time…",
      action: fillShopForm,
    },
    {
      page: "shop.html#add", as: "bakertan", target: ".shop-preview",
      title: "A live preview",
      text: "The shop sees the card exactly as buyers will, with the discount worked out automatically.",
    },
    {
      page: "food.html", as: "foodhero", target: '[data-card="food-croissants"]',
      title: "🙋 A buyer finds a bargain",
      text: "Now I'm FoodHero, a buyer. Butter croissants from Sunrise Bakery, 60% cheaper tonight!",
    },
    {
      page: "food.html", as: "foodhero", target: '[data-card="food-croissants"]',
      title: "Reserve with one tap",
      text: "One tap reserves it. Every 5 items helps give a free meal to a family in need 🎉",
      action: () => press('[data-card="food-croissants"] .food-button'),
    },
    {
      page: "me.html#pickups", as: "foodhero", target: ".waiting-list .res-item",
      title: "A pickup code and a countdown",
      text: "The buyer gets a pickup code, and a countdown shows when the shop closes.",
    },
    {
      page: "shop.html#pickups", as: "bakertan", target: ".pickup-list .res-item",
      title: "🏪 The shop sees who's coming",
      text: "Back at the bakery, the pink number on Pickups in the menu shows someone is on the way.",
      badge: true, // light up the pink number in the side menu too
    },
    {
      page: "shop.html#pickups", as: "bakertan", target: '[data-panel="pickups"]',
      title: "Collected!",
      text: "The buyer shows the code, and the shop marks it as collected. Food saved from the bin!",
      action: () => press(".pickup-list .collect-button"),
    },
    {
      page: "shop.html#overview", as: "bakertan", target: ".tier-box",
      title: "Shops grow a tier",
      text: "Tiers grow with the kilos of food saved, not money, so small shops can reach the top too.",
    },
    {
      page: "me.html#overview", as: "foodhero", target: ".impact-numbers",
      title: "🙋 My impact",
      text: "The buyer sees their food saved, CO₂ saved, money saved and free meals, all going up.",
    },
    {
      page: "chef.html", as: "foodhero", target: ".chef-box",
      title: "👩‍🍳 Leftover Chef",
      text: "Still have leftovers at home? Pick your food and Leftover Chef gives you recipe ideas.",
      action: cookCroissants,
      time: 8000,
    },
    {
      page: "shops.html", as: "foodhero", target: ".leaderboard",
      title: "Top food savers",
      text: "Every shop's food saved and tier, so everyone can see who's helping the most.",
    },
    {
      page: "about-ai.html", as: "foodhero", target: ".promise-grid",
      title: "Using AI responsibly",
      text: "AI helped make the recipes, but a person checks every one, and each one is labelled \"Made with AI\".",
    },
    {
      page: "index.html", as: null, target: null,
      title: "That's 2ndServes! 💚",
      text: "Together, we can give good food a second serve.",
      last: true,
    },
  ];

  // ===== Remembering where the tour is =====
  function readState() {
    try { return JSON.parse(sessionStorage.getItem(STATE_KEY)); } catch { return null; }
  }
  function writeState(state) {
    try { sessionStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* blocked */ }
  }

  const currentFile = () => location.pathname.split("/").pop() || "index.html";
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // ===== Start and stop =====
  function startDemo() {
    const old = readState();
    // Keep the visitor's own data, to put it back at the end
    let backup = old?.backup;
    if (!backup) {
      backup = { data: null, user: null };
      try { backup.data = localStorage.getItem(DATA_KEY); } catch { /* blocked */ }
      try { backup.user = sessionStorage.getItem(USER_KEY); } catch { /* blocked */ }
    }
    writeState({ step: 0, done: -1, playing: true, moving: true, backup });
    // Fresh demo data, so the tour looks the same every time
    try { localStorage.removeItem(DATA_KEY); } catch { /* blocked */ }
    Store.logOut();
    location.href = "index.html";
  }

  // Put the visitor's own data and login back, and forget the tour
  function endTour() {
    const state = readState();
    try { sessionStorage.removeItem(STATE_KEY); } catch { /* blocked */ }
    if (state?.backup) {
      try {
        if (state.backup.data) localStorage.setItem(DATA_KEY, state.backup.data);
        else localStorage.removeItem(DATA_KEY);
      } catch { /* blocked */ }
      try {
        if (state.backup.user) sessionStorage.setItem(USER_KEY, state.backup.user);
        else sessionStorage.removeItem(USER_KEY);
      } catch { /* blocked */ }
    }
  }

  function stopDemo() {
    endTour();
    location.href = "index.html";
  }

  // Start buttons (anywhere on the site)
  document.addEventListener("click", (event) => {
    if (!event.target.closest('[data-action="demo-play"]')) return;
    event.preventDefault();
    startDemo();
  });

  // index.html?demo starts it too (handy as a link on a slide)
  if (new URLSearchParams(location.search).has("demo")) {
    history.replaceState(null, "", location.pathname);
    startDemo();
    return;
  }

  const state = readState();
  if (!state) return; // no tour playing: nothing more to do

  // The tour changes pages by itself. If the visitor opened a page on their
  // own instead (Home, the menu, a link), the tour ends and they stay there.
  if (!state.moving && currentFile() !== STEPS[state.step].page.split("#")[0]) {
    endTour();
    location.reload(); // show the page with the visitor's own data and login
    return;
  }
  if (state.moving) {
    state.moving = false;
    writeState(state);
  }

  // ===== Things the tour does, like a visitor would =====

  // A round "finger" that moves to a button before pressing it
  function cursor() {
    let dot = document.querySelector(".tour-cursor");
    if (!dot) {
      document.body.insertAdjacentHTML("beforeend", `<div class="tour-cursor" aria-hidden="true"></div>`);
      dot = document.querySelector(".tour-cursor");
      dot.style.left = `${innerWidth / 2}px`;
      dot.style.top = `${innerHeight - 120}px`;
    }
    return dot;
  }

  async function moveTo(element) {
    const dot = cursor();
    const box = element.getBoundingClientRect();
    dot.classList.add("show");
    dot.style.left = `${box.left + box.width / 2}px`;
    dot.style.top = `${box.top + box.height / 2}px`;
    if (!reduceMotion) await wait(800);
  }

  async function press(selector, fast) {
    const button = document.querySelector(selector);
    if (!button || button.disabled) return;
    if (!fast) {
      await moveTo(button);
      const dot = cursor();
      dot.classList.remove("tap");
      void dot.offsetWidth; // restart the tap animation
      dot.classList.add("tap");
      await wait(200);
    }
    button.click();
    if (!fast) setTimeout(() => cursor().classList.remove("show"), 700);
  }

  async function typeInto(field, text, fast) {
    field.focus({ preventScroll: true });
    // Number boxes can't be typed one key at a time ("2." isn't a number yet)
    if (fast || reduceMotion || field.type === "number") {
      if (!fast) await wait(350);
      field.value = text;
    } else {
      field.value = "";
      for (const letter of text) {
        field.value += letter;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        await wait(45);
      }
    }
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  async function fillShopForm(fast) {
    const form = document.querySelector(".shop-form");
    if (!form) return;
    await typeInto(form.elements.foodName, "Chocolate cake (2 slices)", fast);
    await typeInto(form.elements.price, "6", fast);
    await typeInto(form.elements.salePrice, "2.5", fast);
    document.activeElement?.blur(); // so the arrow keys work for the tour again
  }

  async function cookCroissants(fast) {
    if (!document.querySelector('.chef-pick[data-id="croissants"].picked')) {
      await press('.chef-pick[data-id="croissants"]', fast);
      if (!fast) await wait(400);
    }
    await press(".chef-cook", fast);
    if (!fast) {
      await wait(1300);
      bringIntoView(document.querySelector(".chef-results"));
    }
  }

  // ===== Go to the right page, as the right person =====
  // Returns false if the page is about to change.
  function arrive(step) {
    const [file, hash = ""] = step.page.split("#");
    const me = Store.me();
    const rightPerson = step.as ? me?.loginId === step.as : !me;

    if (!rightPerson) {
      if (step.as) Store.logIn(step.as, ACCOUNTS[step.as]);
      else Store.logOut();
    }
    if (!rightPerson || currentFile() !== file) {
      state.moving = true;
      writeState(state);
      location.href = step.page;
      return false;
    }
    if (location.hash.slice(1) !== hash) {
      if (hash) location.hash = hash;
      else history.replaceState(null, "", location.pathname);
    }
    return true;
  }

  // ===== The box at the bottom and the spotlight =====
  document.documentElement.classList.add("tour-on");
  document.body.insertAdjacentHTML("beforeend", `
    <div class="tour-spot" aria-hidden="true" hidden></div>
    <section class="tour-card" role="region" aria-label="Demo play" aria-live="polite">
      <div class="tour-top">
        <span class="tour-badge">▶ Demo play</span>
        <span class="tour-count"></span>
        <button class="tour-close" type="button" aria-label="Stop the demo" title="Stop (Esc)">✕</button>
      </div>
      <h2 class="tour-title"></h2>
      <p class="tour-text"></p>
      <div class="tour-bar" aria-hidden="true"><div class="tour-bar-fill"></div></div>
      <div class="tour-controls">
        <button class="tour-back" type="button" title="Back (←)">← Back</button>
        <button class="tour-pause" type="button" title="Pause (Space)"></button>
        <button class="tour-next" type="button" title="Next (→)">Next →</button>
      </div>
    </section>
  `);
  const card = document.querySelector(".tour-card");
  const spot = document.querySelector(".tour-spot");
  const pauseButton = card.querySelector(".tour-pause");
  let timer = null;
  let busy = false;

  function step() { return STEPS[state.step]; }

  // Scroll so the part being shown sits in the space above the demo box
  function bringIntoView(element) {
    if (!element) return;
    const box = element.getBoundingClientRect();
    const free = card.getBoundingClientRect().top - 24;  // space above the demo box
    const headerRoom = 80;
    const top = box.height < free - headerRoom
      ? scrollY + box.top - (headerRoom + (free - headerRoom - box.height) / 2)
      : scrollY + box.top - headerRoom;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "instant" : "smooth" });
  }

  // Keep the spotlight on the target, even when the page moves or redraws
  function placeSpot() {
    const selector = step()?.target;
    const element = selector && document.querySelector(selector);
    const box = element?.getBoundingClientRect();
    if (!box || box.width === 0) {
      spot.hidden = true;
      return;
    }
    const gap = 10;
    spot.hidden = false;
    spot.style.left = `${box.left - gap}px`;
    spot.style.top = `${box.top - gap}px`;
    spot.style.width = `${box.width + gap * 2}px`;
    spot.style.height = `${box.height + gap * 2}px`;
  }
  setInterval(placeSpot, 250);
  addEventListener("scroll", placeSpot, { passive: true });
  addEventListener("resize", placeSpot);

  function drawCard() {
    const now = step();
    card.querySelector(".tour-count").textContent = `${state.step + 1} / ${STEPS.length}`;
    card.querySelector(".tour-title").textContent = now.title;
    card.querySelector(".tour-text").textContent = now.text;
    card.querySelector(".tour-back").disabled = state.step === 0;
    card.querySelector(".tour-next").textContent = now.last ? "Finish ✓" : "Next →";
    pauseButton.textContent = now.last ? "↻ Play again" : state.playing ? "❚❚ Pause" : "▶ Play";
    card.classList.toggle("is-paused", !state.playing);
    card.classList.toggle("is-last", Boolean(now.last));
    // Steps with "badge" also light up the pink number in the menu
    document.documentElement.classList.toggle("tour-badge", Boolean(now.badge));
    card.querySelector(".tour-bar-fill").style.width = `${((state.step + 1) / STEPS.length) * 100}%`;
  }

  // Do this step's action now (if it hasn't been done yet)
  async function doAction(fast) {
    const now = step();
    if (!now.action || state.done >= state.step) return;
    state.done = state.step;
    writeState(state);
    await now.action(fast);
  }

  function setTimer() {
    clearTimeout(timer);
    if (!state.playing || step().last) return;
    timer = setTimeout(() => go(1), step().time || STEP_TIME);
  }

  async function go(change) {
    if (busy) return;
    busy = true;
    clearTimeout(timer);
    if (change > 0) await doAction(true); // skipped ahead: still do it, quickly
    state.step = Math.max(0, Math.min(STEPS.length - 1, state.step + change));
    writeState(state);
    busy = false;
    show();
  }

  async function show() {
    if (!arrive(step())) return; // going to another page; the tour carries on there
    drawCard();

    // Wait a moment for the page to draw, then bring the target into view
    await wait(300);
    const selector = step().target;
    bringIntoView(selector && document.querySelector(selector));
    placeSpot();
    // Pages can still grow a little as they finish drawing: check again
    setTimeout(() => bringIntoView(selector && document.querySelector(selector)), 900);

    setTimer();
    if (step().action && state.done < state.step) {
      await wait(reduceMotion ? 300 : 1200);
      busy = true;
      await doAction(false);
      busy = false;
      placeSpot();
    }
  }

  // ===== Controls =====
  card.querySelector(".tour-close").addEventListener("click", stopDemo);
  card.querySelector(".tour-back").addEventListener("click", () => go(-1));
  card.querySelector(".tour-next").addEventListener("click", () => (step().last ? stopDemo() : go(1)));
  pauseButton.addEventListener("click", togglePause);

  function togglePause() {
    if (step().last) return startDemo();
    state.playing = !state.playing;
    writeState(state);
    drawCard();
    setTimer();
  }

  document.addEventListener("keydown", (event) => {
    if (event.target.closest("input, select, textarea")) return;
    if (event.key === "ArrowRight") { event.preventDefault(); step().last ? stopDemo() : go(1); }
    else if (event.key === "ArrowLeft") { event.preventDefault(); go(-1); }
    else if (event.key === " ") { event.preventDefault(); togglePause(); }
    else if (event.key === "Escape") { event.preventDefault(); stopDemo(); }
  });

  show();
})();

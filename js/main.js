// ===== Shared parts that every page needs =====
// The basket (My reservations) and the pop-up message are the same on every
// page, so they're written once here instead of copied into each HTML file.
document.body.insertAdjacentHTML("beforeend", `
  <button class="basket-button" aria-expanded="false" aria-controls="basket" hidden>
    <span aria-hidden="true">🛍️</span>
    <span class="basket-label">My reservations</span>
    <span class="basket-count">0</span>
  </button>

  <div class="basket-backdrop"></div>

  <aside id="basket" class="basket" aria-label="My reservations" aria-hidden="true">
    <div class="basket-header">
      <h2>My reservations</h2>
      <button class="basket-close" aria-label="Close">✕</button>
    </div>

    <p class="basket-empty">Nothing reserved yet. <a href="food.html">Pick something from tonight's food!</a></p>
    <ul class="basket-list"></ul>

    <div class="basket-summary">
      <p><span>Total to pay</span> <strong class="basket-total">S$0.00</strong></p>
      <p class="basket-saved"><span>You save</span> <strong class="basket-savings">S$0.00</strong></p>
      <p class="basket-food-saved"><span>🌏 Food saved from the bin</span> <strong class="basket-kg">0 kg</strong></p>
      <p class="basket-tip">💡 Pay when you collect your food at the shop.</p>
      <a class="button basket-chef" href="chef.html">🍳 Ask Leftover Chef what to cook</a>
      <button class="link-button basket-clear">Clear all</button>
    </div>
  </aside>

  <div class="toast" role="status" aria-live="polite"></div>
`);

// ===== Keep exploring: buttons to the other pages =====
// On every page except Home, add "← Back to home" at the top, and at the
// bottom some big buttons to the other pages, with the next one marked
// "Next stop", like going to the next slide.
const SITE_PAGES = [
  { href: "food.html",  emoji: "🛍️", title: "Tonight's food", text: "Reserve good food at a lower price", style: "explore-food" },
  { href: "chef.html",  emoji: "👩‍🍳", title: "Leftover Chef",  text: "Get recipe ideas for your food",     style: "explore-chef" },
  { href: "shops.html", emoji: "🏪", title: "For shops",      text: "List your leftover food",            style: "explore-shops" },
  { href: "about-ai.html", emoji: "🤖", title: "How we use AI", text: "See how AI helped, and its limits", style: "explore-ai" },
];

const currentPage = location.pathname.split("/").pop() || "index.html";
const mainArea = document.querySelector("main");

// Remember which pages were seen during THIS visit (sessionStorage forgets
// when the tab is closed, so every new visitor starts fresh).
const VISITED_KEY = "2ndserves-visited";
let visited = [];
try { visited = JSON.parse(sessionStorage.getItem(VISITED_KEY)) || []; } catch { /* blocked: start empty */ }

// Pressing refresh starts a fresh visit (no "Seen" badges).
// Clicking between pages still remembers.
const howWeGotHere = performance.getEntriesByType("navigation")[0]?.type;
if (howWeGotHere === "reload") {
  visited = [];
  try { sessionStorage.setItem(VISITED_KEY, "[]"); } catch { /* not saved, that's OK */ }
}
if (SITE_PAGES.some((page) => page.href === currentPage) && !visited.includes(currentPage)) {
  visited.push(currentPage);
  try { sessionStorage.setItem(VISITED_KEY, JSON.stringify(visited)); } catch { /* not saved, that's OK */ }
}
const wasSeen = (href) => visited.includes(href);

// Home page: put a "Seen ✓" badge on the big buttons already visited
for (const card of document.querySelectorAll(".explore .explore-card")) {
  if (wasSeen(card.getAttribute("href"))) {
    card.classList.add("seen");
    card.insertAdjacentHTML("afterbegin", `<span class="seen-badge">Seen ✓</span>`);
  }
}

if (currentPage !== "index.html" && mainArea) {
  // The other pages, starting with the one after this page (and going round)
  const here = SITE_PAGES.findIndex((page) => page.href === currentPage);
  const others = here === -1
    ? SITE_PAGES
    : [...SITE_PAGES.slice(here + 1), ...SITE_PAGES.slice(0, here)];

  // "Next stop" = the first page not seen yet
  const nextStop = others.find((page) => !wasSeen(page.href));
  const seenAll = !nextStop;

  const cards = others.map((page) => {
    const seen = wasSeen(page.href);
    let badge = "";
    if (page === nextStop) badge = `<span class="next-badge">Next stop ✨</span>`;
    else if (seen) badge = `<span class="seen-badge">Seen ✓</span>`;

    return `
      <a class="explore-card ${page.style} ${seen ? "seen" : ""}" href="${page.href}">
        ${badge}
        <span class="explore-emoji" aria-hidden="true">${page.emoji}</span>
        <span class="explore-title">${page.title}</span>
        <span class="explore-text">${seen ? "Want to look again? 👀" : page.text}</span>
        <span class="explore-go" aria-hidden="true">${seen ? "↺" : "→"}</span>
      </a>
    `;
  }).join("");

  const heading = seenAll ? "🎉 You've seen it all!" : "🌱 Keep exploring";
  const subtitle = seenAll
    ? "Want to look again? Pick a page below, or head back home."
    : "There's more to discover. Where to next?";

  mainArea.insertAdjacentHTML("afterbegin", `<a class="back-home" href="index.html">← Back to home</a>`);
  mainArea.insertAdjacentHTML("beforeend", `
    <section class="keep-exploring ${seenAll ? "seen-all" : ""}">
      <h2>${heading}</h2>
      <p class="muted">${subtitle}</p>
      <div class="explore-grid count-${others.length}">${cards}</div>
      <div class="explore-actions">
        <a class="button back-home-button" href="index.html">🏠 Back to home</a>
        <button class="button share-button">📣 Tell a friend</button>
      </div>
    </section>
  `);
}

// ===== Tell a friend (share button) =====
// From the poster's "Small Risks": "People may not know about it."
// On phones this opens the normal share menu (WhatsApp, Messages...).
// On computers it copies the link instead.
document.addEventListener("click", async (event) => {
  if (!event.target.closest(".share-button")) return;

  const link = new URL("index.html", location.href).href;
  const message = "2ndServes: good food from local shops at a lower price, instead of throwing it away! 🌏";

  if (navigator.share) {
    try {
      await navigator.share({ title: "2ndServes", text: message, url: link });
    } catch { /* the visitor closed the share menu, that's fine */ }
    return;
  }

  try {
    await navigator.clipboard.writeText(`${message} ${link}`);
    showToast("📋 Link copied! Paste it to a friend.");
  } catch {
    showToast(`Share this link: ${link}`);
  }
});

// ===== Mobile menu =====
const navToggle = document.querySelector(".nav-toggle");
const nav = document.querySelector(".site-nav");

if (navToggle && nav) {
  navToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

// ===== Scroll-in animation =====
// When an element with class="reveal" scrolls into view, add "visible"
// so the CSS fades it in. Each one only animates once.
const revealObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      }
    }, { threshold: 0.15 })
  : null;

function watchReveal(elements) {
  elements.forEach((element) => {
    if (revealObserver) {
      revealObserver.observe(element);
    } else {
      element.classList.add("visible"); // very old browser: just show it
    }
  });
}

watchReveal(document.querySelectorAll(".reveal"));

// ===== Saving data in the browser (localStorage) =====
// localStorage can be blocked in private windows, so always use these helpers.
function loadData(key, defaultValue) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not saved — the site still works, it just won't remember.
  }
}

// ===== Food added by shops (from the "For shops" form) =====
// Saved in the browser and added to the end of tonight's food list.
const SHOP_FOOD_KEY = "2ndserves-shop-food";
let shopFood = loadData(SHOP_FOOD_KEY, []);
if (window.FOOD) window.FOOD.push(...shopFood);

// ===== My reservations =====
// Saved in the browser as { foodId: howMany }, e.g. { croissants: 2, bananas: 1 }
const RESERVATIONS_KEY = "2ndserves-reservations";
let reservations = loadData(RESERVATIONS_KEY, {});

function findFood(id) {
  return window.FOOD.find((item) => item.id === id);
}

function reservedCount(id) {
  return reservations[id] || 0;
}

// How many are still available after the visitor's own reservations
function leftFor(item) {
  return item.left - reservedCount(item.id);
}

function reserve(id) {
  const item = findFood(id);
  if (!item || leftFor(item) <= 0) return;

  reservations[id] = reservedCount(id) + 1;
  saveData(RESERVATIONS_KEY, reservations);
  showToast(`✅ Reserved! Collect at ${item.shop}, ${item.pickup}.`);
  refresh(); // may show a "free meal" message instead, if one was just earned
  bounceBasket();
}

function unreserve(id) {
  if (!reservations[id]) return;

  reservations[id] -= 1;
  if (reservations[id] <= 0) delete reservations[id];
  saveData(RESERVATIONS_KEY, reservations);
  refresh();
}

function clearReservations() {
  reservations = {};
  saveData(RESERVATIONS_KEY, reservations);
  refresh();
}

// ===== Tonight's food =====
const foodGrid = document.querySelector("#food-grid");
const filterBar = document.querySelector(".filters");
let currentCategory = "all";

// 7.5 -> "S$7.50"
function money(amount) {
  return "S$" + amount.toFixed(2);
}

// ===== Pickup countdown =====
// Reads a pickup time like "8:00 – 9:00 pm" and works out today's start and end.
function pickupWindow(pickupText) {
  const times = [...pickupText.matchAll(/(\d{1,2}):(\d{2})\s*(am|pm)?/gi)];
  if (times.length < 2) return null;

  const endSuffix = (times[1][3] || "pm").toLowerCase();
  const toDate = (match, suffix) => {
    let hour = Number(match[1]) % 12;
    if (suffix === "pm") hour += 12;
    const date = new Date();
    date.setHours(hour, Number(match[2]), 0, 0);
    return date;
  };
  return {
    start: toDate(times[0], (times[0][3] || endSuffix).toLowerCase()),
    end: toDate(times[1], endSuffix),
  };
}

// 95 minutes -> "1h 35m", 20 minutes -> "20 min"
function duration(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

// What the countdown should say right now
function countdown(pickupText) {
  const slot = pickupWindow(pickupText);
  if (!slot) return { text: "", state: "" };

  const now = new Date();
  const minutesTo = (date) => Math.max(1, Math.ceil((date - now) / 60000));

  if (now < slot.start) return { text: `⏳ Pickup opens in ${duration(minutesTo(slot.start))}`, state: "soon" };
  if (now < slot.end)   return { text: `⏰ Collect now! Closes in ${duration(minutesTo(slot.end))}`, state: "now" };
  return { text: "🌙 Pickup closed for tonight. Back tomorrow!", state: "closed" };
}

function countdownHTML(pickupText) {
  const { text, state } = countdown(pickupText);
  return text ? `<p class="countdown countdown-${state}" data-pickup="${escapeHTML(pickupText)}">${text}</p>` : "";
}

// Update every countdown on the page every 30 seconds
setInterval(() => {
  for (const element of document.querySelectorAll(".countdown")) {
    const { text, state } = countdown(element.dataset.pickup);
    element.textContent = text;
    element.className = `countdown countdown-${state}`;
  }
}, 30000);

// Builds the HTML for one food card.
// animate = true: the card slides in when scrolled to (first time only).
function foodCard(item, animate) {
  const percentOff = Math.round((1 - item.salePrice / item.price) * 100);
  const left = leftFor(item);
  const mine = reservedCount(item.id);
  const fewLeft = left > 0 && left <= 3;

  let leftText = `${left} left`;
  if (left === 0) leftText = "Sold out";
  else if (fewLeft) leftText = `🔥 Only ${left} left`;

  return `
    <article class="food-card cat-${item.category} reveal ${animate ? "" : "visible"} ${left === 0 ? "sold-out" : ""}" data-card="${item.id}">
      <span class="discount">-${percentOff}%</span>
      <p class="food-emoji" aria-hidden="true">${escapeHTML(item.emoji)}</p>
      <p class="food-tag">${window.CATEGORIES[item.category]}${item.isNew ? ` <span class="new-badge">New</span>` : ""}</p>
      <h3>${escapeHTML(item.name)}</h3>
      <p class="food-shop">${escapeHTML(item.shop)} · ${escapeHTML(item.area)}</p>
      <p class="food-price">
        <span class="price-new">${money(item.salePrice)}</span>
        <s class="price-old">${money(item.price)}</s>
      </p>
      <p class="food-meta">
        <span>🕗 ${escapeHTML(item.pickup)}</span>
        <span class="${fewLeft || left === 0 ? "few-left" : ""}">${leftText}</span>
      </p>
      ${countdownHTML(item.pickup)}
      ${mine > 0 ? `<p class="my-count">✓ You reserved ${mine}</p>` : ""}
      <button class="button food-button" data-id="${item.id}" ${left === 0 ? "disabled" : ""}>
        ${left === 0 ? "Sold out" : mine > 0 ? "Reserve 1 more" : "Reserve"}
      </button>
    </article>
  `;
}

// Shows the cards for one category ("all" shows everything)
function showFood(category, animate = true) {
  currentCategory = category;
  const items = category === "all"
    ? window.FOOD
    : window.FOOD.filter((item) => item.category === category);

  foodGrid.innerHTML = items.map((item) => foodCard(item, animate)).join("");
  if (animate) watchReveal(foodGrid.querySelectorAll(".reveal"));
}

// Redraw everything that depends on reservations
function refresh() {
  if (foodGrid) showFood(currentCategory, false);
  updateBasket();
  updateImpact();
  syncChefPicks();
}

// ===== Your impact =====
// Works out the visitor's impact from their reservations
function calcImpact() {
  let items = 0;
  let kg = 0;
  let money = 0;

  for (const [id, qty] of Object.entries(reservations)) {
    const item = findFood(id);
    if (!item) continue;
    items += qty;
    kg += (item.weight || 0) * qty;
    money += (item.price - item.salePrice) * qty;
  }

  const perMeal = window.IMPACT.reservationsPerFreeMeal;
  return {
    items,
    kg,
    co2: kg * window.IMPACT.co2PerKgFood,
    money,
    meals: Math.floor(items / perMeal),
    towardNextMeal: items % perMeal,
  };
}

const impactSection = document.querySelector("#impact");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let impactSeen = false;   // numbers start counting once you scroll to them
let lastMeals = null;     // to notice when a new free meal is earned

// Shows a number with its S$ / kg and the right decimals, e.g. "1.4 kg"
function formatStat(element, value) {
  const decimals = Number(element.dataset.decimals || 0);
  return (element.dataset.prefix || "") + value.toFixed(decimals) + (element.dataset.suffix || "");
}

// Makes a number count up (or down) smoothly to its new value
function countTo(element, target) {
  const start = Number(element.dataset.value || 0);
  element.dataset.value = target;
  const runId = Number(element.dataset.run || 0) + 1;
  element.dataset.run = runId;

  if (reduceMotion || start === target) {
    element.textContent = formatStat(element, target);
    return;
  }

  const duration = 900;
  const startTime = performance.now();
  function step(now) {
    if (Number(element.dataset.run) !== runId) return; // a newer count took over
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);        // fast start, gentle stop
    element.textContent = formatStat(element, start + (target - start) * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function updateImpact() {
  if (!impactSection) return;
  const impact = calcImpact();
  const perMeal = window.IMPACT.reservationsPerFreeMeal;

  // A new free meal was just earned: celebrate!
  if (lastMeals !== null && impact.meals > lastMeals) {
    showToast("🎉 Thank you! You helped donate a free meal to a family in need.");
    confetti();
  }
  lastMeals = impact.meals;

  if (!impactSeen) return;

  for (const element of impactSection.querySelectorAll("[data-stat]")) {
    countTo(element, impact[element.dataset.stat]);
  }

  // Progress bar towards the next free meal
  const justEarned = impact.towardNextMeal === 0 && impact.meals > 0;
  const filled = justEarned ? perMeal : impact.towardNextMeal;
  impactSection.querySelector(".progress-fill").style.width = `${(filled / perMeal) * 100}%`;
  impactSection.querySelector(".progress-bar").setAttribute("aria-valuenow", filled);

  const needed = perMeal - impact.towardNextMeal;
  let message = `Reserve ${perMeal} items and we donate a free meal to a family in need.`;
  if (justEarned) message = `🎉 You helped donate a free meal! Reserve ${perMeal} more for another one.`;
  else if (impact.items > 0) message = `Only ${needed} more ${needed === 1 ? "item" : "items"} until we donate a free meal! 🍽️`;
  impactSection.querySelector(".meal-text").textContent = message;
}

// Start counting when the impact section scrolls into view
if (impactSection && "IntersectionObserver" in window) {
  const impactObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      impactSeen = true;
      updateImpact();
      impactObserver.disconnect();
    }
  }, { threshold: 0.3 });
  impactObserver.observe(impactSection);
} else {
  impactSeen = true;
}

// A little burst of emojis in the middle of the screen
function confetti() {
  if (reduceMotion) return;
  const pieces = ["🎉", "🍽️", "💚", "✨", "🥳", "🌱"];
  for (let i = 0; i < 16; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.textContent = pieces[i % pieces.length];
    const angle = (i / 16) * Math.PI * 2;
    const distance = 120 + Math.random() * 120;
    piece.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
    piece.style.setProperty("--y", `${Math.sin(angle) * distance}px`);
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 1300);
  }
}

// ===== Basket (My reservations panel) =====
const basketButton = document.querySelector(".basket-button");
const basketPanel = document.querySelector(".basket");
const basketBackdrop = document.querySelector(".basket-backdrop");
const basketList = document.querySelector(".basket-list");

function updateBasket() {
  if (!basketButton) return;

  const ids = Object.keys(reservations).filter((id) => findFood(id));
  let count = 0;
  let total = 0;
  let savings = 0;

  basketList.innerHTML = ids.map((id) => {
    const item = findFood(id);
    const qty = reservations[id];
    count += qty;
    total += item.salePrice * qty;
    savings += (item.price - item.salePrice) * qty;

    return `
      <li class="basket-item">
        <span class="basket-emoji" aria-hidden="true">${escapeHTML(item.emoji)}</span>
        <div class="basket-info">
          <p class="basket-name">${qty} × ${escapeHTML(item.name)}</p>
          <p class="basket-where">${escapeHTML(item.shop)} · 🕗 ${escapeHTML(item.pickup)}</p>
        </div>
        <div class="basket-right">
          <p class="basket-price">${money(item.salePrice * qty)}</p>
          <button class="link-button basket-remove" data-id="${id}" aria-label="Remove one ${escapeHTML(item.name)}">Remove</button>
        </div>
      </li>
    `;
  }).join("");

  document.querySelector(".basket-count").textContent = count;
  document.querySelector(".basket-total").textContent = money(total);
  document.querySelector(".basket-savings").textContent = money(savings);
  document.querySelector(".basket-kg").textContent = calcImpact().kg.toFixed(1) + " kg";
  basketPanel.classList.toggle("is-empty", count === 0);
  basketButton.hidden = count === 0 && !basketPanel.classList.contains("open");
}

function openBasket() {
  basketPanel.classList.add("open");
  basketBackdrop.classList.add("open");
  basketPanel.setAttribute("aria-hidden", "false");
  basketButton.setAttribute("aria-expanded", "true");
  basketPanel.querySelector(".basket-close").focus();
}

function closeBasket() {
  basketPanel.classList.remove("open");
  basketBackdrop.classList.remove("open");
  basketPanel.setAttribute("aria-hidden", "true");
  basketButton.setAttribute("aria-expanded", "false");
  updateBasket();
}

function bounceBasket() {
  basketButton.classList.remove("bounce");
  void basketButton.offsetWidth; // restart the animation
  basketButton.classList.add("bounce");
}

if (basketButton && basketPanel) {
  basketButton.addEventListener("click", openBasket);
  basketBackdrop.addEventListener("click", closeBasket);
  basketPanel.querySelector(".basket-close").addEventListener("click", closeBasket);
  basketPanel.querySelector(".basket-clear").addEventListener("click", clearReservations);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && basketPanel.classList.contains("open")) closeBasket();
  });

  basketList.addEventListener("click", (event) => {
    const removeButton = event.target.closest(".basket-remove");
    if (removeButton) unreserve(removeButton.dataset.id);
  });
}

// ===== Toast (small pop-up message) =====
const toast = document.querySelector(".toast");
let toastTimer;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

if (foodGrid && filterBar && window.FOOD) {
  // Add one filter button per category
  for (const [key, label] of Object.entries(window.CATEGORIES)) {
    const button = document.createElement("button");
    button.className = "filter";
    button.dataset.category = key;
    button.setAttribute("aria-pressed", "false");
    button.textContent = label;
    filterBar.appendChild(button);
  }

  // When a filter is clicked, highlight it and show only that category
  filterBar.addEventListener("click", (event) => {
    const clicked = event.target.closest(".filter");
    if (!clicked) return;

    for (const button of filterBar.querySelectorAll(".filter")) {
      const isActive = button === clicked;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    }
    showFood(clicked.dataset.category);
  });

  // When a Reserve button is clicked
  foodGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".food-button");
    if (button && !button.disabled) reserve(button.dataset.id);
  });

  showFood("all");

  // Coming from "See it in tonight's food" on the shops page: make the new card glow
  const newId = new URLSearchParams(location.search).get("new");
  const newCard = newId && foodGrid.querySelector(`[data-card="${CSS.escape(newId)}"]`);
  if (newCard) {
    newCard.classList.add("visible", "just-added");
    setTimeout(() => newCard.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
  }
}

updateBasket();
updateImpact();

// ===== Leftover Chef =====
const chefSection = document.querySelector("#chef");
const chefPicks = document.querySelector(".chef-picks");
const chefResults = document.querySelector(".chef-results");
const chefData = window.LEFTOVER_CHEF;
const picked = new Set();      // ids of the foods the visitor chose

// Makes text safe to put inside HTML (so a "<" in a recipe can't break the page)
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Draw one button per food, highlighted if it's picked
function drawChefPicks() {
  chefPicks.innerHTML = window.FOOD.map((item) => `
    <button class="chef-pick ${picked.has(item.id) ? "picked" : ""}"
            data-id="${item.id}" aria-pressed="${picked.has(item.id)}">
      <span aria-hidden="true">${escapeHTML(item.emoji)}</span> ${escapeHTML(item.name.replace(/ \(.*\)/, ""))}
    </button>
  `).join("");
}

// Reserved food is picked automatically
function syncChefPicks() {
  if (!chefSection) return;
  for (const id of Object.keys(reservations)) picked.add(id);
  drawChefPicks();
}

// Finds saved recipes where ALL the foods in the key are picked.
// Recipes that use two foods together come first.
function findRecipes() {
  const matches = [];
  for (const [key, recipes] of Object.entries(chefData.recipes)) {
    const ids = key.split("+");
    if (ids.every((id) => picked.has(id))) {
      for (const recipe of recipes) matches.push({ ids, recipe });
    }
  }
  return matches.sort((a, b) => b.ids.length - a.ids.length);
}

function recipeCard({ ids, recipe }) {
  const emojis = ids.map((id) => escapeHTML(findFood(id)?.emoji || "")).join(" + ");
  return `
    <article class="recipe">
      <p class="recipe-uses">Uses: ${emojis}</p>
      <h3>${escapeHTML(recipe.name)}</h3>
      <p class="recipe-meta">
        <span>⏱️ ${escapeHTML(recipe.time)}</span>
        <span class="recipe-level">${escapeHTML(recipe.difficulty)}</span>
      </p>
      <p class="recipe-extras"><strong>You'll also need:</strong> ${recipe.extras.map(escapeHTML).join(", ")}</p>
      <ol class="recipe-steps">
        ${recipe.steps.map((step) => `<li>${escapeHTML(step)}</li>`).join("")}
      </ol>
      <p class="recipe-saves">🌱 ${escapeHTML(recipe.saves)}</p>
      <p class="recipe-credit">✨ Made with ${escapeHTML(recipe.madeWith)} · checked by ${escapeHTML(chefData.checkedBy)}</p>
    </article>
  `;
}

function showRecipes() {
  if (picked.size === 0) {
    chefResults.innerHTML = `<p class="chef-message">👆 Pick at least one food first!</p>`;
    return;
  }

  const matches = findRecipes();

  // Foods that have no saved recipe yet
  const learned = new Set(Object.keys(chefData.recipes).flatMap((key) => key.split("+")));
  const notLearned = [...picked].filter((id) => !learned.has(id)).map(findFood).filter(Boolean);

  let html = "";
  if (matches.length > 0) {
    html += `<div class="recipes">${matches.map(recipeCard).join("")}</div>`;
  } else {
    html += `<p class="chef-message">🤔 Leftover Chef has no recipes for that yet.</p>`;
  }
  if (notLearned.length > 0) {
    html += `<p class="chef-note">Still learning: ${notLearned.map((item) => `${escapeHTML(item.emoji)} ${escapeHTML(item.name)}`).join(", ")}</p>`;
  }
  chefResults.innerHTML = html;
}

if (chefSection && chefData && window.FOOD) {
  chefSection.querySelector(".chef-prompt-text").textContent = chefData.prompt;
  syncChefPicks();

  chefPicks.addEventListener("click", (event) => {
    const button = event.target.closest(".chef-pick");
    if (!button) return;
    const id = button.dataset.id;
    if (picked.has(id)) picked.delete(id);
    else picked.add(id);
    drawChefPicks();
  });

  // Short "cooking" animation, then show the saved recipes
  chefSection.querySelector(".chef-cook").addEventListener("click", () => {
    chefResults.innerHTML = `<p class="chef-loading"><span class="pan" aria-hidden="true">🍳</span> Finding recipes…</p>`;
    setTimeout(showRecipes, reduceMotion ? 0 : 900);
  });
}

// "Ask Leftover Chef" button in the basket: close the panel, then scroll to the chef
const basketChefLink = document.querySelector(".basket-chef");
if (basketChefLink) basketChefLink.addEventListener("click", closeBasket);

// ===== For shops: list leftover food =====
const shopForm = document.querySelector(".shop-form");
const shopPreview = document.querySelector(".shop-preview");
const shopError = document.querySelector(".form-error");
const shopResetButton = document.querySelector(".shop-reset");
const shopSuccess = document.querySelector(".form-success");

// "20:30" -> "8:30 pm"
function niceTime(value) {
  const [hours, minutes] = value.split(":").map(Number);
  const suffix = hours >= 12 ? "pm" : "am";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

// Turns what's typed in the form into a food item (like the ones in food-data.js)
function itemFromForm() {
  const form = new FormData(shopForm);
  const text = (field) => String(form.get(field) || "").trim();
  const number = (field) => Number(form.get(field)) || 0;

  return {
    id: "shop-" + Date.now(),
    emoji: text("emoji"),
    name: text("foodName") || "Your food",
    shop: text("shop") || "Your shop",
    area: text("area") || "Your area",
    category: text("category"),
    price: number("price"),
    salePrice: number("salePrice"),
    pickup: `${niceTime(text("pickupFrom") || "20:00")} – ${niceTime(text("pickupTo") || "21:00")}`,
    left: Math.max(1, Math.round(number("left"))),
    weight: number("weight"),
    isNew: true,
  };
}

// Returns a friendly message if something is wrong, or "" if it's all OK
function checkItem(item) {
  const field = (name) => shopForm.elements.namedItem(name).value.trim();
  if (!field("shop")) return "Please type your shop name.";
  if (!field("area")) return "Please type your area.";
  if (!field("foodName")) return "Please say what the food is.";
  if (item.price <= 0) return "Please type the normal price.";
  if (item.salePrice <= 0) return "Please type the 2ndServes price.";
  if (item.salePrice >= item.price) return "The 2ndServes price should be lower than the normal price.";
  if (field("pickupTo") <= field("pickupFrom")) return "\"Pickup until\" should be later than \"Pickup from\".";
  return "";
}

// Live preview: shows the card exactly as customers will see it
function updatePreview() {
  const item = itemFromForm();
  if (item.price <= 0) item.price = 6;              // example numbers until typed
  if (item.salePrice <= 0 || item.salePrice >= item.price) item.salePrice = item.price / 2;
  shopPreview.innerHTML = foodCard(item, false);
  shopPreview.querySelector(".food-button").disabled = true;
}

function updateShopResetButton() {
  shopResetButton.hidden = shopFood.length === 0;
}

if (shopForm && window.FOOD) {
  shopForm.addEventListener("input", () => {
    shopError.textContent = "";
    shopSuccess.textContent = "";
    updatePreview();
  });

  shopForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const item = itemFromForm();
    const problem = checkItem(item);
    if (problem) {
      shopError.textContent = "⚠️ " + problem;
      return;
    }

    // Save it and add it to tonight's food
    shopFood.push(item);
    saveData(SHOP_FOOD_KEY, shopFood);
    window.FOOD.push(item);

    shopForm.reset();
    updatePreview();
    updateShopResetButton();

    // Tell the shop it worked, with a link to see the new card
    shopSuccess.innerHTML = `✅ Listed! <a href="food.html?new=${item.id}">See it in tonight's food →</a>`;
    showToast(`🎉 "${item.name}" is now in tonight's food.`);
  });

  // Remove every listing added with the form (handy before a demo)
  shopResetButton.addEventListener("click", () => {
    const ids = new Set(shopFood.map((item) => item.id));
    window.FOOD = window.FOOD.filter((item) => !ids.has(item.id));
    for (const id of ids) {
      delete reservations[id];
      picked.delete(id);
    }
    shopFood = [];
    saveData(SHOP_FOOD_KEY, shopFood);
    saveData(RESERVATIONS_KEY, reservations);
    updateShopResetButton();
    refresh();
    showToast("Removed the food you added.");
  });

  updatePreview();
  updateShopResetButton();
}

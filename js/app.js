// ===== Shared parts that every page needs =====
// Every page loads js/config.js, js/store.js and then this file.
// It draws the parts that are the same on every page, and has small
// helpers (money, food cards, tiers...) that the page scripts use.

const currentPage = location.pathname.split("/").pop() || "index.html";

// Send people who aren't logged in to the login page, then bring them back here
function goToLogin() {
  location.href = `login.html?next=${encodeURIComponent(currentPage + location.search)}`;
}

// ===== Small helpers =====

// Makes text safe to put inside HTML (so a "<" in a food name can't break the page)
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

// 7.5 -> "S$7.50"
function money(amount) {
  return "S$" + Number(amount || 0).toFixed(2);
}

// 1.25 -> "1.3 kg"
function kg(amount) {
  return Number(amount || 0).toFixed(1) + " kg";
}

function co2For(kgOfFood) {
  return Number(kgOfFood || 0) * IMPACT.co2PerKgFood;
}

function carKmFor(kgOfCo2) {
  return Math.round(Number(kgOfCo2 || 0) / IMPACT.co2PerCarKm);
}

function carLineText(kgOfCo2) {
  const km = carKmFor(kgOfCo2);
  return km > 0 ? `🚗 That's about the same CO₂ as driving a car for ${km.toLocaleString()} km!` : "";
}

// "20:30" -> "8:30 pm"
function niceTime(value) {
  const [hours, minutes] = String(value).split(":").map(Number);
  const suffix = hours >= 12 ? "pm" : "am";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function pickupText(from, to) {
  return `${niceTime(from)} – ${niceTime(to)}`;
}

// A short code the buyer shows at the shop, e.g. "7F3A"
function pickupCode(reservationId) {
  let number = 0;
  for (const letter of String(reservationId)) number = (number * 31 + letter.charCodeAt(0)) % 1679616;
  return number.toString(36).toUpperCase().padStart(4, "0");
}

// Shows a message when something isn't allowed (the store says why)
function tryAction(action) {
  try {
    return action();
  } catch (error) {
    showToast("⚠️ " + error.message);
    return undefined;
  }
}

// ===== Tiers =====
// Which tier someone is in, and how far to the next one
function tierFor(kgSaved, tiers) {
  let index = 0;
  tiers.forEach((tier, i) => { if (kgSaved >= tier.fromKg) index = i; });
  const tier = tiers[index];
  const next = tiers[index + 1] || null;
  const progress = next ? (kgSaved - tier.fromKg) / (next.fromKg - tier.fromKg) : 1;
  return { tier, next, progress: Math.max(0, Math.min(1, progress)), toNext: next ? next.fromKg - kgSaved : 0 };
}

function tierBadge(kgSaved, tiers) {
  const { tier } = tierFor(kgSaved, tiers);
  return `<span class="tier-badge tier-${tier.name.toLowerCase()}">${tier.emoji} ${escapeHTML(tier.name)}</span>`;
}

// A bar that shows how close someone is to the next tier
function tierProgressHTML(kgSaved, tiers, who) {
  const { tier, next, progress, toNext } = tierFor(kgSaved, tiers);
  const steps = tiers.map((t) => `
    <li class="tier-${t.name.toLowerCase()} ${t === tier ? "current" : kgSaved >= t.fromKg ? "done" : "locked"}">
      <span aria-hidden="true">${t.emoji}</span> ${escapeHTML(t.name)}
      <small>${t.fromKg} kg+</small>
    </li>`).join("");

  return `
    <div class="tier-card">
      <p class="tier-now">${tierBadge(kgSaved, tiers)}</p>
      <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"
           aria-valuenow="${Math.round(progress * 100)}" aria-label="Progress to the next tier">
        <div class="progress-fill" style="width:${progress * 100}%"></div>
      </div>
      <p class="tier-next">${next
        ? `Save <strong>${kg(toNext)}</strong> more food to become ${next.emoji} <strong>${escapeHTML(next.name)}</strong>!`
        : `🎉 ${escapeHTML(who)} reached the top tier. Amazing!`}</p>
      <ol class="tier-steps">${steps}</ol>
    </div>
  `;
}

// ===== Pickup countdown =====
function todayAt(timeValue) {
  const [hours, minutes] = String(timeValue).split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}

// 95 minutes -> "1h 35m", 20 minutes -> "20 min"
function duration(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

function countdown(from, to) {
  const start = todayAt(from);
  const end = todayAt(to);
  const now = new Date();
  const minutesTo = (date) => Math.max(1, Math.ceil((date - now) / 60000));

  if (now < start) return { text: `⏳ Pickup opens in ${duration(minutesTo(start))}`, state: "soon" };
  if (now < end)   return { text: `⏰ Collect now! Closes in ${duration(minutesTo(end))}`, state: "now" };
  return { text: "🌙 Pickup closed for tonight. Back tomorrow!", state: "closed" };
}

function countdownHTML(from, to) {
  const { text, state } = countdown(from, to);
  return `<p class="countdown countdown-${state}" data-from="${escapeHTML(from)}" data-to="${escapeHTML(to)}">${text}</p>`;
}

// Update every countdown on the page every 30 seconds
setInterval(() => {
  for (const element of document.querySelectorAll(".countdown")) {
    const { text, state } = countdown(element.dataset.from, element.dataset.to);
    element.textContent = text;
    element.className = `countdown countdown-${state}`;
  }
}, 30000);

// ===== Food card =====
// food = food from the store, with food.shop = { name, area, category }
// options.mine    = how many the visitor has reserved
// options.button  = false to hide the Reserve button (e.g. in a preview)
// options.animate = true to slide in when scrolled to
function foodCard(food, options = {}) {
  const shop = food.shop || {};
  const percentOff = food.price > 0 ? Math.round((1 - food.salePrice / food.price) * 100) : 0;
  const left = food.quantity;
  const mine = options.mine || 0;
  const fewLeft = left > 0 && left <= 3;

  let leftText = `${left} left`;
  if (left === 0) leftText = "Sold out";
  else if (fewLeft) leftText = `🔥 Only ${left} left`;

  const button = options.button === false ? "" : `
      <button class="button food-button" data-id="${food.id}" ${left === 0 ? "disabled" : ""}>
        ${left === 0 ? "Sold out" : mine > 0 ? "Reserve 1 more" : "Reserve"}
      </button>`;

  return `
    <article class="food-card cat-${escapeHTML(shop.category)} reveal ${options.animate ? "" : "visible"} ${left === 0 ? "sold-out" : ""}" data-card="${food.id}">
      <span class="discount">-${percentOff}%</span>
      <p class="food-emoji" aria-hidden="true">${escapeHTML(food.emoji)}</p>
      <p class="food-tag">${CATEGORIES[shop.category] || ""}${options.isNew ? ` <span class="new-badge">New</span>` : ""}</p>
      <h3>${escapeHTML(food.name)}</h3>
      <p class="food-shop">${escapeHTML(shop.name)} · ${escapeHTML(shop.area)}</p>
      <p class="food-price">
        <span class="price-new">${money(food.salePrice)}</span>
        <s class="price-old">${money(food.price)}</s>
      </p>
      <p class="food-meta">
        <span>🕗 ${pickupText(food.pickupFrom, food.pickupTo)}</span>
        <span class="${fewLeft || left === 0 ? "few-left" : ""}">${leftText}</span>
      </p>
      ${countdownHTML(food.pickupFrom, food.pickupTo)}
      ${mine > 0 ? `<p class="my-count">✓ You reserved ${mine}</p>` : ""}
      ${button}
    </article>
  `;
}

// ===== Everyone's impact (Home and Tonight's food) =====
function communityNumbers() {
  const stats = Store.communityStats();
  return {
    items: stats.items,
    kg: stats.kg,
    co2: co2For(stats.kg),
    meals: Math.floor(stats.items / IMPACT.itemsPerFreeMeal),
    shops: stats.shops,
    buyers: stats.buyers,
  };
}

// ===== Header: links for your role, and log in / log out =====
const ROLE_LINKS = {
  buyer:  { href: "me.html",    label: "🌱 My impact" },
  seller: { href: "shop.html",  label: "🏪 My shop" },
  admin:  { href: "admin.html", label: "🛠️ Admin" },
};

function drawAccountLinks() {
  const nav = document.querySelector(".site-nav");
  if (!nav) return;

  let area = nav.querySelector(".account-area");
  if (!area) {
    area = document.createElement("span");
    area.className = "account-area";
    nav.appendChild(area);
  }

  const me = Store.me();
  if (!me) {
    // Guest: anyone can look around; logging in is only needed to reserve or sell
    area.innerHTML = `
      <span class="hello guest-label"><span class="inline-icon" data-icon="user"></span>Guest</span>
      <a class="login-link" href="login.html" ${currentPage === "login.html" ? `aria-current="page"` : ""}>Log in</a>
    `;
    fillIcons(area);
    return;
  }

  const link = ROLE_LINKS[me.role];
  area.innerHTML = `
    <a href="${link.href}" ${currentPage === link.href ? `aria-current="page"` : ""}>${link.label}</a>
    <span class="hello">Hi, ${escapeHTML(me.nickname)}</span>
    <button class="link-button logout-button" type="button">Log out</button>
  `;
  area.querySelector(".logout-button").addEventListener("click", () => {
    Store.logOut();
    location.href = "index.html";
  });
}

// ===== Change password (My impact and My shop pages) =====
function setUpPasswordForm() {
  const form = document.querySelector(".password-form");
  if (!form) return;
  const error = form.querySelector(".form-error");
  form.addEventListener("input", () => { error.textContent = ""; });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    error.textContent = "";
    try {
      Store.changePassword(form.elements.oldPassword.value, form.elements.newPassword.value);
    } catch (problem) {
      error.textContent = "⚠️ " + problem.message;
      return;
    }
    form.reset();
    showToast("🔑 Password changed!");
  });
}

// ===== Keep exploring: buttons to the other pages =====
// On the main pages (not Home), add "← Back to home" at the top, and at the
// bottom some big buttons to the other pages, with the next one marked
// "Next stop", like going to the next slide.
const SITE_PAGES = [
  { href: "food.html",     icon: "food",   title: "Tonight's food", text: "Reserve good food at a lower price", style: "explore-food" },
  { href: "chef.html",     icon: "chef",   title: "Leftover Chef",  text: "Get recipe ideas for your food",     style: "explore-chef" },
  { href: "shops.html",    icon: "store",  title: "Shops",          text: "Top food savers, and how to join",   style: "explore-shops" },
  { href: "about-ai.html", icon: "bot",    title: "How we use AI",  text: "See how AI helped, and its limits",  style: "explore-ai" },
];

// Remember which pages were seen during THIS visit (sessionStorage forgets
// when the tab is closed, so every new visitor starts fresh).
const VISITED_KEY = "2ndserves-visited";
let visited = [];
try { visited = JSON.parse(sessionStorage.getItem(VISITED_KEY)) || []; } catch { /* blocked: start empty */ }

// Pressing refresh starts a fresh visit (no "Seen" badges).
// Clicking between pages still remembers.
if (performance.getEntriesByType("navigation")[0]?.type === "reload") {
  visited = [];
  try { sessionStorage.setItem(VISITED_KEY, "[]"); } catch { /* not saved, that's OK */ }
}
if (SITE_PAGES.some((page) => page.href === currentPage) && !visited.includes(currentPage)) {
  visited.push(currentPage);
  try { sessionStorage.setItem(VISITED_KEY, JSON.stringify(visited)); } catch { /* not saved, that's OK */ }
}
const wasSeen = (href) => visited.includes(href);

function drawKeepExploring() {
  // Home page: put a "Seen ✓" badge on the big buttons already visited
  for (const card of document.querySelectorAll(".explore .explore-card")) {
    if (wasSeen(card.getAttribute("href"))) {
      card.classList.add("seen");
      card.insertAdjacentHTML("afterbegin", `<span class="seen-badge">Seen ✓</span>`);
    }
  }

  const here = SITE_PAGES.findIndex((page) => page.href === currentPage);
  const mainArea = document.querySelector("main");
  if (here === -1 || !mainArea) return; // only on the main pages

  const others = [...SITE_PAGES.slice(here + 1), ...SITE_PAGES.slice(0, here)];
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
        <span class="feature-icon explore-icon" data-icon="${page.icon}" aria-hidden="true"></span>
        <span class="explore-title">${page.title}</span>
        <span class="explore-text">${seen ? "Want to look again? 👀" : page.text}</span>
        <span class="explore-go" aria-hidden="true">${seen ? "↺" : "→"}</span>
      </a>
    `;
  }).join("");

  mainArea.insertAdjacentHTML("afterbegin", `<a class="back-home" href="index.html">← Back to home</a>`);
  mainArea.insertAdjacentHTML("beforeend", `
    <section class="keep-exploring ${seenAll ? "seen-all" : ""}">
      <h2>${seenAll ? "🎉 You've seen it all!" : "🌱 Keep exploring"}</h2>
      <p class="muted">${seenAll ? "Want to look again? Pick a page below, or head back home." : "There's more to discover. Where to next?"}</p>
      <div class="explore-grid count-${others.length}">${cards}</div>
      <div class="explore-actions">
        <a class="button back-home-button" href="index.html">🏠 Back to home</a>
        <button class="button share-button"><span class="btn-icon" data-icon="share"></span>Tell a friend</button>
      </div>
    </section>
  `);
}

// ===== Tell a friend (share button) =====
// From the poster's "Small Risks": "People may not know about it."
document.addEventListener("click", async (event) => {
  if (!event.target.closest(".share-button")) return;

  const link = "https://2ndserves.com/";
  const message = "2ndServes: good food from local shops at a lower price, instead of throwing it away! 🌏";

  if (navigator.share) {
    try { await navigator.share({ title: "2ndServes", text: message, url: link }); } catch { /* closed, fine */ }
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
function setUpMenu() {
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");
  if (!navToggle || !nav) return;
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
    if (revealObserver) revealObserver.observe(element);
    else element.classList.add("visible");
  });
}

// ===== Animations on / off =====
// At first this follows the device's "reduce motion" setting.
// The "Animations" button (in the side menu and at the bottom of every page)
// switches them on or off, and the browser remembers the choice.
const MOTION_KEY = "2ndserves-motion";

function motionStartsOff() {
  const saved = localStorage.getItem(MOTION_KEY);
  if (saved) return saved === "off";
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

let reduceMotion = motionStartsOff();
document.documentElement.classList.toggle("motion-off", reduceMotion);

function setMotion(off) {
  reduceMotion = off;
  localStorage.setItem(MOTION_KEY, off ? "off" : "on");
  document.documentElement.classList.toggle("motion-off", off);
  showMotionButtons();
  document.dispatchEvent(new Event("motionchange"));   // e.g. the phone on Home stops or starts
  showToast(off ? "Animations are off" : "Animations are on");
}

// Make every Animations button say "on" or "off"
function showMotionButtons() {
  for (const button of document.querySelectorAll('[data-action="motion"]')) {
    button.setAttribute("aria-pressed", String(!reduceMotion));
    button.title = reduceMotion ? "Animations are off. Click to turn them on." : "Animations are on. Click to turn them off.";
    const svg = button.querySelector("svg");
    if (svg) svg.innerHTML = ICONS[reduceMotion ? "pause" : "sparkle"];
    for (const text of button.querySelectorAll(".motion-state")) text.textContent = reduceMotion ? "off" : "on";
  }
}

function motionMenuItemHTML() {
  return `
    <li>
      <button class="side-item motion-item" type="button" data-action="motion">
        ${icon("sparkle")}
        <span class="side-label">
          <span class="label-long">Animations: <span class="motion-state"></span></span><span class="label-short">Motion</span>
        </span>
      </button>
    </li>`;
}

function addFooterMotionButton() {
  const footer = document.querySelector(".site-footer");
  if (!footer || footer.querySelector('[data-action="motion"]')) return;
  footer.insertAdjacentHTML("beforeend", `
    <button class="footer-motion" type="button" data-action="motion">
      ${icon("sparkle", "ui-icon")} Animations: <span class="motion-state"></span>
    </button>`);
}

document.addEventListener("click", (event) => {
  if (!event.target.closest('[data-action="motion"]')) return;
  setMotion(!reduceMotion);
});

// ===== Numbers that count up =====

function formatStat(element, value) {
  const decimals = Number(element.dataset.decimals || 0);
  return (element.dataset.prefix || "") + value.toFixed(decimals) + (element.dataset.suffix || "");
}

function countTo(element, target) {
  const start = Number(element.dataset.value || 0);
  element.dataset.value = target;
  const runId = Number(element.dataset.run || 0) + 1;
  element.dataset.run = runId;

  if (reduceMotion || start === target) {
    element.textContent = formatStat(element, target);
    return;
  }

  const startTime = performance.now();
  function step(now) {
    if (Number(element.dataset.run) !== runId) return; // a newer count took over
    const progress = Math.min((now - startTime) / 900, 1);
    const eased = 1 - Math.pow(1 - progress, 3);        // fast start, gentle stop
    element.textContent = formatStat(element, start + (target - start) * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// Fill every [data-stat] inside `box` from an object of numbers.
// The numbers start counting when the box scrolls into view.
function showStats(box, numbers) {
  const fill = () => {
    for (const element of box.querySelectorAll("[data-stat]")) {
      countTo(element, Number(numbers[element.dataset.stat] || 0));
    }
  };
  if (box.dataset.seen || !("IntersectionObserver" in window)) return fill();

  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      box.dataset.seen = "yes";
      observer.disconnect();
      fill();
    }
  }, { threshold: 0.3 });
  observer.observe(box);
}

// ===== Celebration =====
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

// ===== Toast (small pop-up message) =====
document.body.insertAdjacentHTML("beforeend", `<div class="toast" role="status" aria-live="polite"></div>`);
const toast = document.querySelector(".toast");
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
}

// ===== Side menu for dashboards (a modern side menu) =====
// A slim bar of icons on the left. Move the mouse over it and it slides open
// to show the names. Each item shows one part of the page at a time.
// On phones it becomes a bar at the bottom of the screen.
//
// Use it from a page script, for example:
//   drawSideMenu({
//     title: "My shop",
//     views: [{ id: "overview", icon: "overview", label: "Overview" }, ...],
//     links: [{ href: "index.html", icon: "home", label: "Home" }, ...],
//   });
// and give each part of the page a matching  data-panel="overview".

// Simple line icons (24 × 24), drawn with SVG paths
const ICONS = {
  overview: '<path d="M3 3v18h18"/><path d="M8 16v-3M13 16V9M18 16V6"/>',
  pickups:  '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 13l2 2 4-4"/>',
  add:      '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  food:     '<path d="M5 8h14l-1.2 12H6.2L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  history:  '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  password: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14.5 8.5l2 2"/>',
  store:    '<path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9M3 9h18"/><path d="M10 20v-5h4v5"/>',
  home:     '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  logout:   '<path d="M10 4H5v16h5"/><path d="M15 8l4 4-4 4"/><path d="M19 12H9"/>',
  leaf:     '<path d="M5 20c0-9 6-15 15-15 0 9-6 15-14 15"/><path d="M5 20l8-8"/>',
  user:     '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  users:    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.7c2.4.6 4 2.4 4 5.3"/>',
  refresh:  '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
  chef:     '<path d="M4 11h16v2a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7v-2z"/><path d="M2 11h20"/><path d="M9 7.5c0-1.2 1-1.3 1-2.5M14 7.5c0-1.2 1-1.3 1-2.5"/>',
  box:      '<path d="M3 7.5l9-4.5 9 4.5-9 4.5-9-4.5z"/><path d="M3 7.5v9l9 4.5 9-4.5v-9"/><path d="M12 12v9"/>',
  scale:    '<path d="M12 4v16M7 20h10"/><path d="M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0L5 7zM19 7l-3 6a3 3 0 0 0 6 0l-3-6z"/>',
  globe:    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/>',
  money:    '<rect x="2" y="6" width="20" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  meal:     '<circle cx="14" cy="12" r="7"/><circle cx="14" cy="12" r="3"/><path d="M4 3v18M2 3v4a2 2 0 0 0 4 0V3"/>',
  award:    '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8 21h8M10 17h4"/>',
  shield:   '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  trash:    '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>',
  phone:    '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  smile:    '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  cap:      '<path d="M2 9l10-5 10 5-10 5-10-5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v5"/>',
  megaphone:'<path d="M3 10v4h4l8 5V5l-8 5H3z"/><path d="M19 9a4 4 0 0 1 0 6"/>',
  share:    '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
  mail:     '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  search:   '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  alert:    '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v4M12 17h.01"/>',
  info:     '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  wifioff:  '<path d="M3 3l18 18"/><path d="M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 5-2.4M19 12.5a10 10 0 0 0-2-1.4M2 9a15 15 0 0 1 4-2.5M22 9a15 15 0 0 0-8.5-3.8M12 20h.01"/>',
  lock:     '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  eye:      '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  tag:      '<path d="M3 12V3h9l9 9-9 9-9-9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  heart:    '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  bulb:     '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  bot:      '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 17h5"/><circle cx="12" cy="3" r="1"/>',
  laptop:   '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  palette:  '<path d="M12 3a9 9 0 0 0 0 18c1 0 1.5-.8 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5z"/><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01"/>',
  layers:   '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  sparkle:  '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7L19 16z"/>',
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>',
  check:    '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  pause:    '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
};

function icon(name, className = "side-icon") {
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

// Anything with data-icon="box" gets that line icon drawn inside it
function fillIcons(root = document) {
  for (const holder of root.querySelectorAll("[data-icon]:empty")) {
    holder.innerHTML = icon(holder.dataset.icon, "ui-icon");
  }
}

let sideMenuViews = [];

// One item in the menu. "short" is a shorter name for the phone bar.
function sideItemHTML(item) {
  const isView = Boolean(item.id);
  const href = isView ? `#${item.id}` : item.href;
  const current = !isView && item.href === currentPage ? `aria-current="page"` : "";
  return `
    <li>
      <a class="side-item" href="${href}" ${current}
         ${isView ? `data-view="${item.id}"` : ""} ${item.action ? `data-action="${item.action}"` : ""}>
        ${icon(item.icon)}
        <span class="side-label">
          <span class="label-long">${item.label}</span><span class="label-short">${item.short || item.label}</span>
        </span>
        ${isView ? `<span class="side-badge" data-badge="${item.id}" hidden></span>` : ""}
      </a>
    </li>`;
}

// views = parts of this page (dashboards), pages = links to other pages,
// links = the group at the bottom (Home, Log out...)
function drawSideMenu({ title, views = [], pages = [], links = [], kind = "dashboard" }) {
  if (document.querySelector(".side-menu")) return;
  sideMenuViews = views.map((view) => view.id);

  document.body.insertAdjacentHTML("afterbegin", `
    <nav class="side-menu ${kind}-menu" aria-label="${escapeHTML(title)} menu">
      <a class="side-title" href="index.html">
        <span class="side-title-icon" aria-hidden="true">2S</span>
        <span class="side-label">${escapeHTML(title)}</span>
      </a>
      <ul class="side-list">${[...views, ...pages].map(sideItemHTML).join("")}</ul>
      <ul class="side-list side-bottom">${motionMenuItemHTML()}${links.map(sideItemHTML).join("")}</ul>
    </nav>
  `);
  document.body.classList.add("has-side-menu");
  showMotionButtons();

  // Log out button in the menu
  const logout = document.querySelector('.side-menu [data-action="logout"]');
  if (logout) {
    logout.addEventListener("click", (event) => {
      event.preventDefault();
      Store.logOut();
      location.href = "index.html";
    });
  }

  showView();
}

// The same kind of menu on the normal pages (Home, Tonight's food...):
// the site's pages at the top, and log in / your own page / log out at the bottom.
const ROLE_PAGES = {
  buyer:  { href: "me.html",    icon: "leaf",   label: "My impact" },
  seller: { href: "shop.html",  icon: "store",  label: "My shop" },
  admin:  { href: "admin.html", icon: "shield", label: "Admin" },
};

function drawSiteMenu() {
  if (document.querySelector("main.dashboard")) return; // dashboards have their own menu
  document.querySelector(".site-menu")?.remove();

  const me = Store.me();
  const links = me
    ? [ROLE_PAGES[me.role], { href: "#", icon: "logout", label: "Log out", action: "logout" }]
    : [{ href: "login.html", icon: "user", label: "Log in" }];

  drawSideMenu({
    kind: "site",
    title: "2ndServes",
    pages: [
      { href: "index.html",    icon: "home", label: "Home",           short: "Home" },
      { href: "food.html",     icon: "food", label: "Tonight's food", short: "Food" },
      { href: "chef.html",     icon: "chef", label: "Leftover Chef",  short: "Chef" },
      { href: "shops.html",    icon: "store", label: "Shops",         short: "Shops" },
      { href: "about-ai.html", icon: "bot",  label: "How we use AI",  short: "AI" },
    ],
    links,
  });
}

function removeSideMenu() {
  document.querySelector(".side-menu")?.remove();
  document.body.classList.remove("has-side-menu");
  for (const panel of document.querySelectorAll("[data-panel]")) panel.hidden = false;
  sideMenuViews = [];
}

// Show only the part of the page that matches the address, e.g. shop.html#pickups
function showView() {
  if (!sideMenuViews.length) return;
  const wanted = location.hash.slice(1);
  const id = sideMenuViews.includes(wanted) ? wanted : sideMenuViews[0];

  for (const panel of document.querySelectorAll("[data-panel]")) {
    panel.hidden = panel.dataset.panel !== id;
  }
  for (const item of document.querySelectorAll(".side-menu [data-view]")) {
    if (item.dataset.view === id) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
}

// A little pink number on a menu item, e.g. how many pickups are waiting
function setSideBadge(id, count) {
  const badge = document.querySelector(`.side-badge[data-badge="${id}"]`);
  if (!badge) return;
  badge.textContent = count > 9 ? "9+" : count;
  badge.hidden = !count;
}

// Clicking a menu item changes the address (#pickups), which changes the view.
// The browser's Back button goes back to the last view, too.
window.addEventListener("hashchange", () => {
  if (!sideMenuViews.length) return;
  // After a mouse click the menu closes again (the mouse has moved away)
  if (document.activeElement?.closest(".side-menu") && !document.activeElement.matches(":focus-visible")) {
    document.activeElement.blur();
  }
  showView();
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
});

// Any button with data-go="pickups" jumps to that view
document.addEventListener("click", (event) => {
  const goButton = event.target.closest("[data-go]");
  if (!goButton || !sideMenuViews.length) return;
  event.preventDefault();
  location.hash = goButton.dataset.go;
});

// ===== Reading progress bar =====
// A thin colourful line at the very top that fills up as you scroll down.
function setUpScrollProgress() {
  document.body.insertAdjacentHTML("afterbegin", `<div class="scroll-progress" aria-hidden="true"></div>`);
  const bar = document.querySelector(".scroll-progress");
  let waiting = false;
  function update() {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    waiting = false;
  }
  addEventListener("scroll", () => {
    if (!waiting) { waiting = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
}

// ===== Start =====
setUpScrollProgress();
setUpMenu();
drawKeepExploring();
drawAccountLinks();
drawSiteMenu();
addFooterMotionButton();
showMotionButtons();
fillIcons();
setUpPasswordForm();
Store.onChange(drawAccountLinks); // another tab changed a nickname, etc.
Store.onChange(drawSiteMenu);     // logged in or out in another tab
watchReveal(document.querySelectorAll(".reveal"));

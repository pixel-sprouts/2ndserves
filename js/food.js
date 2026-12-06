// ===== Tonight's food =====
// Shows the food that shops listed, and lets logged-in people reserve it.

(() => {
  const foodGrid = document.querySelector("#food-grid");
  const filterBar = document.querySelector(".filters");
  const impactSection = document.querySelector("#impact");
  const newId = new URLSearchParams(location.search).get("new");
  let currentCategory = "all";

  // How many of each food I reserved (still waiting to collect)
  function myReserved() {
    const counts = {};
    if (!Store.me()) return counts;
    for (const r of Store.myReservations()) {
      if (r.status === "reserved") counts[r.productId] = (counts[r.productId] || 0) + r.quantity;
    }
    return counts;
  }

  // All my items that weren't cancelled (for the free-meal celebration)
  function myItemsTotal() {
    if (!Store.me()) return 0;
    return Store.myReservations().filter((r) => r.status !== "cancelled").reduce((sum, r) => sum + r.quantity, 0);
  }

  // Food added in the last 12 hours gets a "New" badge
  function isNew(food) {
    return food.id === newId || Date.now() - new Date(food.createdAt) < 12 * 60 * 60 * 1000;
  }

  function showFood(category, animate = true) {
    currentCategory = category;
    const foods = Store.listedFood();
    const items = category === "all" ? foods : foods.filter((food) => food.shop.category === category);

    if (items.length === 0) {
      foodGrid.innerHTML = `<p class="muted">No food here right now. Check again later tonight!</p>`;
      return;
    }

    const mine = myReserved();
    foodGrid.innerHTML = items.map((food) => foodCard(food, { animate, mine: mine[food.id], isNew: isNew(food) })).join("");
    if (animate) watchReveal(foodGrid.querySelectorAll(".reveal"));
  }

  function showImpact() {
    const numbers = communityNumbers();
    showStats(impactSection, numbers);
    impactSection.querySelector(".car-line").textContent = carLineText(numbers.co2);
  }

  // ===== "My reservations" button in the corner =====
  document.body.insertAdjacentHTML("beforeend", `
    <a class="basket-button" href="me.html" hidden>
      <span aria-hidden="true">🛍️</span>
      <span class="basket-label">My reservations</span>
      <span class="basket-count">0</span>
    </a>
  `);
  const basketButton = document.querySelector(".basket-button");
  let lastCount = null;

  function updateBasketButton() {
    const count = Object.values(myReserved()).reduce((sum, qty) => sum + qty, 0);
    basketButton.querySelector(".basket-count").textContent = count;
    basketButton.hidden = count === 0;
    if (lastCount !== null && count > lastCount) {
      basketButton.classList.remove("bounce");
      void basketButton.offsetWidth; // restart the animation
      basketButton.classList.add("bounce");
    }
    lastCount = count;
  }

  function refresh() {
    showFood(currentCategory, false);
    showImpact();
    updateBasketButton();
    const me = Store.me();
    document.querySelector(".login-hint").hidden = Boolean(me);
    document.querySelector(".my-impact-link").hidden = me?.role !== "buyer";
  }

  function reserve(id) {
    if (!Store.me()) return goToLogin();

    const mealsBefore = Math.floor(myItemsTotal() / IMPACT.itemsPerFreeMeal);
    const food = tryAction(() => Store.reserve(id));
    refresh();
    if (!food) return;

    showToast(`✅ Reserved! Collect at ${food.shop.name}, ${pickupText(food.pickupFrom, food.pickupTo)}. Your pickup code is in "My impact".`);
    if (Math.floor(myItemsTotal() / IMPACT.itemsPerFreeMeal) > mealsBefore) {
      setTimeout(() => showToast("🎉 Thank you! You helped donate a free meal to a family in need."), 1800);
      confetti();
    }
  }

  // ===== Filter buttons =====
  for (const [key, label] of Object.entries(CATEGORIES)) {
    const button = document.createElement("button");
    button.className = "filter";
    button.dataset.category = key;
    button.setAttribute("aria-pressed", "false");
    button.textContent = label;
    filterBar.appendChild(button);
  }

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

  foodGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".food-button");
    if (button && !button.disabled) reserve(button.dataset.id);
  });

  // ===== Start =====
  refresh();
  showFood("all");
  Store.onChange(refresh); // a shop changed its food in another tab

  // Coming from "See it in tonight's food" on the shop page: make the new card glow
  const newCard = newId && foodGrid.querySelector(`[data-card="${CSS.escape(newId)}"]`);
  if (newCard) {
    newCard.classList.add("visible", "just-added");
    setTimeout(() => newCard.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
  }
})();

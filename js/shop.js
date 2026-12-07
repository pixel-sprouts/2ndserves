// ===== My shop (for sellers) =====

(() => {
  if (!Store.me()) return goToLogin();

  const sellerArea = document.querySelector(".seller-area");
  const pickupList = document.querySelector(".pickup-list");
  const productList = document.querySelector(".product-list");
  const historyList = document.querySelector(".history-list");
  const shopForm = document.querySelector(".shop-form");
  const shopPreview = document.querySelector(".shop-preview");
  let lastTierName = null;
  let products = [];

  // A button that needs a second click to confirm (no pop-up dialogs)
  function confirmed(button, question) {
    if (button.classList.contains("confirming")) return true;
    const original = button.textContent;
    button.classList.add("confirming");
    button.textContent = question;
    setTimeout(() => {
      button.classList.remove("confirming");
      button.textContent = original;
    }, 3000);
    return false;
  }

  // ===== Not a seller yet: join with an invite code =====
  const joinForm = document.querySelector(".join-form");
  joinForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const shop = tryAction(() => Store.redeemInvite(joinForm.elements.code.value));
    if (!shop) return;
    showToast(`🎉 Welcome to 2ndServes, ${shop.name}!`);
    start();
  });

  // ===== Draw the whole shop page =====
  function draw() {
    const me = Store.me();
    if (!me || me.role !== "seller") return start();

    const shop = Store.myShop();
    const reservations = Store.shopReservations();
    products = Store.myShopFood();

    document.querySelector(".shop-title").textContent = shop.name;
    document.querySelector(".shop-subtitle").textContent = `${CATEGORIES[shop.category] || ""} · ${shop.area}`;

    // Tier and numbers
    document.querySelector(".tier-box").innerHTML = tierProgressHTML(shop.kg, SHOP_TIERS, shop.name);
    showStats(document.querySelector(".shop-stats"), { items: shop.items, kg: shop.kg, co2: co2For(shop.kg), earned: shop.earned });

    // Moved up a tier since the page opened? Celebrate!
    const tierName = tierFor(shop.kg, SHOP_TIERS).tier.name;
    if (lastTierName && tierName !== lastTierName) {
      showToast(`🎉 ${shop.name} is now a ${tierName}!`);
      confetti();
    }
    lastTierName = tierName;

    // Waiting to be collected
    const waiting = reservations.filter((r) => r.status === "reserved");
    pickupList.innerHTML = waiting.length
      ? waiting.map((r) => `
        <li class="res-item">
          <span class="res-emoji" aria-hidden="true">${escapeHTML(r.emoji)}</span>
          <div class="res-info">
            <p class="res-name">${r.quantity} × ${escapeHTML(r.productName)}</p>
            <p class="res-where">For <strong>${escapeHTML(r.buyerName)}</strong> · 🕗 ${pickupText(r.pickupFrom, r.pickupTo)}</p>
            ${countdownHTML(r.pickupFrom, r.pickupTo)}
          </div>
          <div class="res-right">
            <p class="pickup-code">${pickupCode(r.id)}</p>
            <p class="res-price">${money(r.salePrice * r.quantity)}</p>
            <div class="res-actions">
              <button class="button small-button collect-button" data-id="${r.id}">✓ Collected</button>
              <button class="link-button cancel-button" data-id="${r.id}">Cancel</button>
            </div>
          </div>
        </li>`).join("")
      : `<li class="muted">No one is waiting right now.</li>`;

    // Recently finished
    const done = reservations.filter((r) => r.status !== "reserved").slice(0, 10);
    historyList.innerHTML = done.length
      ? done.map((r) => `
        <li class="res-item res-${r.status}">
          <span class="res-emoji" aria-hidden="true">${escapeHTML(r.emoji)}</span>
          <div class="res-info">
            <p class="res-name">${r.quantity} × ${escapeHTML(r.productName)}</p>
            <p class="res-where">${escapeHTML(r.buyerName)} · ${new Date(r.updatedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
          </div>
          <p class="status-chip status-${r.status}">${r.status === "collected" ? "✅ Collected" : "✕ Cancelled"}</p>
        </li>`).join("")
      : `<li class="muted">Collected food will show here.</li>`;

    // Our food
    productList.innerHTML = products.length
      ? products.map((p) => `
        <li class="res-item product-item ${p.isActive ? "" : "is-hidden"}" data-id="${p.id}">
          <span class="res-emoji" aria-hidden="true">${escapeHTML(p.emoji)}</span>
          <div class="res-info">
            <p class="res-name">${escapeHTML(p.name)} ${p.isActive ? "" : `<span class="status-chip">Hidden</span>`}</p>
            <p class="res-where">${money(p.salePrice)} <s>${money(p.price)}</s> · 🕗 ${pickupText(p.pickupFrom, p.pickupTo)} · ${kg(p.weightKg)} each</p>
          </div>
          <div class="res-right">
            <div class="stepper" aria-label="How many are left">
              <button class="step-button" data-change="-1" aria-label="One less" ${p.quantity <= 0 ? "disabled" : ""}>−</button>
              <span class="stepper-count">${p.quantity} left</span>
              <button class="step-button" data-change="1" aria-label="One more" ${p.quantity >= 50 ? "disabled" : ""}>+</button>
            </div>
            <div class="res-actions">
              <button class="link-button toggle-button">${p.isActive ? "Hide" : "Show"}</button>
              <button class="link-button delete-button">Delete</button>
            </div>
          </div>
        </li>`).join("")
      : `<li class="muted">You haven't listed any food yet. <button class="link-button" data-go="add">➕ List food now</button></li>`;

    // Pink number on "Pickups" in the side menu
    setSideBadge("pickups", waiting.length);

    updatePreview(shop);
  }

  // ===== Side menu (see drawSideMenu in js/app.js) =====
  function drawSellerMenu() {
    drawSideMenu({
      title: "My shop",
      views: [
        { id: "overview", icon: "overview", label: "Overview" },
        { id: "pickups",  icon: "pickups",  label: "Pickups" },
        { id: "add",      icon: "add",      label: "List food" },
        { id: "food",     icon: "food",     label: "Our food" },
        { id: "history",  icon: "history",  label: "History" },
        { id: "password", icon: "password", label: "Password" },
      ],
      links: [
        { href: "food.html",  icon: "store",  label: "Tonight's food" },
        { href: "index.html", icon: "home",   label: "Home" },
        { href: "#",          icon: "logout", label: "Log out", action: "logout" },
      ],
    });
  }

  // ===== Buttons in the lists =====
  pickupList.addEventListener("click", (event) => {
    const button = event.target.closest(".collect-button, .cancel-button");
    if (!button) return;
    const status = button.classList.contains("collect-button") ? "collected" : "cancelled";
    if (status === "cancelled" && !confirmed(button, "Yes, cancel")) return;

    const done = tryAction(() => {
      Store.updateReservation(button.dataset.id, status);
      return true;
    });
    if (done) showToast(status === "collected" ? "✅ Collected. Food saved from the bin!" : "Cancelled. The food is back on sale.");
    draw();
  });

  productList.addEventListener("click", (event) => {
    const item = event.target.closest(".product-item");
    if (!item) return;
    const food = products.find((p) => p.id === item.dataset.id);
    const stepButton = event.target.closest(".step-button");

    if (stepButton) {
      tryAction(() => Store.changeFood(food.id, { quantity: food.quantity + Number(stepButton.dataset.change) }));
    } else if (event.target.closest(".toggle-button")) {
      tryAction(() => Store.changeFood(food.id, { isActive: !food.isActive }));
      showToast(food.isActive ? "Hidden from tonight's food." : "Back in tonight's food!");
    } else if (event.target.closest(".delete-button")) {
      if (!confirmed(event.target.closest(".delete-button"), "Yes, delete")) return;
      tryAction(() => Store.deleteFood(food.id));
      showToast("Deleted. Reservations already made are kept.");
    } else {
      return;
    }
    draw();
  });

  // ===== Add food form =====
  shopForm.elements.emoji.innerHTML = FOOD_EMOJIS.map((emoji) => `<option>${emoji}</option>`).join("");
  shopForm.elements.kind.insertAdjacentHTML("beforeend",
    Object.entries(KINDS).map(([key, kind]) => `<option value="${key}">${kind.emoji} ${kind.name}</option>`).join(""));

  // Picking a Leftover Chef type also picks its picture
  shopForm.elements.kind.addEventListener("change", (event) => {
    const kind = KINDS[event.target.value];
    if (kind) shopForm.elements.emoji.value = kind.emoji;
  });

  function foodFromForm() {
    const form = new FormData(shopForm);
    const text = (field) => String(form.get(field) || "").trim();
    const number = (field) => Number(form.get(field)) || 0;
    return {
      name: text("foodName"),
      emoji: text("emoji"),
      kind: text("kind") || null,
      price: number("price"),
      salePrice: number("salePrice"),
      pickupFrom: text("pickupFrom") || "20:00",
      pickupTo: text("pickupTo") || "21:00",
      quantity: Math.round(number("quantity")),
      weightKg: number("weight"),
    };
  }

  // Live preview: shows the card exactly as customers will see it
  function updatePreview(shop = Store.myShop()) {
    const food = foodFromForm();
    if (food.price <= 0) food.price = 6;   // example numbers until typed
    if (food.salePrice <= 0 || food.salePrice >= food.price) food.salePrice = food.price / 2;
    food.name ||= "Your food";
    food.quantity = Math.max(1, food.quantity);
    food.shop = shop;
    shopPreview.innerHTML = foodCard(food, { button: false, isNew: true });
  }

  shopForm.addEventListener("input", () => {
    shopForm.querySelector(".form-error").textContent = "";
    shopForm.querySelector(".form-success").textContent = "";
    updatePreview();
  });

  shopForm.addEventListener("submit", (event) => {
    event.preventDefault();
    let food;
    try {
      food = Store.addFood(foodFromForm());
    } catch (problem) {
      shopForm.querySelector(".form-error").textContent = "⚠️ " + problem.message;
      return;
    }
    shopForm.reset();
    shopForm.querySelector(".form-success").innerHTML =
      `✅ Listed! <a href="food.html?new=${food.id}">See it in tonight's food →</a>`;
    showToast(`🎉 "${food.name}" is now in tonight's food.`);
    draw();
  });

  // ===== Start: show the right part for who you are =====
  function start() {
    const me = Store.me();
    if (!me) return goToLogin();
    sellerArea.hidden = me.role !== "seller";
    document.querySelector(".admin-note").hidden = me.role !== "admin";
    document.querySelector(".join-panel").hidden = me.role !== "buyer";
    drawAccountLinks();
    if (me.role === "seller") {
      drawSellerMenu();
      draw();
    } else {
      removeSideMenu(); // e.g. an admin took away the seller role
    }
  }

  start();
  Store.onChange(start); // a buyer reserved, or an admin changed your role, in another tab
})();

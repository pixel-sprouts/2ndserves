// ===== Admin =====

(() => {
  const me = Store.me();
  if (!me) return goToLogin();

  const addShopForm = document.querySelector(".add-shop-form");
  const newCodeBox = document.querySelector(".new-code");
  const shopTable = document.querySelector(".shop-table tbody");
  const peopleTable = document.querySelector(".people-table tbody");
  const ROLE_NAMES = { buyer: "🙋 Buyer", seller: "🏪 Seller", admin: "🛠️ Admin" };

  addShopForm.elements.category.innerHTML = Object.entries(CATEGORIES)
    .map(([key, label]) => `<option value="${key}">${label}</option>`).join("");

  function draw() {
    if (Store.me()?.role !== "admin") return;
    const { users, invites } = Store.adminView();
    const board = Store.leaderboard();
    const shopNames = Object.fromEntries(board.map((shop) => [shop.id, shop.name]));

    showStats(document.querySelector(".admin-stats"), communityNumbers());

    shopTable.innerHTML = board.map((shop) => {
      const sellers = users.filter((user) => user.role === "seller" && user.shopId === shop.id);
      const codes = invites.filter((invite) => invite.shopId === shop.id);
      return `
        <tr>
          <td><strong>${escapeHTML(shop.name)}</strong><br><span class="muted">${CATEGORIES[shop.category] || ""} · ${escapeHTML(shop.area)}</span></td>
          <td>${tierBadge(shop.kg, SHOP_TIERS)}</td>
          <td>${kg(shop.kg)}<br><span class="muted">${shop.items} items</span></td>
          <td>${sellers.map((user) => escapeHTML(user.nickname)).join(", ") || `<span class="muted">none yet</span>`}</td>
          <td>${codes.map((invite) => `<code class="code-chip">${escapeHTML(invite.code)}</code>`).join(" ") || `<span class="muted">none</span>`}</td>
          <td><button class="link-button new-code-button" data-shop="${shop.id}" data-name="${escapeHTML(shop.name)}">New code</button></td>
        </tr>`;
    }).join("");

    peopleTable.innerHTML = users.map((user) => `
      <tr>
        <td>${escapeHTML(user.nickname)}${user.id === Store.me().id ? ` <span class="muted">(you)</span>` : ""}</td>
        <td><code>${escapeHTML(user.loginId)}</code></td>
        <td>${ROLE_NAMES[user.role]}</td>
        <td>${user.shopId ? escapeHTML(shopNames[user.shopId] || "") : ""}</td>
        <td>${new Date(user.createdAt).toLocaleDateString()}</td>
        <td>${user.role === "seller" ? `<button class="link-button remove-seller-button" data-user="${user.id}">Make buyer</button>` : ""}</td>
      </tr>`).join("");
  }

  function showNewCode(shopName, code) {
    newCodeBox.hidden = false;
    newCodeBox.innerHTML = `
      <p>🎟️ Invite code for <strong>${escapeHTML(shopName)}</strong>:</p>
      <p class="big-code">${escapeHTML(code)}</p>
      <p class="muted">Give this to someone at the shop. They tick "I work at a shop" when they sign up. Each code works once.</p>
    `;
    newCodeBox.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  addShopForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = addShopForm.querySelector(".form-error");
    const name = addShopForm.elements.name.value.trim();
    error.textContent = "";
    let code;
    try {
      code = Store.createShop(name, addShopForm.elements.area.value, addShopForm.elements.category.value);
    } catch (problem) {
      error.textContent = "⚠️ " + problem.message;
      return;
    }
    addShopForm.reset();
    showNewCode(name, code);
    draw();
  });

  shopTable.addEventListener("click", (event) => {
    const button = event.target.closest(".new-code-button");
    if (!button) return;
    const code = tryAction(() => Store.newInvite(button.dataset.shop));
    if (code) showNewCode(button.dataset.name, code);
    draw();
  });

  peopleTable.addEventListener("click", (event) => {
    const button = event.target.closest(".remove-seller-button");
    if (!button) return;
    if (!button.classList.contains("confirming")) {
      button.classList.add("confirming");
      button.textContent = "Yes, make buyer";
      setTimeout(() => { button.classList.remove("confirming"); button.textContent = "Make buyer"; }, 3000);
      return;
    }
    tryAction(() => Store.removeSeller(button.dataset.user));
    showToast("Done. They are a buyer now.");
    draw();
  });

  // Start again from the demo data (two clicks, so it can't happen by mistake)
  const resetButton = document.querySelector(".reset-button");
  resetButton.addEventListener("click", () => {
    if (!resetButton.classList.contains("confirming")) {
      resetButton.classList.add("confirming");
      resetButton.textContent = "⚠️ Click again to reset everything";
      setTimeout(() => { resetButton.classList.remove("confirming"); resetButton.textContent = "🔄 Reset the demo data"; }, 4000);
      return;
    }
    tryAction(() => Store.resetDemo());
    location.reload();
  });

  // ===== Start =====
  if (me.role === "admin") {
    document.querySelector(".admin-area").hidden = false;

    // Side menu (see drawSideMenu in js/app.js)
    drawSideMenu({
      title: "Admin",
      views: [
        { id: "overview", icon: "overview", label: "Overview" },
        { id: "add",      icon: "add",      label: "Add a shop" },
        { id: "shops",    icon: "store",    label: "Shops" },
        { id: "people",   icon: "users",    label: "People" },
        { id: "demo",     icon: "refresh",  label: "Demo data" },
      ],
      links: [
        { href: "food.html",  icon: "food",   label: "Tonight's food" },
        { href: "index.html", icon: "home",   label: "Home" },
        { href: "#",          icon: "logout", label: "Log out", action: "logout" },
      ],
    });

    draw();
    Store.onChange(draw);
  } else {
    document.querySelector(".not-admin").hidden = false;
  }
})();

// ===== My impact (for buyers) =====

(() => {
  if (!Store.me()) return goToLogin();

  const waitingList = document.querySelector(".waiting-list");
  const historyList = document.querySelector(".history-list");
  const nicknameForm = document.querySelector(".nickname-form");

  function draw() {
    const me = Store.me();
    if (!me) return goToLogin();
    document.querySelector(".hello-line").textContent = `Hi, ${me.nickname}! Here's the good you've done.`;

    const reservations = Store.myReservations();
    const counted = reservations.filter((r) => r.status !== "cancelled");
    const items = counted.reduce((sum, r) => sum + r.quantity, 0);
    const kgSaved = counted.reduce((sum, r) => sum + r.quantity * r.weightKg, 0);
    const moneySaved = counted.reduce((sum, r) => sum + r.quantity * (r.price - r.salePrice), 0);
    const perMeal = IMPACT.itemsPerFreeMeal;

    // Level
    document.querySelector(".tier-box").innerHTML = tierProgressHTML(kgSaved, BUYER_TIERS, "You");

    // Numbers
    const co2 = co2For(kgSaved);
    showStats(document.querySelector(".impact-numbers"), { items, kg: kgSaved, co2, money: moneySaved, meals: Math.floor(items / perMeal) });
    document.querySelector(".car-line").textContent = carLineText(co2);

    // Free meal progress
    const toward = items % perMeal;
    const justEarned = toward === 0 && items > 0;
    const filled = justEarned ? perMeal : toward;
    document.querySelector(".meal-progress .progress-fill").style.width = `${(filled / perMeal) * 100}%`;
    document.querySelector(".meal-progress .progress-bar").setAttribute("aria-valuenow", filled);
    const needed = perMeal - toward;
    document.querySelector(".meal-text").textContent = items === 0
      ? `Reserve ${perMeal} items and we donate a free meal to a family in need.`
      : justEarned
        ? `🎉 You helped donate a free meal! Reserve ${perMeal} more for another one.`
        : `Only ${needed} more ${needed === 1 ? "item" : "items"} until we donate a free meal! 🍽️`;

    // Waiting to collect
    const waiting = reservations.filter((r) => r.status === "reserved");
    waitingList.innerHTML = waiting.length
      ? waiting.map((r) => `
        <li class="res-item">
          <span class="res-emoji" aria-hidden="true">${escapeHTML(r.emoji)}</span>
          <div class="res-info">
            <p class="res-name">${r.quantity} × ${escapeHTML(r.productName)}</p>
            <p class="res-where">${escapeHTML(r.shop?.name)} · ${escapeHTML(r.shop?.area)} · 🕗 ${pickupText(r.pickupFrom, r.pickupTo)}</p>
            ${countdownHTML(r.pickupFrom, r.pickupTo)}
          </div>
          <div class="res-right">
            <p class="pickup-code" title="Show this code at the shop">${pickupCode(r.id)}</p>
            <p class="res-price">Pay ${money(r.salePrice * r.quantity)}</p>
            <button class="link-button cancel-button" data-id="${r.id}">Cancel</button>
          </div>
        </li>`).join("")
      : `<li class="muted">Nothing to collect right now. <a href="food.html">Find tonight's food →</a></li>`;

    // Pink number on "To collect" in the side menu
    setSideBadge("pickups", waiting.length);

    // History
    const done = reservations.filter((r) => r.status !== "reserved");
    historyList.innerHTML = done.length
      ? done.map((r) => `
        <li class="res-item res-${r.status}">
          <span class="res-emoji" aria-hidden="true">${escapeHTML(r.emoji)}</span>
          <div class="res-info">
            <p class="res-name">${r.quantity} × ${escapeHTML(r.productName)}</p>
            <p class="res-where">${escapeHTML(r.shop?.name)} · ${new Date(r.updatedAt).toLocaleDateString()}</p>
          </div>
          <p class="status-chip status-${r.status}">${r.status === "collected" ? "✅ Collected" : "✕ Cancelled"}</p>
        </li>`).join("")
      : `<li class="muted">Your collected food will show here.</li>`;
  }

  // Cancel a reservation. (No pop-up "Are you sure?": a second click on "Yes, cancel" confirms.)
  waitingList.addEventListener("click", (event) => {
    const button = event.target.closest(".cancel-button");
    if (!button) return;
    if (!button.classList.contains("confirming")) {
      button.classList.add("confirming");
      button.textContent = "Yes, cancel";
      setTimeout(() => {
        button.classList.remove("confirming");
        button.textContent = "Cancel";
      }, 3000);
      return;
    }
    const done = tryAction(() => {
      Store.updateReservation(button.dataset.id, "cancelled");
      return true;
    });
    if (done) showToast("Cancelled. The food goes back so someone else can save it.");
    draw();
  });

  // ===== Nickname =====
  nicknameForm.elements.nickname.value = Store.me().nickname;
  document.querySelector(".my-login-id").textContent = Store.me().loginId;
  nicknameForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const saved = tryAction(() => {
      Store.changeNickname(nicknameForm.elements.nickname.value);
      return true;
    });
    if (!saved) return;
    showToast("✅ Nickname saved!");
    drawAccountLinks();
    draw();
  });

  // ===== Side menu (see drawSideMenu in js/app.js) =====
  drawSideMenu({
    title: "My impact",
    views: [
      { id: "overview", icon: "leaf",    label: "My impact" },
      { id: "pickups",  icon: "pickups", label: "To collect" },
      { id: "history",  icon: "history", label: "History" },
      { id: "account",  icon: "user",    label: "Account" },
    ],
    links: [
      { href: "food.html",  icon: "store",  label: "Tonight's food" },
      { href: "chef.html",  icon: "chef",   label: "Leftover Chef" },
      { href: "index.html", icon: "home",   label: "Home" },
      { href: "#",          icon: "logout", label: "Log out", action: "logout" },
    ],
  });

  draw();
  Store.onChange(draw); // a shop marked your food as collected in another tab
})();

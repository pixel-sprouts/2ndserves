// ===== Log in / Sign up =====
// Accounts live in this browser, so "logging in" means choosing your account.

(() => {
  const loginPanel = document.querySelector("#login-panel");
  const signupForm = document.querySelector("#signup-form");
  const tabs = document.querySelectorAll(".tab");
  const params = new URLSearchParams(location.search);

  // Where to go after logging in: the page you came from, or your own page
  const START_PAGE = { buyer: "food.html", seller: "shop.html", admin: "admin.html" };

  function goOn() {
    const me = Store.me();
    const next = params.get("next") || "";
    // Only allow pages on this site (like "food.html"), never another website
    location.href = /^[a-z-]+\.html(\?[\w=&-]*)?$/i.test(next) ? next : START_PAGE[me.role] || "food.html";
  }

  // ===== Tabs =====
  function showTab(which) {
    for (const tab of tabs) {
      const active = tab.id === `tab-${which}`;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    }
    loginPanel.hidden = which !== "login";
    signupForm.hidden = which !== "signup";
    if (which === "signup") signupForm.elements.nickname.focus();
  }
  tabs.forEach((tab) => tab.addEventListener("click", () => showTab(tab.id.replace("tab-", ""))));

  // ===== Log in: one button per account, grouped by role =====
  const GROUPS = [
    { role: "buyer",  title: "🙋 Buyers" },
    { role: "seller", title: "🏪 Shops" },
    { role: "admin",  title: "🛠️ 2ndServes team" },
  ];

  function drawAccounts() {
    const me = Store.me();
    const users = Store.users();
    loginPanel.querySelector(".account-groups").innerHTML = GROUPS.map(({ role, title }) => {
      const people = users.filter((user) => user.role === role);
      if (people.length === 0) return "";
      return `
        <p class="account-group-title">${title}</p>
        <div class="account-list">
          ${people.map((user) => `
            <button class="account-button ${me?.id === user.id ? "is-me" : ""}" data-id="${user.id}">
              <span class="account-avatar" aria-hidden="true">${escapeHTML(user.nickname.slice(0, 1).toUpperCase())}</span>
              <span>${escapeHTML(user.nickname)}${me?.id === user.id ? ` <small>(now)</small>` : ""}</span>
            </button>`).join("")}
        </div>`;
    }).join("");
  }

  loginPanel.addEventListener("click", (event) => {
    const button = event.target.closest(".account-button");
    if (!button) return;
    const loggedIn = tryAction(() => {
      Store.logIn(button.dataset.id);
      return true;
    });
    if (loggedIn) goOn();
  });

  // ===== Sign up =====
  const inviteField = signupForm.querySelector(".invite-field");
  signupForm.elements.isShop.addEventListener("change", (event) => {
    inviteField.hidden = !event.target.checked;
    if (event.target.checked) signupForm.elements.code.focus();
  });

  signupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = signupForm.querySelector(".form-error");
    const isShop = signupForm.elements.isShop.checked;
    const code = signupForm.elements.code.value.trim();
    error.textContent = "";

    if (isShop && !code) {
      error.textContent = "⚠️ Please type the invite code for your shop.";
      return;
    }
    try {
      Store.signUp(signupForm.elements.nickname.value, isShop ? code : "");
    } catch (problem) {
      error.textContent = "⚠️ " + problem.message;
      return;
    }
    goOn();
  });

  // ===== Start =====
  drawAccounts();
  Store.onChange(drawAccounts);
  if (params.has("signup")) showTab("signup");
  // Came from "I have an invite code" on the For shops page
  if (params.get("next") === "shop.html" && params.has("signup")) {
    signupForm.elements.isShop.checked = true;
    inviteField.hidden = false;
  }
})();

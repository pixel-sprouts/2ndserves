// ===== Log in / Sign up =====
// A pretend login with a user ID and password (see js/store.js).

(() => {
  const loginForm = document.querySelector("#login-form");
  const signupForm = document.querySelector("#signup-form");
  const tabs = document.querySelectorAll(".tab");
  const params = new URLSearchParams(location.search);

  // Where to go after logging in: the page you came from, or your own page
  const START_PAGE = { buyer: "food.html", seller: "shop.html", admin: "admin.html" };
  const ROLE_NAMES = { buyer: "🙋 Buyer", seller: "🏪 Shop", admin: "🛠️ Admin" };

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
    loginForm.hidden = which !== "login";
    signupForm.hidden = which !== "signup";
    (which === "login" ? loginForm : signupForm).elements.loginId.focus();
  }
  tabs.forEach((tab) => tab.addEventListener("click", () => showTab(tab.id.replace("tab-", ""))));

  // "Show password" boxes
  document.querySelectorAll(".show-password").forEach((box) => {
    box.addEventListener("change", () => {
      box.closest("form").elements.password.type = box.checked ? "text" : "password";
    });
  });

  // Clear the error when the person types again
  for (const form of [loginForm, signupForm]) {
    form.addEventListener("input", () => { form.querySelector(".form-error").textContent = ""; });
  }

  // ===== Log in =====
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = loginForm.querySelector(".form-error");
    try {
      Store.logIn(loginForm.elements.loginId.value, loginForm.elements.password.value);
    } catch (problem) {
      error.textContent = "⚠️ " + problem.message;
      loginForm.elements.password.value = "";
      loginForm.elements.password.focus();
      return;
    }
    goOn();
  });

  // Test accounts: clicking one fills in the form (you still press "Log in")
  loginForm.querySelector(".demo-account-list").innerHTML = Store.demoAccounts().map((account) => `
    <button class="demo-account" type="button" data-id="${escapeHTML(account.loginId)}" data-password="${escapeHTML(account.password)}">
      <span class="demo-account-role">${ROLE_NAMES[account.role]}</span>
      <span class="demo-account-name">${escapeHTML(account.nickname)}</span>
      <code>${escapeHTML(account.loginId)} / ${escapeHTML(account.password)}</code>
    </button>`).join("");

  loginForm.querySelector(".demo-account-list").addEventListener("click", (event) => {
    const button = event.target.closest(".demo-account");
    if (!button) return;
    loginForm.elements.loginId.value = button.dataset.id;
    loginForm.elements.password.value = button.dataset.password;
    loginForm.querySelector(".form-error").textContent = "";
    loginForm.querySelector("button[type=submit]").focus();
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

    if (isShop && !code) {
      error.textContent = "⚠️ Please type the invite code for your shop.";
      return;
    }
    try {
      Store.signUp({
        loginId: signupForm.elements.loginId.value,
        password: signupForm.elements.password.value,
        nickname: signupForm.elements.nickname.value,
        inviteCode: isShop ? code : "",
      });
    } catch (problem) {
      error.textContent = "⚠️ " + problem.message;
      return;
    }
    goOn();
  });

  // ===== Start =====
  const me = Store.me();
  if (me) {
    // Already logged in: say so, and offer to log out first
    loginForm.insertAdjacentHTML("afterbegin", `
      <p class="panel already-in">You're logged in as <strong>${escapeHTML(me.nickname)}</strong>.
      <a href="${START_PAGE[me.role]}">Go to my page →</a></p>`);
  }
  if (params.has("signup")) showTab("signup");
  // Came from "I have an invite code" on the For shops page
  if (params.get("next") === "shop.html" && params.has("signup")) {
    signupForm.elements.isShop.checked = true;
    inviteField.hidden = false;
  }
})();

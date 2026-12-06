// ===== Home page =====

(() => {
  const together = document.querySelector(".together");

  function refresh() {
    const numbers = communityNumbers();
    showStats(together, numbers);
    together.querySelector(".car-line").textContent = carLineText(numbers.co2);
    // Guest view first; once logged in, say hello and link to your own page
    const me = Store.me();
    document.querySelector(".signup-button").hidden = Boolean(me);
    document.querySelector(".home-status").innerHTML = me
      ? `👋 Welcome back, <strong>${escapeHTML(me.nickname)}</strong>! <a href="${ROLE_LINKS[me.role].href}">Go to ${ROLE_LINKS[me.role].label} →</a>`
      : `👀 You're looking around as a <strong>guest</strong>. <a href="login.html">Log in</a> or <a href="login.html?signup">sign up</a> to reserve food.`;
  }

  refresh();
  Store.onChange(refresh);
})();

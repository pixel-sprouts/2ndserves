// ===== Home page =====

(() => {
  const together = document.querySelector(".together");

  function refresh() {
    const numbers = communityNumbers();
    showStats(together, numbers);
    together.querySelector(".car-line").textContent = carLineText(numbers.co2);
    // Already logged in? No need for "Join free".
    document.querySelector(".signup-button").hidden = Boolean(Store.me());
  }

  refresh();
  Store.onChange(refresh);
})();

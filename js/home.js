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

  // ===== Tonight's food ticker: a moving banner of the food on sale =====
  const ticker = document.querySelector(".ticker");
  const track = document.querySelector(".ticker-track");

  function drawTicker() {
    const foods = Store.listedFood().filter((food) => food.quantity > 0);
    ticker.hidden = foods.length === 0;
    if (!foods.length) return;

    const items = foods.map((food) => {
      const percentOff = Math.round((1 - food.salePrice / food.price) * 100);
      return `
        <a class="ticker-item" href="food.html">
          <span class="ticker-emoji" aria-hidden="true">${escapeHTML(food.emoji)}</span>
          <span class="ticker-name">${escapeHTML(food.name)}</span>
          <span class="ticker-shop">${escapeHTML(food.shop?.name || "")}</span>
          <strong class="ticker-price">${money(food.salePrice)}</strong>
          <span class="ticker-off">-${percentOff}%</span>
        </a>`;
    }).join("");

    // The list is drawn twice, so when the first copy slides away the
    // second one is already there and the banner never has a gap.
    track.innerHTML = items + items.replaceAll('class="ticker-item"', 'class="ticker-item" aria-hidden="true" tabindex="-1"');
    track.style.animationDuration = `${Math.max(20, foods.length * 5)}s`;
  }

  refresh();
  drawTicker();
  Store.onChange(refresh);
  Store.onChange(drawTicker);
})();

// ===== For shops: top food savers and tiers =====

(() => {
  const board = document.querySelector(".leaderboard");
  const MEDALS = ["🥇", "🥈", "🥉"];

  // Tier legend
  document.querySelector(".tier-legend").innerHTML = SHOP_TIERS.map((tier, i) => {
    const next = SHOP_TIERS[i + 1];
    const range = next ? `${tier.fromKg}–${next.fromKg} kg saved` : `${tier.fromKg} kg or more`;
    return `<li class="tier-${tier.name.toLowerCase()}"><span class="tier-legend-emoji" aria-hidden="true">${tier.emoji}</span> <strong>${escapeHTML(tier.name)}</strong> <span class="muted">${range}</span></li>`;
  }).join("");

  function draw() {
    board.innerHTML = Store.leaderboard().map((shop, i) => `
      <li class="leader">
        <span class="leader-rank" aria-label="Number ${i + 1}">${MEDALS[i] || i + 1}</span>
        <div class="leader-info">
          <p class="leader-name">${escapeHTML(shop.name)}</p>
          <p class="muted">${CATEGORIES[shop.category] || ""} · ${escapeHTML(shop.area)} · ${shop.foodListed} food tonight</p>
        </div>
        <div class="leader-numbers">
          ${tierBadge(shop.kg, SHOP_TIERS)}
          <p><strong>${kg(shop.kg)}</strong> saved · 🌏 ${kg(co2For(shop.kg))} CO₂</p>
        </div>
      </li>`).join("") || `<li class="muted">No shops yet.</li>`;

    document.querySelector(".seller-link").hidden = Store.me()?.role !== "seller";
  }

  draw();
  Store.onChange(draw);
})();

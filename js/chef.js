// ===== Leftover Chef =====
// The recipes are saved in js/leftover-chef.js (made with AI, checked by Emma).
// No AI is called while you use the site.

(() => {
const chefSection = document.querySelector("#chef");
const chefPicks = document.querySelector(".chef-picks");
const chefResults = document.querySelector(".chef-results");
const chefData = window.LEFTOVER_CHEF;
const picked = new Set();      // kinds of food the visitor chose

// Draw one button per food kind, highlighted if it's picked
function drawChefPicks() {
  chefPicks.innerHTML = Object.entries(KINDS).map(([key, kind]) => `
    <button class="chef-pick ${picked.has(key) ? "picked" : ""}" data-id="${key}" aria-pressed="${picked.has(key)}">
      <span aria-hidden="true">${kind.emoji}</span> ${escapeHTML(kind.name)}
    </button>
  `).join("");
}

// Food you reserved (and haven't collected yet) is picked for you
function pickMyReservedFood() {
  if (!Store.me()) return;
  for (const reservation of Store.myReservations()) {
    if (reservation.status === "reserved" && KINDS[reservation.kind]) picked.add(reservation.kind);
  }
  drawChefPicks();
}

// Finds saved recipes where ALL the foods in the key are picked.
// Recipes that use two foods together come first.
function findRecipes() {
  const matches = [];
  for (const [key, recipes] of Object.entries(chefData.recipes)) {
    const ids = key.split("+");
    if (ids.every((id) => picked.has(id))) {
      for (const recipe of recipes) matches.push({ ids, recipe });
    }
  }
  return matches.sort((a, b) => b.ids.length - a.ids.length);
}

function recipeCard({ ids, recipe }) {
  const emojis = ids.map((id) => KINDS[id]?.emoji || "").join(" + ");
  return `
    <article class="recipe">
      <p class="recipe-uses">Uses: ${emojis}</p>
      <h3>${escapeHTML(recipe.name)}</h3>
      <p class="recipe-meta">
        <span>⏱️ ${escapeHTML(recipe.time)}</span>
        <span class="recipe-level">${escapeHTML(recipe.difficulty)}</span>
      </p>
      <p class="recipe-extras"><strong>You'll also need:</strong> ${recipe.extras.map(escapeHTML).join(", ")}</p>
      <ol class="recipe-steps">
        ${recipe.steps.map((step) => `<li>${escapeHTML(step)}</li>`).join("")}
      </ol>
      <p class="recipe-saves">🌱 ${escapeHTML(recipe.saves)}</p>
      <p class="recipe-credit">✨ Made with ${escapeHTML(recipe.madeWith)} · checked by ${escapeHTML(chefData.checkedBy)}</p>
    </article>
  `;
}

function showRecipes() {
  if (picked.size === 0) {
    chefResults.innerHTML = `<p class="chef-message">👆 Pick at least one food first!</p>`;
    return;
  }
  const matches = findRecipes();
  chefResults.innerHTML = matches.length > 0
    ? `<div class="recipes">${matches.map(recipeCard).join("")}</div>`
    : `<p class="chef-message">🤔 Leftover Chef has no recipes for that yet.</p>`;
}

if (chefSection && chefData) {
  chefSection.querySelector(".chef-prompt-text").textContent = chefData.prompt;
  drawChefPicks();
  pickMyReservedFood();

  chefPicks.addEventListener("click", (event) => {
    const button = event.target.closest(".chef-pick");
    if (!button) return;
    const id = button.dataset.id;
    if (picked.has(id)) picked.delete(id);
    else picked.add(id);
    drawChefPicks();
  });

  // Short "cooking" animation, then show the saved recipes
  chefSection.querySelector(".chef-cook").addEventListener("click", () => {
    chefResults.innerHTML = `<p class="chef-loading"><span class="pan" aria-hidden="true">🍳</span> Finding recipes…</p>`;
    setTimeout(showRecipes, reduceMotion ? 0 : 900);
  });
}
})();

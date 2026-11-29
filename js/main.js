// ===== Mobile menu =====
const navToggle = document.querySelector(".nav-toggle");
const nav = document.querySelector(".site-nav");

if (navToggle && nav) {
  navToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

// ===== Saving data in the browser (localStorage) =====
// localStorage can be blocked in private windows, so always use these helpers.
function loadData(key, defaultValue) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not saved — the site still works, it just won't remember.
  }
}

// ===== The "Try it" form =====
const form = document.querySelector("#ai-form");
const input = document.querySelector("#ai-input");
const output = document.querySelector("#ai-output");

function findAnswer(question) {
  const answers = window.AI_FALLBACK || {};
  const text = question.toLowerCase();
  // Look for a saved answer whose keyword appears in what the visitor typed.
  for (const keyword of Object.keys(answers)) {
    if (text.includes(keyword.toLowerCase())) {
      return answers[keyword];
    }
  }
  return null;
}

if (form && input && output) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;

    // TODO: this is where your own idea goes. You could:
    //  - match saved answers (below), or
    //  - run a small AI model in the browser, or
    //  - let the visitor paste their own API key (never commit yours!)
    const answer = findAnswer(question);
    output.textContent =
      answer ?? "Sorry, I don't have an answer for that yet. Try another one!";

    // Example: remember what the visitor asked
    const history = loadData("2ndserves-history", []);
    history.push(question);
    saveData("2ndserves-history", history);
  });
}

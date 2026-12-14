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

  // ===== The phone in the hero: shows how 2ndServes works =====
  // It takes tonight's real food and plays 4 steps for each one:
  //   0 the food appears → 1 the price drops → 2 reserved, with a pickup code → 3 food saved
  // The look of each step is in css/style.css (.phone[data-step="…"]).
  const phone = document.querySelector(".phone");
  const STEP_TIME = 1700;   // milliseconds per step
  let foodIndex = 0;

  function showFood(food) {
    const off = Math.round((1 - food.salePrice / food.price) * 100);
    phone.querySelector(".demo-emoji").textContent = food.emoji;
    phone.querySelector(".demo-name").textContent = food.name;
    phone.querySelector(".demo-shop").textContent = `${food.shop?.name || ""} · ${food.shop?.area || ""}`;
    phone.querySelector(".demo-new").textContent = money(food.salePrice);
    phone.querySelector(".demo-old").textContent = money(food.price);
    phone.querySelector(".demo-off").textContent = `−${off}%`;
    phone.querySelector(".demo-code strong").textContent = pickupCode(food.id + foodIndex);
    phone.querySelector(".demo-saved strong").textContent = `+${kg(food.weightKg)}`;
    phone.style.setProperty("--saved", `${Math.min(100, 30 + food.weightKg * 60)}%`);
  }

  function setStep(step) {
    phone.dataset.step = String(step);
    phone.querySelector(".demo-button").textContent = step >= 2 ? "Reserved ✓" : "Reserve";
  }

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  let playing = false;

  // Wait here while the tab is hidden or animations are switched off
  async function waitUntilMoving() {
    while (document.hidden || reduceMotion) await wait(500);
  }

  async function playPhone() {
    playing = true;
    while (true) {
      const foods = Store.listedFood().filter((food) => food.quantity > 0);
      if (foods.length === 0) return;
      showFood(foods[foodIndex % foods.length]);
      phone.classList.remove("is-changing");
      for (let step = 0; step <= 3; step++) {
        await waitUntilMoving();
        setStep(step);
        await wait(step === 3 ? STEP_TIME * 1.6 : STEP_TIME);
      }
      await waitUntilMoving();
      phone.classList.add("is-changing");   // fade out, then the next food
      await wait(450);
      foodIndex++;
    }
  }

  if (phone) {
    const first = Store.listedFood().find((food) => food.quantity > 0);
    if (first) showFood(first);
    // Animations off: show the finished story without moving
    if (reduceMotion) setStep(3);
    else playPhone();

    // The Animations button was pressed
    document.addEventListener("motionchange", () => {
      if (reduceMotion) {
        phone.classList.remove("is-changing");
        setStep(3);
      } else if (!playing) {
        playPhone();
      }
    });
  }

  // ===== Hero video (only if one is set in js/config.js) =====
  const hero = document.querySelector(".hero");
  if (HERO_VIDEO && hero) {
    const video = document.createElement("video");
    video.className = "hero-video";
    video.src = HERO_VIDEO;
    video.muted = true;          // videos may only play by themselves when muted
    video.loop = true;
    video.playsInline = true;    // play inside the page on iPhones, not full screen
    video.preload = "auto";
    video.setAttribute("aria-hidden", "true");   // it's decoration; the words say it all

    // A button to stop the video (moving things can be distracting)
    const button = document.createElement("button");
    button.className = "video-button";
    button.type = "button";

    function showButton(playing) {
      button.textContent = playing ? "⏸ Pause" : "▶ Play";
      button.setAttribute("aria-label", playing ? "Pause the background video" : "Play the background video");
    }

    button.addEventListener("click", () => {
      if (video.paused) video.play();
      else video.pause();
    });
    video.addEventListener("play", () => showButton(true));
    video.addEventListener("pause", () => showButton(false));

    // Only switch to the video once it can really play (if the file is missing, nothing changes)
    video.addEventListener("loadeddata", () => {
      hero.classList.add("has-video");
      showButton(false);
      // People who turned on "reduce motion" see the first frame, and can press Play
      if (!reduceMotion) video.play().catch(() => showButton(false));
    }, { once: true });

    // The Animations button also stops or starts the video
    document.addEventListener("motionchange", () => {
      if (reduceMotion) video.pause();
      else video.play().catch(() => showButton(false));
    });

    hero.prepend(video);
    hero.append(button);
  }
})();

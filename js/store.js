// ===== Where 2ndServes keeps its data =====
//
// Everything is saved in this browser (localStorage), as one bundle of data:
//   shops, invites, users, products (food) and reservations.
// Nothing is sent over the internet, so the site works offline too.
//
// Logging in uses a user ID and a password. This is a PRETEND login for the
// demo: the password is scrambled before it is saved, but because everything
// stays in this browser it is not really safe. Never use a real password here.
// A real app would check passwords on a server.
//
// Which account is logged in is remembered per browser tab (sessionStorage),
// so you can be a buyer in one tab and a shop in another during a demo.
//
// The "rules" below decide who may do what (like a real server would):
//   buyer  : reserves food, cancels their own reservations
//   seller : manages their own shop's food and pickups
//   admin  : adds shops and makes invite codes
// If something isn't allowed, the function stops with a friendly message.

const Store = (() => {
  const DATA_KEY = "2ndserves-data";
  const USER_KEY = "2ndserves-current-user";
  const VERSION = 2; // change this to start everyone again from the demo data

  // ----- Small helpers -----
  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // 8 letters/numbers that are easy to read (no 0/O or 1/I)
  function newCode() {
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 8; i++) code += letters[Math.floor(Math.random() * letters.length)];
    return code;
  }

  // Scrambles a password so it isn't saved as plain text (cyrb53 hash).
  // Fine for a pretend login, NOT strong enough for a real one.
  function scramble(text) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  // The same password gives a different scramble for each user ID
  function passwordHash(loginId, password) {
    return scramble(`2ndserves:${loginId}:${password}`);
  }

  function stop(message) {
    throw new Error(message);
  }

  const copy = (thing) => JSON.parse(JSON.stringify(thing));
  const now = () => new Date().toISOString();

  // ----- The pretend accounts (used by the demo data below) -----
  // Demo passwords are shown on the log-in page on purpose: anyone may try them.
  const DEMO_ACCOUNTS = [
    { id: "user-admin", loginId: "admin",      password: "admin123", nickname: "2ndServes Team", role: "admin",  shopId: null },
    { id: "user-baker", loginId: "bakertan",   password: "baker123", nickname: "Baker Tan",      role: "seller", shopId: "shop-sunrise" },
    { id: "user-fresh", loginId: "freshmei",   password: "fresh123", nickname: "FreshMart Mei",  role: "seller", shopId: "shop-fresh" },
    { id: "user-hero",  loginId: "foodhero",   password: "hero123",  nickname: "FoodHero",       role: "buyer",  shopId: null },
    { id: "user-leaf",  loginId: "greenleaf",  password: "leaf123",  nickname: "GreenLeaf",      role: "buyer",  shopId: null },
    { id: "user-snack", loginId: "snacksaver", password: "snack123", nickname: "SnackSaver",     role: "buyer",  shopId: null },
  ];

  // ----- Loading and saving -----
  let data = load();

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(DATA_KEY));
      if (saved && saved.version === VERSION) return saved;
    } catch { /* blocked or broken: start from the demo data */ }
    const fresh = demoData();
    write(fresh);
    return fresh;
  }

  function write(bundle) {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(bundle));
    } catch { /* not saved (private window?), the site still works until you leave */ }
  }

  function save() {
    write(data);
  }

  // When another tab changes the data, load it again and tell the page
  const listeners = [];
  window.addEventListener("storage", (event) => {
    if (event.key === DATA_KEY) {
      data = load();
      listeners.forEach((listener) => listener());
    }
  });

  function onChange(listener) {
    listeners.push(listener);
  }

  // ----- Who is logged in (this tab only) -----
  let currentUserId = null;
  try { currentUserId = sessionStorage.getItem(USER_KEY); } catch { /* blocked */ }

  function rememberUser(id) {
    currentUserId = id;
    try {
      if (id) sessionStorage.setItem(USER_KEY, id);
      else sessionStorage.removeItem(USER_KEY);
    } catch { /* blocked: remembered until the page changes */ }
  }

  function findUser(id) {
    return data.users.find((user) => user.id === id) || null;
  }

  // A user without the scrambled password (pages never need it)
  function safeUser(user) {
    if (!user) return null;
    const { passwordHash: _hidden, ...rest } = user;
    return copy(rest);
  }

  function me() {
    return currentUserId ? safeUser(findUser(currentUserId)) : null;
  }

  function needLogin() {
    const user = findUser(currentUserId);
    if (!user) stop("Please log in first.");
    return user;
  }

  function needAdmin() {
    const user = needLogin();
    if (user.role !== "admin") stop("Only admins can do this.");
    return user;
  }

  // The logged-in seller's shop (or any shop for an admin)
  function canManageShop(shopId) {
    const user = findUser(currentUserId);
    return Boolean(user && ((user.role === "seller" && user.shopId === shopId) || user.role === "admin"));
  }

  function findShop(id) {
    return data.shops.find((shop) => shop.id === id) || null;
  }

  function withShop(thing) {
    return { ...copy(thing), shop: copy(findShop(thing.shopId)) };
  }

  // ----- Accounts -----
  function cleanLoginId(loginId) {
    return String(loginId || "").trim().toLowerCase();
  }

  function findByLoginId(loginId) {
    const id = cleanLoginId(loginId);
    return data.users.find((user) => user.loginId === id) || null;
  }

  function logIn(loginId, password) {
    const user = findByLoginId(loginId);
    // Same message for a wrong ID and a wrong password, so nobody can guess which IDs exist
    if (!user || user.passwordHash !== passwordHash(user.loginId, String(password || ""))) {
      stop("Wrong user ID or password. Please try again.");
    }
    rememberUser(user.id);
    return me();
  }

  function logOut() {
    rememberUser(null);
  }

  function checkLoginId(loginId) {
    const id = cleanLoginId(loginId);
    if (!id) stop("Please choose a user ID.");
    if (!/^[a-z0-9_-]{3,20}$/.test(id)) stop("Your user ID needs 3 to 20 letters or numbers (no spaces).");
    if (findByLoginId(id)) stop("That user ID is taken. Try another one!");
    return id;
  }

  function checkPassword(password) {
    const text = String(password || "");
    if (text.length < 6) stop("Your password needs at least 6 letters or numbers.");
    if (text.length > 30) stop("Your password can be up to 30 letters.");
    return text;
  }

  function cleanNickname(nickname) {
    const name = String(nickname || "").trim();
    if (!name) stop("Please choose a nickname.");
    if (name.length > 30) stop("Your nickname can be up to 30 letters.");
    return name;
  }

  function nicknameTaken(name, exceptId) {
    return data.users.some((user) => user.id !== exceptId && user.nickname.toLowerCase() === name.toLowerCase());
  }

  function findInvite(code) {
    const clean = String(code || "").trim().toUpperCase();
    return data.invites.find((invite) => invite.code === clean && !invite.usedBy) || null;
  }

  // New account: a buyer, or a seller if a good invite code is given.
  // The nickname is what shops see; if it's left empty, the user ID is used.
  function signUp({ loginId, password, nickname, inviteCode }) {
    const id = checkLoginId(loginId);
    const pass = checkPassword(password);
    let name = cleanNickname(nickname || id);
    if (nicknameTaken(name)) {
      if (nickname) stop("Someone already uses that nickname. Try another one!");
      let n = 2;
      while (nicknameTaken(`${id}${n}`)) n++;
      name = `${id}${n}`;
    }
    if (inviteCode && !findInvite(inviteCode)) stop("That invite code is not right, or it was already used.");

    const user = {
      id: newId(), loginId: id, passwordHash: passwordHash(id, pass),
      nickname: name, role: "buyer", shopId: null, createdAt: now(),
    };
    data.users.push(user);
    save();
    rememberUser(user.id);
    if (inviteCode) redeemInvite(inviteCode);
    return me();
  }

  // Change your password (you must know the old one)
  function changePassword(oldPassword, newPassword) {
    const user = needLogin();
    if (user.passwordHash !== passwordHash(user.loginId, String(oldPassword || ""))) {
      stop("Your old password is not right.");
    }
    user.passwordHash = passwordHash(user.loginId, checkPassword(newPassword));
    save();
  }

  // The pretend accounts, so visitors and judges can try every kind of user
  function demoAccounts() {
    return copy(DEMO_ACCOUNTS);
  }

  // A logged-in user types the invite code from an admin and becomes that shop's seller
  function redeemInvite(code) {
    const user = needLogin();
    if (user.role === "admin") stop("Admins cannot join a shop.");
    const invite = findInvite(code);
    if (!invite) stop("That invite code is not right, or it was already used.");

    invite.usedBy = user.id;
    invite.usedAt = now();
    user.role = "seller";
    user.shopId = invite.shopId;
    save();
    return copy(findShop(invite.shopId));
  }

  function changeNickname(nickname) {
    const user = needLogin();
    const name = cleanNickname(nickname);
    if (nicknameTaken(name, user.id)) stop("Someone on this device already uses that nickname.");
    user.nickname = name;
    save();
  }

  // ----- Food -----
  // Food that buyers can see tonight, with its shop
  function listedFood() {
    return data.products.filter((food) => food.isActive).map(withShop);
  }

  function myShopFood() {
    const user = needLogin();
    return data.products
      .filter((food) => food.shopId === user.shopId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(withShop);
  }

  function checkFood(food) {
    if (!food.name) stop("Please say what the food is.");
    if (food.name.length > 50) stop("The food name can be up to 50 letters.");
    if (!(food.price > 0)) stop("Please type the normal price.");
    if (food.price > 100) stop("The normal price should be S$100 or less.");
    if (!(food.salePrice > 0)) stop("Please type the 2ndServes price.");
    if (food.salePrice >= food.price) stop("The 2ndServes price should be lower than the normal price.");
    if (!(food.pickupTo > food.pickupFrom)) stop("\"Pickup until\" should be later than \"Pickup from\".");
    if (!(food.quantity >= 1 && food.quantity <= 50)) stop("\"How many?\" should be from 1 to 50.");
    if (!(food.weightKg > 0 && food.weightKg <= 5)) stop("Please choose a size.");
  }

  function addFood(fields) {
    const user = needLogin();
    const shopId = user.role === "admin" ? fields.shopId : user.shopId;
    if (!canManageShop(shopId)) stop("Only the shop's own sellers can add food.");

    const food = {
      id: newId(),
      shopId,
      name: String(fields.name || "").trim(),
      emoji: fields.emoji || "🍱",
      kind: fields.kind || null,
      price: Number(fields.price),
      salePrice: Number(fields.salePrice),
      pickupFrom: fields.pickupFrom,
      pickupTo: fields.pickupTo,
      quantity: Math.round(Number(fields.quantity)),
      weightKg: Number(fields.weightKg),
      isActive: true,
      createdAt: now(),
    };
    checkFood(food);
    data.products.push(food);
    save();
    return copy(food);
  }

  // Sellers can change how many are left, and hide or show their food
  function changeFood(foodId, changes) {
    const food = data.products.find((item) => item.id === foodId);
    if (!food || !canManageShop(food.shopId)) stop("You can only change your own shop's food.");
    if ("quantity" in changes) food.quantity = Math.max(0, Math.min(50, Math.round(changes.quantity)));
    if ("isActive" in changes) food.isActive = Boolean(changes.isActive);
    save();
  }

  // Reservations already made are kept, so the impact numbers don't change
  function deleteFood(foodId) {
    const food = data.products.find((item) => item.id === foodId);
    if (!food || !canManageShop(food.shopId)) stop("You can only delete your own shop's food.");
    data.products = data.products.filter((item) => item.id !== foodId);
    save();
  }

  // ----- Reservations -----
  // Reserve one item. It comes out of the shop's stock straight away.
  function reserve(foodId) {
    const user = needLogin();
    const food = data.products.find((item) => item.id === foodId);
    if (!food || !food.isActive) stop("This food is not available any more.");
    if (food.quantity < 1) stop("Sorry, it is sold out.");
    if (user.role === "seller" && user.shopId === food.shopId) stop("You cannot reserve food from your own shop.");

    food.quantity -= 1;

    // Already reserved this food? Add one more to the same reservation.
    const existing = data.reservations.find((r) =>
      r.buyerId === user.id && r.productId === food.id && r.status === "reserved" && r.quantity < 10);

    if (existing) {
      existing.quantity += 1;
      existing.updatedAt = now();
    } else {
      // A copy of the food's details is kept with the reservation
      data.reservations.push({
        id: newId(),
        productId: food.id,
        shopId: food.shopId,
        buyerId: user.id,
        buyerName: user.nickname,
        productName: food.name,
        emoji: food.emoji,
        kind: food.kind,
        quantity: 1,
        weightKg: food.weightKg,
        price: food.price,
        salePrice: food.salePrice,
        pickupFrom: food.pickupFrom,
        pickupTo: food.pickupTo,
        status: "reserved",
        createdAt: now(),
        updatedAt: now(),
      });
    }
    save();
    return withShop(food);
  }

  // Cancel (buyer, shop or admin) or mark as collected (shop or admin)
  function updateReservation(reservationId, status) {
    const user = needLogin();
    const reservation = data.reservations.find((r) => r.id === reservationId);
    if (!reservation) stop("Reservation not found.");
    if (reservation.status !== "reserved") stop("This reservation is already finished.");
    const isShop = canManageShop(reservation.shopId);

    if (status === "cancelled") {
      if (reservation.buyerId !== user.id && !isShop) stop("You cannot change this reservation.");
      // Put the food back so someone else can reserve it
      const food = data.products.find((item) => item.id === reservation.productId);
      if (food) food.quantity = Math.min(50, food.quantity + reservation.quantity);
    } else if (status === "collected") {
      if (!isShop) stop("Only the shop can mark food as collected.");
    } else {
      stop("Unknown status.");
    }

    reservation.status = status;
    reservation.updatedAt = now();
    save();
  }

  function newestFirst(list) {
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  function myReservations() {
    const user = needLogin();
    return newestFirst(data.reservations.filter((r) => r.buyerId === user.id)).map(withShop);
  }

  function shopReservations() {
    const user = needLogin();
    return newestFirst(data.reservations.filter((r) => r.shopId === user.shopId)).map(withShop);
  }

  // ----- Numbers for everyone (totals only) -----
  const counts = (r) => r.status !== "cancelled";

  function totals(reservations) {
    const counted = reservations.filter(counts);
    return {
      items: counted.reduce((sum, r) => sum + r.quantity, 0),
      kg: counted.reduce((sum, r) => sum + r.quantity * r.weightKg, 0),
      moneySaved: counted.reduce((sum, r) => sum + r.quantity * (r.price - r.salePrice), 0),
      earned: counted.reduce((sum, r) => sum + r.quantity * r.salePrice, 0),
    };
  }

  function communityStats() {
    return {
      ...totals(data.reservations),
      shops: data.shops.length,
      buyers: data.users.filter((user) => user.role === "buyer").length,
    };
  }

  // Shops, with the most food saved first
  function leaderboard() {
    return data.shops
      .map((shop) => ({
        ...copy(shop),
        ...totals(data.reservations.filter((r) => r.shopId === shop.id)),
        foodListed: data.products.filter((food) => food.shopId === shop.id && food.isActive && food.quantity > 0).length,
      }))
      .sort((a, b) => b.kg - a.kg || a.name.localeCompare(b.name));
  }

  function myShop() {
    const user = needLogin();
    const shop = findShop(user.shopId);
    if (!shop) stop("You don't have a shop yet.");
    return { ...copy(shop), ...totals(data.reservations.filter((r) => r.shopId === shop.id)) };
  }

  // ----- Admin -----
  function adminView() {
    needAdmin();
    return {
      users: newestFirst(data.users.map(safeUser)),
      invites: copy(data.invites.filter((invite) => !invite.usedBy)),
    };
  }

  function createShop(name, area, category) {
    needAdmin();
    const shop = {
      id: newId(),
      name: String(name || "").trim(),
      area: String(area || "").trim(),
      category,
      createdAt: now(),
    };
    if (!shop.name || shop.name.length > 40) stop("Please type the shop name (up to 40 letters).");
    if (!shop.area || shop.area.length > 30) stop("Please type the area (up to 30 letters).");
    if (!["bakery", "supermarket", "hawker"].includes(category)) stop("Please choose the type of shop.");
    data.shops.push(shop);
    const code = makeInvite(shop.id);
    save();
    return code;
  }

  function makeInvite(shopId) {
    let code = newCode();
    while (data.invites.some((invite) => invite.code === code)) code = newCode();
    data.invites.push({ code, shopId, usedBy: null, usedAt: null, createdAt: now() });
    return code;
  }

  function newInvite(shopId) {
    needAdmin();
    if (!findShop(shopId)) stop("Shop not found.");
    const code = makeInvite(shopId);
    save();
    return code;
  }

  function removeSeller(userId) {
    needAdmin();
    const user = findUser(userId);
    if (user && user.role === "seller") {
      user.role = "buyer";
      user.shopId = null;
      save();
    }
  }

  // Start again from the demo data (handy before a presentation)
  function resetDemo() {
    needAdmin();
    data = demoData();
    save();
    const admin = data.users.find((user) => user.role === "admin");
    rememberUser(admin.id);
  }

  // ----- The demo data (pretend shops, food and people) -----
  function demoData() {
    const shops = [
      { id: "shop-sunrise", name: "Sunrise Bakery",        area: "Tampines",    category: "bakery" },
      { id: "shop-fresh",   name: "FreshMart",             area: "Bedok",       category: "supermarket" },
      { id: "shop-lim",     name: "Uncle Lim's Kitchen",   area: "Pasir Ris",   category: "hawker" },
      { id: "shop-bamboo",  name: "Golden Bamboo Dim Sum", area: "Jurong East", category: "hawker" },
    ];

    const users = DEMO_ACCOUNTS.map(({ password, ...user }) => ({
      ...user,
      passwordHash: passwordHash(user.loginId, password),
    }));

    //  [shop, id, name, emoji, kind, price, salePrice, from, to, quantity, weightKg]
    const foodRows = [
      ["shop-sunrise", "croissants", "Butter croissants (pack of 3)", "🥐", "croissants", 7.5, 3.0, "20:00", "21:00", 4, 0.2],
      ["shop-sunrise", "bread",      "Wholemeal bread loaf",          "🍞", "bread",      4.2, 1.8, "20:00", "21:00", 6, 0.4],
      ["shop-sunrise", "muffins",    "Blueberry muffins (pack of 4)", "🧁", "muffins",    8.0, 3.5, "20:00", "21:00", 5, 0.4],
      ["shop-fresh",   "bananas",    "Ripe bananas (1 bunch)",        "🍌", "bananas",    2.95, 1.0, "21:00", "22:00", 8, 0.8],
      ["shop-fresh",   "vegetables", "Mixed vegetables bag",          "🥦", "vegetables", 5.0, 2.0, "21:00", "22:00", 3, 0.5],
      ["shop-fresh",   "apples",     "Apples (bag of 6)",             "🍎", "apples",     4.5, 2.0, "21:00", "22:00", 7, 1.0],
      ["shop-lim",     "rice",       "Plain rice (large box)",        "🍚", "rice",       2.0, 0.8, "20:30", "21:30", 10, 0.6],
      ["shop-lim",     "chicken",    "Roast chicken (half)",          "🍗", "chicken",   12.0, 5.0, "20:30", "21:30", 2, 0.6],
      ["shop-bamboo",  "dumplings",  "Steamed dumplings (6 pieces)",  "🥟", "dumplings",  6.0, 2.5, "21:00", "21:45", 3, 0.3],
    ];
    const longAgo = "2026-12-01T12:00:00.000Z";
    const products = foodRows.map(([shopId, id, name, emoji, kind, price, salePrice, pickupFrom, pickupTo, quantity, weightKg]) => ({
      id: "food-" + id, shopId, name, emoji, kind, price, salePrice, pickupFrom, pickupTo, quantity, weightKg,
      isActive: true, createdAt: longAgo,
    }));

    // Food saved on earlier days, so the tiers and numbers aren't all zero.
    //  [buyer, food, how many, days ago]
    const pastRows = [
      ["user-hero", "bread", 3, 6], ["user-hero", "bananas", 2, 5], ["user-hero", "rice", 2, 3],
      ["user-leaf", "apples", 4, 6], ["user-leaf", "croissants", 5, 4], ["user-leaf", "muffins", 6, 2],
      ["user-snack", "bread", 8, 5], ["user-snack", "muffins", 9, 3], ["user-snack", "dumplings", 3, 1],
      ["user-leaf", "vegetables", 5, 1], ["user-snack", "bananas", 4, 2], ["user-hero", "muffins", 7, 1],
      ["user-leaf", "bread", 9, 2], ["user-snack", "croissants", 10, 4], ["user-leaf", "muffins", 8, 5],
    ];
    const reservations = pastRows.map(([buyerId, foodKey, quantity, daysAgo], i) => {
      const food = products.find((item) => item.id === "food-" + foodKey);
      const when = new Date(Date.parse("2026-12-06T13:00:00.000Z") - daysAgo * 86400000).toISOString();
      return {
        id: `past-${i + 1}`,
        productId: food.id,
        shopId: food.shopId,
        buyerId,
        buyerName: users.find((user) => user.id === buyerId).nickname,
        productName: food.name,
        emoji: food.emoji,
        kind: food.kind,
        quantity,
        weightKg: food.weightKg,
        price: food.price,
        salePrice: food.salePrice,
        pickupFrom: food.pickupFrom,
        pickupTo: food.pickupTo,
        status: "collected",
        createdAt: when,
        updatedAt: when,
      };
    });

    // One invite code per shop that has no seller yet, and one spare for Sunrise Bakery
    const invites = [
      { code: "LIMS2026", shopId: "shop-lim",     usedBy: null, usedAt: null, createdAt: longAgo },
      { code: "BAMBOO26", shopId: "shop-bamboo",  usedBy: null, usedAt: null, createdAt: longAgo },
      { code: "SUNRISE2", shopId: "shop-sunrise", usedBy: null, usedAt: null, createdAt: longAgo },
    ];

    return {
      version: VERSION,
      shops: shops.map((shop) => ({ ...shop, createdAt: longAgo })),
      users: users.map((user) => ({ ...user, createdAt: longAgo })),
      products,
      reservations,
      invites,
    };
  }

  return {
    onChange, me, logIn, logOut, signUp, redeemInvite, changeNickname, changePassword, demoAccounts,
    listedFood, myShopFood, addFood, changeFood, deleteFood,
    reserve, updateReservation, myReservations, shopReservations,
    communityStats, leaderboard, myShop,
    adminView, createShop, newInvite, removeSeller, resetDemo,
  };
})();

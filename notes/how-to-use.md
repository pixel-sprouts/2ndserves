# How to use the new 2ndServes 🌱

Hi Emma! 2ndServes is now a real **web app**. People can make an account, shops can sell their leftover food, and everyone can see how much food and CO₂ they have saved.

This guide explains how it works, how to try it, and how to show it at the presentation.

---

## 1. Before you start (on your Mac)

The new version is on GitHub. Before you change anything, get it first. In Terminal, in the 2ndServes folder, type:

```bash
git pull
```

Do this **every time** before you start working, so your Mac and GitHub have the same files.

## 2. How to open it

You can open it in two ways:

- **On the internet:** go to https://2ndserves.com
- **Without internet:** double-click `index.html` in the folder. Everything still works.

---

## 3. Three kinds of people

| Who | What they do | How they join |
|---|---|---|
| 🙋 **Buyer** | Reserves leftover food, picks it up, sees how much good they have done | Signs up by themselves |
| 🏪 **Shop (seller)** | Lists leftover food, sees who is coming to pick it up | Needs an **invite code** from the 2ndServes team |
| 🛠️ **2ndServes team (admin)** | Adds new shops, makes invite codes, looks after everyone | That's you! |

Why do shops need an invite code? So nobody can pretend to be a shop. The team checks the shop first, then gives them a code.

## 4. Logging in

When you open 2ndServes, you are a **guest** 👀. Guests can look at everything: tonight's food, Leftover Chef, the top shops. To reserve or sell food, you need to log in.

Click **Log in** and type your **user ID** and **password**.

These test accounts are already there:

| Account | User ID | Password | Role |
|---|---|---|---|
| 2ndServes Team | `admin` | `admin123` | 🛠️ Admin |
| Baker Tan | `bakertan` | `baker123` | 🏪 Seller at Sunrise Bakery |
| FreshMart Mei | `freshmei` | `fresh123` | 🏪 Seller at FreshMart |
| FoodHero | `foodhero` | `hero123` | 🙋 Buyer |
| GreenLeaf | `greenleaf` | `leaf123` | 🙋 Buyer |
| SnackSaver | `snacksaver` | `snack123` | 🙋 Buyer |

You don't have to remember them! On the log-in page, open **🧪 Trying the demo? Use a test account** and click one. It fills in the user ID and password for you. Then press **Log in**.

To change account, click **Log out**, then log in as someone else.

⚠️ This is a **practice login**. The passwords are saved in the browser, which is not really safe, so never use a real password here. A real app would check passwords on a server.

---

## 5. Try it yourself

### 🙋 As a buyer

1. Click **Log in → Sign up**. Choose a **user ID** and a **password** (at least 6 letters or numbers). You can also choose a nickname, which shops see (not your real name!).
2. Go to **Tonight's food** and click **Reserve** on something.
3. Open **My impact**. You can see:
   - your **pickup code** (show it at the shop)
   - a countdown until pickup time
   - how much food you saved, in kg
   - how much CO₂ you kept out of the air
   - your **level**: 🌱 Seedling → 🌿 Sprout → 🌳 Tree → 🌲 Forest
   - how close you are to a **free meal** (every 5 items, 2ndServes gives a free meal to a family in need)
4. Changed your mind? Click **Cancel**, then **Yes, cancel**. The food goes back so someone else can save it.

### 🏪 As a shop

1. Log in as **Baker Tan** and open **My shop**.
2. Fill in the **List leftover food** form. The card next to it shows how buyers will see your food.
3. In **Our food on 2ndServes**, use **−** and **+** to change how many are left, or **Hide** / **Delete** food.
4. When a buyer comes, check their pickup code, then click **✓ Collected**.
5. The shop moves up tiers as it saves more food: 🌱 Seedling (0 kg) → 🌿 Sprout (5 kg) → 🌳 Tree (20 kg) → 🌲 Forest (50 kg). When it moves up, there's confetti! 🎉

**To join as a new shop:** Sign up, tick **"I work at a shop and have an invite code"**, and type an invite code. You can use these codes (each one works once):

- `LIMS2026`: Uncle Lim's Kitchen
- `BAMBOO26`: Golden Bamboo Dim Sum
- `SUNRISE2`: Sunrise Bakery

### 🛠️ As the 2ndServes team

Log in as **2ndServes Team** and open **Admin**. You can:

- **Add a shop**: you get a new invite code to give to the shop.
- Click **New code** if a shop needs another code.
- See all shops and all people.
- **Make buyer**: take away someone's shop role.
- **Reset the demo data**: start again from the example data (click twice).

### 👩‍🍳 Leftover Chef

If you have reserved food, Leftover Chef already picks it for you. Click **🍳 Cook up ideas!** to see recipe ideas.

---

## 6. Where is the information saved?

Everything is saved **inside the browser** on that computer. There is no database on the internet.

This means:

- ✅ It works with **no internet**, so the demo at SMU is safe even if the Wi-Fi is bad.
- ✅ There are **no secret keys** in the code, which the CodeFest rules ask for.
- ✅ It's **private**: nothing is sent anywhere.
- ⚠️ Each computer has its **own** data. Accounts made on your Mac don't appear on another computer.
- ⚠️ The login is **pretend**: the passwords are in the browser too, so it isn't really safe.

If a judge asks *"How would this work with real shops?"*, you can say:

> "For the competition, everything is saved in the browser so it works offline. For real shops, we would move the data to an online database so everyone shares it. I already have a plan for that in `notes/future-database-supabase.sql`."

And if they ask *"Is the password safe?"*:

> "No, it's a practice login for the demo. A real app would check passwords on a server and never keep them in the browser. That's also in my plan for the real database."

---

## 7. Showing it at the presentation

**The day before:**

1. Open the site on the laptop you will use.
2. Log in as **2ndServes Team** → **Admin** → **Reset the demo data** (click twice).

**A good demo (about 2 minutes):**

1. **Home page**: tell the story and show "Together so far".
2. Open **two browser tabs** side by side:
   - Tab 1: log in as **FoodHero** (`foodhero` / `hero123`)
   - Tab 2: log in as **Baker Tan** (`bakertan` / `baker123`) and open **My shop**
   - Each tab remembers its own login.
3. In tab 1, reserve croissants. 👀 **They appear in the shop tab straight away!**
4. In tab 2, click **✓ Collected**. Tab 1's **My impact** shows more food saved and more CO₂ kept out of the air.
5. Show **Leftover Chef** with the reserved food.
6. Show **For shops** (top food savers and tiers).

---

## 8. Changing things yourself

| I want to change… | Open this file |
|---|---|
| Tier names and emojis | `js/config.js` (look for ✏️ Emma) |
| How many items for a free meal, CO₂ numbers | `js/config.js` |
| Colours | `css/style.css` (at the top) |
| Words on a page | the page's `.html` file |
| Leftover Chef recipes | `js/leftover-chef.js` |
| The example shops, people and food | `js/store.js` (look for `demoData`) |

After changing example data, you won't see it until you click **Reset the demo data** on the Admin page.

## 9. Before you submit

- [ ] Read `about-ai.html` and make sure it is in **your own words**
- [ ] Keep writing your **prompt journal** (`notes/prompt-journal.md`)
- [ ] Make the ZIP: `sh scripts/make-zip.sh`, then unzip it and double-click `index.html` to check it
- [ ] Never put your real name, school or age on the site

Have fun, and save lots of food! 🥐🌏

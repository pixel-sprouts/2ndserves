# 2ndServes

CodeFest 2026 entry, AI Web Builders category.
Theme: UN Sustainable Development Goals x Generative AI (SDG 12.3: halve food waste).

**Live site:** https://2ndserves.com

## Key dates

- **29 Nov 2026**: registration closes
- **14–16 Dec 2026**: optional prep workshop
- **17 Dec 2026, 6:00pm SGT**: submission deadline
- **19 Dec 2026**: presentations at SMU

## How it works

2ndServes is a web app with three kinds of users:

| Who | How they join | What they can do |
|---|---|---|
| 🙋 **Buyer** | Signs up by themselves | Reserve food, cancel, see "My impact" (food saved, CO₂, level, free meals) |
| 🏪 **Seller** | An admin adds their shop and gives an invite code; they type it when they sign up | List food, change how many are left, hide/delete food, mark reservations as collected, see the shop's tier |
| 🛠️ **Admin** | The "2ndServes Team" demo account | Add shops, make invite codes, see everyone, take away the seller role, reset the demo |

**Tiers** grow with the kilos of food saved (not money), so small shops can reach the top too.
**CO₂** is an estimate: about 2.5 kg of CO₂ for every 1 kg of food that isn't wasted.
Change tiers and numbers in `js/config.js`.

Everything is saved **in the browser** (localStorage), so the site works offline, needs no accounts on other websites, and has no keys. Each browser has its own copy of the data. The rules for who can do what are in `js/store.js`.
Logging in uses a user ID and password, but it is a **pretend login** for the demo: passwords are scrambled before they are saved, yet everything stays in the browser, so it is not really safe. A real app would check passwords on a server. Visitors start as a **guest** and can look around; they log in to reserve or sell food.

## What's in this folder

| Path | What it is |
|---|---|
| `index.html` | Home page: the story, "Together so far" numbers, big buttons (entry page for GitHub Pages) |
| `food.html` | Tonight's food: reserve leftovers, plus everyone's impact |
| `chef.html` | Leftover Chef: recipe ideas for your food |
| `shops.html` | Shops: top food savers (tiers) and how to join |
| `login.html` | Log in / sign up (shops type their invite code here) |
| `me.html` | My impact (buyers): level, numbers, pickup codes, history |
| `shop.html` | My shop (sellers): tier, pickups, list food, our food |
| `admin.html` | Admin: add shops, invite codes, people |
| `about-ai.html` | Required: how AI is used, its limits, and ethics |
| `css/style.css` | All styling; change colours at the top |
| `js/config.js` | Settings: CO₂ numbers, tiers, food kinds |
| `js/store.js` | Saves shops, people, food and reservations in the browser, and checks who may do what |
| `js/app.js` | Shared parts: menu, food cards, tiers, numbers |
| `js/*.js` | One file per page (`food.js`, `me.js`, `shop.js`, `admin.js`, ...) |
| `js/demo.js` | **Demo play**: the button on Home plays a short tour of the key features by itself (or open `index.html?demo`). It uses fresh demo data and puts your data back at the end |
| `js/leftover-chef.js` | Saved AI recipes for Leftover Chef: checked by me, no API key |
| `notes/future-database-supabase.sql` | Not used: a plan for a real shared database later |
| `CNAME` | Tells GitHub Pages to serve the site at 2ndserves.com |
| `notes/prompt-journal.md` | Prompt journal (export to PDF to submit) |
| `scripts/make-zip.sh` | Builds the submission ZIP in `dist/` |

## Run it locally

Double-click `index.html`. That's it (no internet needed).

Or start the preview server from this folder and open http://localhost:8080:

```bash
python3 scripts/serve.py
```

## Demo accounts

Open **Log in** and type a user ID and password. The same list is on the log-in page under **"Trying the demo?"**: click one to fill in the form.

| Account | User ID | Password | Role |
|---|---|---|---|
| 2ndServes Team | `admin` | `admin123` | 🛠️ Admin |
| Baker Tan | `bakertan` | `baker123` | 🏪 Seller at Sunrise Bakery |
| FreshMart Mei | `freshmei` | `fresh123` | 🏪 Seller at FreshMart |
| FoodHero | `foodhero` | `hero123` | 🙋 Buyer |
| GreenLeaf | `greenleaf` | `leaf123` | 🙋 Buyer |
| SnackSaver | `snacksaver` | `snack123` | 🙋 Buyer |

Invite codes for new shop accounts: `LIMS2026` (Uncle Lim's Kitchen), `BAMBOO26` (Golden Bamboo Dim Sum), `SUNRISE2` (Sunrise Bakery). Each works once.

Tip for the demo: open two tabs, log in as a buyer in one and a seller in the other (each tab remembers its own login). A reservation shows up in the shop tab straight away.

To start again: log in as **2ndServes Team** → Admin → **Reset the demo data**.

## Before submitting

- [ ] No secret keys anywhere in the code
- [ ] `sh scripts/make-zip.sh` runs
- [ ] The ZIP works by double-clicking index.html: sign up, reserve, collect, tiers
- [ ] `about-ai.html` is filled in, in my own words
- [ ] Prompt journal exported to PDF
- [ ] Slides exported to PDF
- [ ] Reset the demo data on the presentation laptop the day before
- [ ] Backup video of the demo, just in case

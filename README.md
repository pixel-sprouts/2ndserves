# 2ndServes

CodeFest 2026 entry, AI Web Builders category.
Theme: UN Sustainable Development Goals x Generative AI.

**Live site:** https://2ndserves.com (also at `https://<your-username>.github.io/2ndServes/`)

## Key dates

- **29 Nov 2026**: registration closes
- **14–16 Dec 2026**: optional prep workshop
- **17 Dec 2026, 6:00pm SGT**: submission deadline
- **19 Dec 2026**: presentations at SMU

## What's in this folder

| Path | What it is |
|---|---|
| `index.html` | Home page: the story + 3 big buttons (entry page for GitHub Pages and the ZIP) |
| `food.html` | Tonight's food: reserve leftovers, plus Your impact |
| `chef.html` | Leftover Chef: recipe ideas for your food |
| `shops.html` | For shops: form to list leftover food |
| `about-ai.html` | Required: how AI is used, its limits, and ethics |
| `css/style.css` | All styling; change colours at the top |
| `js/main.js` | Menu, the "Try it" feature, saving to localStorage |
| `js/food-data.js` | Tonight's food (pretend shops), plus impact settings |
| `js/leftover-chef.js` | Saved AI recipes for Leftover Chef: checked by me, works offline, no API key |
| `CNAME` | Tells GitHub Pages to serve the site at 2ndserves.com |
| `notes/prompt-journal.md` | Prompt journal (export to PDF to submit) |
| `scripts/make-zip.sh` | Builds the submission ZIP in `dist/` |

## Run it locally

Start the preview server from this folder:

```bash
python3 scripts/serve.py
```

Then open http://localhost:8080. Refresh after each change. The server tells the browser not to keep old copies, so you always see your latest files.

You can also just double-click `index.html`.

## Put it on GitHub Pages

1. Create a GitHub account if you don't have one, then create a **public** repository named `2ndServes`.
2. Push this folder:
   ```bash
   git remote add origin https://github.com/<your-username>/2ndServes.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, then `main` and `/ (root)`, and click Save.
4. After a minute the site is live at `https://<your-username>.github.io/2ndServes/`.

## Connect 2ndserves.com (Cloudflare)

1. In Cloudflare, open **2ndserves.com → DNS → Records** and add:

   | Type | Name | Content | Proxy |
   |---|---|---|---|
   | A | `@` | `185.199.108.153` | DNS only (grey cloud) |
   | A | `@` | `185.199.109.153` | DNS only |
   | A | `@` | `185.199.110.153` | DNS only |
   | A | `@` | `185.199.111.153` | DNS only |
   | CNAME | `www` | `<your-username>.github.io` | DNS only |

2. On GitHub, go to **Settings → Pages → Custom domain**, enter `2ndserves.com`, and save. Once the certificate is ready, tick **Enforce HTTPS**. This can take up to an hour.
3. Optional but recommended: verify the domain under your GitHub account's **Settings → Pages → Verified domains**, so nobody else can claim it.

Keep the records on **DNS only** (grey cloud), at least until GitHub has issued the HTTPS certificate.

**Submit the `github.io` link** in the CodeFest form, since that is what they ask for. It will redirect to 2ndserves.com.

## Before submitting

- [ ] No API keys anywhere in the code
- [ ] `sh scripts/make-zip.sh` runs, and the unzipped site works offline from `index.html`
- [ ] `about-ai.html` is filled in, in my own words
- [ ] Prompt journal exported to PDF
- [ ] Slides exported to PDF
- [ ] Screen recording of the demo saved as a backup

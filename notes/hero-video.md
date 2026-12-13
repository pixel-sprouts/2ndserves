# Hero video for the home page 🎬

A short video can play behind the big title on the home page.
**A parent makes it with Gemini** (Gemini's video maker is only for adults), and **Emma decides what it shows**.

The website is ready: once the file is added, it plays by itself. Until then, the floating food shows as now.

---

## 1. Emma: plan the video

Before the parent opens Gemini, Emma writes down:

- What should happen in the video? (For example: the poster's smiling fruit, a shop, a phone, a happy family.)
- Which colours? (The poster uses cream, pink, orange and green.)
- How should it feel? (Calm? Fun? Hopeful?)

Then turn it into a prompt. Here is a starting idea based on the poster. **Change it so it's yours!**

> A cheerful, cute cartoon animation in a hand-drawn sticker style, on a soft cream background. Smiling fruits and vegetables with little faces (an orange, a banana, a strawberry, a carrot, an avocado) float gently and bounce. A small bakery shop's light switches on, a croissant and a loaf of bread hop out of the shop and into a paper bag held by a happy smiling person, and a green Earth with leaves smiles in the corner. Colours: cream, coral pink, warm orange and fresh green. Slow, calm, smooth movement. Wide landscape shot. No text, no words, no letters, no logos.

Why "no text"? AI videos often write words with spelling mistakes, and the title is already on the page.

## 2. Parent: make it in Gemini

1. Open Gemini on your own account and choose **video**.
2. Paste Emma's prompt. Make 2–3 versions if you can.
3. Emma chooses the best one, and says what to change (that's a great prompt-journal entry!).
4. Download the video (MP4).

Check before using it:

- [ ] No words or letters with mistakes, no brand logos, no real people's faces
- [ ] Nothing scary or strange (AI sometimes makes extra fingers or melting food)
- [ ] Still fine if it loops (the end jumps back to the start)

## 3. Put it on the website

The video should be **landscape**, about **8 seconds**, and **under 5 MB** (so the page loads fast and the ZIP stays small). Sound is not needed: the video always plays muted.

1. Make a folder called `media` next to `index.html`, and put the video in it as `media/hero.mp4`.
2. Open `js/config.js` and change:
   ```js
   const HERO_VIDEO = "";
   ```
   to:
   ```js
   const HERO_VIDEO = "media/hero.mp4";
   ```
3. Open `index.html` and check: the video plays behind the title, the words are easy to read, and the **⏸ Pause** button works.

If the file is too big, ask Claude to make it smaller.

## 4. Say how AI made it (important for the judges)

**In `about-ai.html`**, add a tool under "AI tools I used":

```html
<div class="tool">
  <p class="tool-name">🎬 Gemini <span class="muted">(by Google)</span>: for the home page video</p>
  <p>I planned the video and wrote the prompt. Gemini's video maker is only for adults, so my parent made it on their account. I chose the version we used.</p>
</div>
```

**In `notes/prompt-journal.md`**, add an entry:

- **Tool:** Gemini (video), made by a parent on their account because of the age limit
- **What I wanted:** …
- **Prompt I used:** …
- **What the AI gave me:** …
- **What I kept / changed / rejected, and why:** …
- **What I learned:** …

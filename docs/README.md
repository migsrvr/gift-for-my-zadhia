# Love letter website

A private website for her: a question, the story of the two of you, four envelopes with letters, a surprise last note, and a photobooth.

## Continue in opencode

1. Open a terminal in this folder (`NewYearGift`) and start `opencode`. It reads `AGENTS.md` by itself, which holds the rules for this project.
2. Write your information in `DETAILS.md`. This is the only file you need to fill in. You never need to write JSON or code.
3. Optional: when you have photos of your meets, put them in `website/public/photos`. Until then, the meet pages show a keepsake lily postcard with the place written on it.
4. Send opencode this message:

> Read AGENTS.md and README.md. Then use only @DETAILS.md to replace all the placeholders in website/letters.js. Copy my words exactly and don't make anything up. When you're done, check the site and list what is still blank.

You can fill in `DETAILS.md` a little at a time and send the same message again.

opencode sends what it reads to the AI provider you choose, and that includes your letters. Pick one you trust with them.

## See the site

The site is built with Vite and React. That needs Node.js, installed once. In this folder:

```powershell
cd website
npm install
npm run dev
```

Then open the address it prints, usually http://localhost:5173. Leave it running while you work; edits to `letters.js`, `photos` or the code show up when you refresh.

To check the finished site and make the folder you would publish:

```powershell
npm run build
npm run preview
```

`npm run build` writes the whole site to `website/dist`. `npm run preview` serves that built copy at http://localhost:4173 so you can test it. Run `npm run build` again after any change to `letters.js` or the photos.

The site remembers what has been read on each device. To start fresh, open the browser console (F12) on the page, run `localStorage.removeItem('read')`, then refresh.

## What she sees

1. **Start:** "Are u happy with me?" The No button slides away. Yes continues.
2. **Our story so far:** the story pages, tapped through (arrow keys and space work too). It plays the first time. Reaching the last page is what unlocks the envelopes. If she leaves before the last page, nothing unlocks yet, and the next Yes takes her back to the story. The two meet pages are keepsake postcards (paper, then soft pink) with a blooming lily, a small stamp and the place in script. A real photo added later fills the same card.
3. **Choose an envelope:** the letters are stacked: Why I love you, What drew me to you, How you make me feel, The parts you're shy about, with one full tall envelope on top and the rest tucked below so every title shows. Only the top envelope opens; tapping a waiting one just wiggles it. When she finishes a letter and comes back, that envelope closes, slips its letter in, gets its seal back, and butterflies carry it up and away, then the next envelope slides up. A letter counts as read at its end: Why and Shy after scrolling to the bottom (or pressing Done), Drew after the last card is flipped, Feel after the last line. Once the last note is read too, the full stack of five envelopes comes back and every one can be tapped to read again. Here she can also "Watch our story again", and "Read the last note again" once she has seen it.
4. **There's one more:** after all four letters are read, butterflies bring a fresh, larger last envelope in, it lands, and the "There's one more" scene opens by itself so she can tap the flower. Backing out before opening it leaves the last envelope waiting in the stack. The note types itself out; its sign-off and buttons appear when it finishes. It counts as read as its envelope opens, and from then on it stays available from the envelopes page (after it is read, returning from it carries its envelope away and the photobooth button and links rise in).
5. **Photobooth:** opens from the envelopes page (and from the last note) only after the story, all four letters and the last note are read. Five frames, six filters, retakes (a whole strip or one photo at a time), stickers, and saving the strip. The screens move like keepsake paper: the chosen frame grows out of the button, looks and frames swap with a tilt and soft glare, the countdown pops with a ring, the sticker strip prints down, the finished strip carries over from the sticker screen and lands with a swing and a light sweep while butterflies and petals celebrate, and butterflies and petals drift softly behind the frame, sticker and save screens. The camera-off screen has the bunny hop in. All of it rests when reduced motion is on.

All of this is remembered in the browser with the `read` key, so a refresh does not lock anything again.

## Files

| File | What it does |
|---|---|
| `DETAILS.md` | Your information. The only source for the personal words |
| `AGENTS.md` | Rules for opencode, and where each answer goes |
| `website/letters.js` | The words the site shows, filled in from `DETAILS.md`. The only content file to edit |
| `website/index.html` | Page shell: title and favicon |
| `website/src/main.jsx` | Starts the app and loads the bundled fonts |
| `website/src/App.jsx` | Which screen is showing, the gating rules, close button and back button |
| `website/src/screens/Start.jsx` | Start screen with Yes and No |
| `website/src/screens/Story.jsx` | "Our story so far" |
| `website/src/screens/EnvelopeList.jsx` | The stacked envelopes page |
| `website/src/lib/stack.js` | Envelope closing, butterflies carrying letters away and bringing the last envelope in |
| `website/src/screens/Letters.jsx` | Why I love you, What drew me to you, How you make me feel, The parts you're shy about, and the last note |
| `website/src/screens/Booth.jsx` | The photobooth screens and camera |
| `website/src/lib/boothMotion.js` | Photobooth paper and butterfly motion (screens, hands-offs, ambient butterflies and petals) |
| `website/src/booth/engine.js` | Photobooth drawing, frames, filters, capture and strip |
| `website/src/lib/` | Shared motion, lily bloom, envelope opening, card flip growth and dates |
| `website/src/components/` | Reusable pieces: lily, envelope parts and the React Bits effects (SplitText, BlurText, CountUp, SpotlightCard, StarBorder, ClickSpark, GradientText, TextType) |
| `website/src/styles/style.css` | Colors, sizes and layout. The main colors are at the top |
| `website/src/styles/index.css` | Tailwind entry and small additions to the original styles |
| `website/public/booth-art.js` | The photobooth pictures, stored as text so saving works. Don't edit by hand |
| `website/public/assets` | Lily, envelope and bunny pictures |
| `website/public/assets/env` | Envelope paper, linings, wax seals, bows, lace, butterfly, flower and stamp |
| `website/public/photos` | Optional photos for the two meet pages. Leave empty to keep the keepsake lily cards |
| `website/dist` | The built site made by `npm run build`. This is the folder to publish |
| `lily-assets`, `love-letter-*` | Original lily photos and old designs. The site doesn't use them |

Inside the site, files in `website/public` are used as `assets/...`, `photos/...` and `booth-art.js`, the same as before.

The [Figma file](https://www.figma.com/design/5CWIr225qr1b76ccuJ5Phh) is the original design. The website is newer: it has the story, square photobooth photos and the new frame layout.

## Good to know

- Her photobooth pictures are never uploaded. Everything stays in her browser on her device.
- The fonts are bundled with the site (Quintessential for titles and buttons, Lora for reading, Quicksand for small labels), so the lettering works offline and no font request goes to Google. Face tracking loads MediaPipe Face Landmarker from the internet and falls back to the lighter BlazeFace detector if that model cannot load; without either, the filters still draw with the face in the middle. The filters share one soft finish (light skin softening and glow, gentle color grading, vignette and grain, no blush and no face reshaping), and gentle expression reactions rest when reduced motion is on.
- On a phone, the camera only works when the site is online with `https`.
- Her photo is inside `website/public/booth-art.js` as the sample in the frames, and the letters are inside `website/letters.js` and the built `website/dist`. Keep all of them private. Publish only `website/dist`, never `DETAILS.md`, `docs` or the rest of the source folder.

## Still to do

- [ ] Fill in `DETAILS.md` and replace the placeholders
- [ ] Test the camera with a real person
- [ ] Run `npm run build` and put the `website/dist` folder online with https and a real password
- [ ] Test everything on a real phone, including Safari if she uses an iPhone
- [ ] Optional: add a song

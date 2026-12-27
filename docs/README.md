# Love letter website

A private website for her: a question, the story of the two of you, four envelopes with letters, a surprise last note, and a photobooth.

## Continue in opencode

1. Open a terminal in this folder (`NewYearGift`) and start `opencode`. It reads `AGENTS.md` by itself, which holds the rules for this project.
2. Write your information in `DETAILS.md`. This is the only file you need to fill in. You never need to write JSON or code.
3. Put any photos of your meets in `website/photos`.
4. Send opencode this message:

> Read AGENTS.md and README.md. Then use only @DETAILS.md to replace all the placeholders in website/letters.js. Copy my words exactly and don't make anything up. When you're done, check the site and list what is still blank.

You can fill in `DETAILS.md` a little at a time and send the same message again.

opencode sends what it reads to the AI provider you choose, and that includes your letters. Pick one you trust with them.

## See the site

Open `website/index.html` in your browser. Or run this in this folder, then go to http://localhost:8123

```powershell
python -m http.server 8123 --bind 127.0.0.1 --directory website
```

Refresh the page after every change.

The site remembers what has been read on each device. To start fresh, open the browser console (F12) on the page, run `localStorage.removeItem('read')`, then refresh.

## What she sees

1. **Start:** "Are u happy with me?" The No button slides away. Yes continues.
2. **Our story so far:** 10 pages she taps through. It plays the first time, and she can watch it again from the envelopes page.
3. **Choose an envelope:** the four letters.
4. **There's one more:** a surprise note that appears after all four letters are read.
5. **Photobooth:** five frames, six filters, retakes, stickers, and saving the strip.

## Files

| File | What it does |
|---|---|
| `DETAILS.md` | Your information. The only source for the personal words |
| `AGENTS.md` | Rules for opencode, and where each answer goes |
| `website/letters.js` | The words the site shows, filled in from `DETAILS.md` |
| `website/index.html` | All the screens and the fixed button text |
| `website/style.css` | Colors, sizes and layout. The main colors are at the top |
| `website/app.js` | Start, envelopes, letters, last note and the shared motion |
| `website/story.js` | "Our story so far" |
| `website/booth.js` | The photobooth |
| `website/booth-art.js` | The photobooth pictures, stored as text so saving works. Don't edit by hand |
| `website/assets` | Lily, envelope and bunny pictures |
| `website/photos` | Your photos for the two meet pages |
| `lily-assets`, `love-letter-*` | Original lily photos and old designs. The site doesn't use them |

There is nothing to install or build. The scripts load in this order: `letters.js`, `app.js`, `booth.js`, `story.js`.

The [Figma file](https://www.figma.com/design/5CWIr225qr1b76ccuJ5Phh) is the original design. The website is newer: it has the story, square photobooth photos and the new frame layout.

## Good to know

- Her photobooth pictures are never uploaded.
- The lettering and the face tracking load from the internet. Without face tracking, the lily crown and bunny ears stay in the middle.
- On a phone, the camera only works when the site is online with `https`.
- Her photo is inside `booth-art.js` as the sample in the frames, so keep the site private.

## Still to do

- [ ] Fill in `DETAILS.md` and replace the placeholders
- [ ] Test the camera with a real person
- [ ] Put the `website` folder online with https and a real password
- [ ] Test everything on a real phone, including Safari if she uses an iPhone
- [ ] Optional: add a song

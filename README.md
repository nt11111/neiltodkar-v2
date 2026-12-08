# neiltodkar.com, version 2

The next version of Neil Todkar's portfolio homepage. A near-black page with silver text and a red accent, taken from the colors of the current neiltodkar.com, and built around scrolling. It is plain HTML, CSS and JavaScript, so there's no build step, no framework and nothing to compile. Any static host can serve it, GitHub Pages included.

The current neiltodkar.com stays live and untouched until this version is approved to replace it.

## What's on the page

| Section | What it does |
| --- | --- |
| Intro | A dark panel counts to 100, then wipes upward. It plays once per browser session. |
| Header | A row of framed cells: logo, a small console, the menu, LinkedIn and GitHub icons, a color switch, a status line and the portrait. |
| Hero | A framed field of thin silver lines that fold slowly and push away from the cursor. Below it, "Creative Developer" fills the width between two separator strips of flickering binary bars and hatching. Letters widen on hover. |
| About | One narrow column standing inside a grid room. The walls are drawn on a canvas and flow toward you as you scroll. The opening paragraphs light up word by word, then come the current roles, the awards grid and the client list. |
| Awards | A hatched grid of tiles. The big tiles carry one huge word with small counters, the others a single line. They wipe in when the grid arrives and fill black on hover. |
| Work | A dark grid wall with a pill-shaped door that reads WORK. Scrolling pushes you through the door: the wall scales away and opens onto a black stage where rows of dim red W, O, R and K turn on a drum. The 10 projects sweep across on a curved track, right to left, each as a dark gray panel with its logo (where there is one), name and a one-line summary. At the end the door closes again behind you. |
| Statement | "Shipping real things between classes" stacked in growing sizes, standing up from a floor grid as rays turn behind it. |
| Contact | A grid that bulges like a lens around a round red button. Hovering or focusing it grows a red disc where "Say" and "Hello" swap in sliced letters. Email, LinkedIn, GitHub and the arXiv paper sit below as buttons with icons. |

There is also a color switch in the header that switches to a light palette (off-white page, black text, a deeper red) and is remembered between visits. The work stage stays dark in both.

## Run it locally

You need Python 3 (already on macOS) and, for tests, Node 18 or newer.

```bash
npm start
```

Then open http://localhost:8766. `npm start` runs `python3 -m http.server 8766` from this folder. Any static server works.

Opening `index.html` straight from Finder also works, but some browsers block parts of it over `file://`, so the local server is the better check.

## Test

```bash
npm install
```

```bash
npx playwright install chromium
```

```bash
npm test
```

If Google Chrome is installed you can skip the browser download and run against it:

```bash
PW_CHANNEL=chrome npm test
```

The suite (`tests/site.spec.js`) runs every check at desktop size (1440x900) and on a Pixel 7 profile. It starts its own server on port 8766, or reuses one that's already running. It covers:

- the page loads with the right title and no script errors
- sections appear in order (about, work, contact), with awards inside about
- no horizontal overflow at 1440, 768 and 375 px, after scrolling the whole page
- the hero title fits the viewport and spans most of it
- header links bring their sections into view
- 10 work cards, with the 5 public links pointing at https URLs
- eight award tiles, revealed when the grid scrolls in
- on desktop the wall starts closed, opens once you scroll in and cards come on stage; on mobile the work is a static grid
- reduced motion turns off the intro, the door scene and the word-by-word dimming
- a missing logo becomes a labeled placeholder
- the page still works with smooth scrolling blocked
- the color switch flips the palette and survives a reload
- every text element meets 4.5:1 contrast in both palettes
- the skip link is the first tab stop and moves focus into the page (desktop)
- contact links are real mailto/https links

## Build and deploy

There is no build. To deploy, push the folder as it is.

The preview lives at https://nt11111.github.io/neiltodkar-v2/ (repository `nt11111/neiltodkar-v2`, Pages on the `main` branch, no custom domain). Pushing to `main` updates it.

When v2 is approved, the switch is to move the `neiltodkar.com` custom domain from the old repository's Pages settings to this one.

`node_modules/`, `test-results/` and `playwright-report/` are git-ignored and never need to be deployed. After changing `styles.css` or `main.js`, bump the `?v=` number on both links in `index.html` so browsers fetch the new files.

## Files

```
index.html          markup and all copy
styles.css          every style, including the responsive and reduced-motion rules
main.js             all behavior (one IIFE, no modules, one animation loop)
vendor/lenis.min.js smooth scrolling, copied from node_modules
media/              images
tests/site.spec.js  Playwright tests
playwright.config.js
```

## Dependencies

The page loads one library, vendored into `vendor/` so it has no runtime CDN dependency for scripts:

| Library | Used for |
| --- | --- |
| Lenis | smooth scrolling |

Every scroll effect reads the real scroll position inside a single `requestAnimationFrame` loop in `main.js`. If Lenis fails to load, the page scrolls natively and every effect still runs.

To update Lenis, change its version in `package.json`, then run:

```bash
npm install && npm run vendor
```

The only other dev dependency is `@playwright/test`, which is for tests.

## Assets

All images are Neil's own. The work cards use logos rather than screenshots. To replace a logo, keep the file name and drop a new one into `media/logos/`.

| File | Where it appears |
| --- | --- |
| `media/memoji.webp` | Header portrait and the sticker over the statement (1091x1364) |
| `media/favicon.png` | Browser tab icon |
| `media/logos/ark.svg` | ARK card, from the ARK brand folder |
| `media/logos/flowstate.svg` | FlowState card, the app icon |
| `media/logos/sat-trainer.svg` | SAT Trainer card, the app's favicon |
| `media/logos/notch-prompter.png` | Notch Prompter card, converted from the app's `AppIcon.icns` |
| `media/logos/arxiv.svg` | Transparency Trap card, the official arXiv logo from arxiv.org |
| `media/logos/deca.svg` | AVHS DECA card, the official DECA logo from deca.org |
| `media/logos/nexla.svg` | Nexla card, the official logo from nexla.com |
| `media/logos/fluidcloud.png` | FluidCloud card, the official logo from fluidcloud.com |

Stealth and Ocean Day Spa are set as wordmarks for now. To give one a logo, add the file to `media/logos/` and copy the `<span class="card__logo">` line from the ARK card in `index.html`. Add `card__logo--tile` when the logo needs a light badge behind it, and `card__logo--wide` for a wordmark-shaped logo.

The screenshots in `media/work/` are no longer used on the page and are kept only as source material.

The LinkedIn, GitHub, mail and paper icons are from [Lucide](https://lucide.dev) (ISC license), inlined as an SVG sprite at the top of `index.html`.

If an image fails to load, `main.js` replaces it with a hatched box that names what is missing, so a bad path is easy to spot and never leaves a broken-image icon.

## Fonts

Loaded from Google Fonts:

- **Archivo** (variable, width 62 to 125) for the display type. The condensed width is the default, and hover effects widen it.
- **Newsreader** at medium weights for body text.
- **Geist Mono** for labels and small counters.

The reference design uses commercial faces (Bigger Display, Editorial New, Fraktion Mono). These are free stand-ins chosen to keep the same contrast between tall condensed headings, a thin serif and a mono.

## Accessibility and fallbacks

- A skip link is the first tab stop, and focus rings are visible in both palettes.
- Split letters keep the real word as an `aria-label`. The canvases, the drum letters and the decorative stickers are hidden from screen readers.
- Tabbing to a project card scrolls the work stage so that card sits in the middle.
- With `prefers-reduced-motion`, the page skips the intro and smooth scrolling, stops the line field, and lays the work out as a plain grid.
- Below 760px the room is hidden and the work section becomes a static grid.
- The palette matches the current neiltodkar.com: page `#0c0c0c`, text `#d7e2ea` (14.9:1), secondary text `#9a9aa3` (7:1) and red `#ff3b3b` for accents, with dark text on red buttons (5.5:1). Red is kept for small accents and big headings, never for body copy. The light palette swaps in `#f4f4f5`, `#0c0c0c` and a deeper red `#d61f2b`. A test checks every text element on the page against WCAG AA (4.5:1) in both palettes.
- Readability comes mostly from the type: body copy is 24 to 32px at a medium weight (450), and the smallest labels are 11 to 12px at weight 500 or bold.
- Words in the opening paragraphs that haven't lit up yet sit at 42% opacity and reach full contrast as they scroll into view. With reduced motion they are always at full contrast.

## Credits and differences from the reference

The layout and motion are modeled on [wodniack.dev](https://wodniack.dev/) by Antoine Wodniack, as the brief asked: the framed header and line-field hero, the binary separators, the column in a grid room, the hatched awards grid, the pill door into the black work stage with letters on a drum, the stacked statement and the lens-grid contact button. The code was written from scratch for this site. All text, awards, project names and images are Neil's. None of the reference site's own content, copy or imagery is reused.

What is not replicated, and why:

- **Content.** Wodniack's text, awards, client list and project images belong to that portfolio, so they are replaced with Neil's.
- **WebGL.** The reference draws parts of the hero and work scene with WebGL. This version uses 2D canvases and CSS 3D transforms, which keeps the page light and works everywhere, at the cost of some texture.
- **Typefaces.** The reference's fonts are paid. Archivo, Newsreader and Geist Mono stand in for them.
- **Framework.** The reference is built with Astro. This site needs no framework, so it stays as static files.
- **Custom scrollbar.** The reference hides the native scrollbar and draws its own. This site keeps the native one (tinted where the browser allows) for accessibility.

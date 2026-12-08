# neiltodkar.com, version 2

The next version of Neil Todkar's portfolio homepage: dark, type-first, built around scroll. It is plain HTML, CSS and JavaScript, so there's no build step, no framework and nothing to compile. Any static host can serve it, GitHub Pages included.

The current neiltodkar.com stays live and untouched until this version is approved to replace it.

## What's on the page

| Section | What it does |
| --- | --- |
| Intro | A red panel counts to 100, then wipes away. It plays once per browser session. |
| Hero | A framed poster: a field of wavy lines that bend away from the cursor (and turn red near it), two ticker strips, and "Creative Developer" sized to fill the width. Letters widen on hover. The words drift apart as you scroll away. |
| About | A narrow column between two perspective "tunnel" walls that slide as you scroll. The opening statement lights up word by word. |
| Awards | A bordered tile grid. Tiles wipe in, and each fills red on hover. |
| Clients | One marquee that drifts on its own, speeds up with scroll velocity and flips direction when you scroll back up. |
| Work: portal | A red wall with a black arch reading WORK. The section pins and the arch grows until it fills the screen. |
| Work: scene | A pinned scene of giant W/O/R/K columns moving at different speeds while six project screenshots rise through at different depths. |
| Work: index | All 13 projects. On desktop, hovering a row shows its screenshot next to the cursor and widens the title. |
| Contact | "Say hello" in red, with outlined copies that start stacked above each letter and collapse into it as the section arrives. |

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
- sections appear in order (about, awards, work, contact)
- no horizontal overflow at 1440, 768 and 375 px, after scrolling the whole page
- the hero title fits the viewport and spans most of it
- nav links bring their sections into view
- 13 work rows, with the 5 public links pointing at https URLs
- eight award tiles, revealed when the grid scrolls in
- the hover preview shows the right image and hides when the cursor leaves (desktop)
- desktop pins the work scene, and mobile shows a static grid instead
- reduced motion turns off the intro, the pins and the word-by-word dimming
- a missing image becomes a labeled placeholder
- the page still works with the animation libraries blocked
- the skip link is the first tab stop and moves focus into the page (desktop)
- contact links are real mailto/https links

## Build and deploy

There is no build. To deploy, push the folder as it is.

To get a preview link on GitHub Pages without touching the live site:

1. Create a new repository (for example `neiltodkar-v2`) and push this folder to it.
2. In the repository's Settings, open Pages, set the source to the `main` branch and the `/` folder, and save.
3. The preview appears at `https://<username>.github.io/neiltodkar-v2/`. Leave the custom domain field empty so neiltodkar.com keeps pointing at the current site.

When v2 is approved, the switch is to move the `neiltodkar.com` custom domain from the old repository's Pages settings to this one.

`node_modules/`, `test-results/` and `playwright-report/` are git-ignored and never need to be deployed.

## Files

```
index.html          markup and all copy
styles.css          every style, including the responsive and reduced-motion rules
main.js             all behavior (one IIFE, no modules)
vendor/             GSAP, ScrollTrigger and Lenis, copied from node_modules
media/              images
tests/site.spec.js  Playwright tests
playwright.config.js
```

## Dependencies

The page loads three libraries, all vendored into `vendor/` so the site has no runtime CDN dependency for scripts:

| Library | Used for |
| --- | --- |
| GSAP 3 | timelines for the pinned portal and work scene, and the scrubbed hero, tunnel and contact effects |
| ScrollTrigger (GSAP plugin) | pinning sections and tying animation progress to scroll position |
| Lenis | smooth scrolling, plus the scroll velocity that drives the marquee |

To update them, change the versions in `package.json`, then run:

```bash
npm install && npm run vendor
```

The only other dev dependency is `@playwright/test`, which is for tests.

## Assets

All images are Neil's own screenshots, renders and portrait. To replace one, keep the file name and drop a new image into the same folder. Screenshots are cropped to 1120x720 (14:9) WebP, and the page crops anything else to that shape.

| File | Where it appears |
| --- | --- |
| `media/memoji.webp` | About portrait (1091x1364) |
| `media/favicon.png` | Browser tab icon |
| `media/work/ark-home.webp` | Work scene card 01 |
| `media/work/cad-model-tower.webp` | Work scene card 02 |
| `media/work/flowstate-bill.webp` | Work scene card 03 |
| `media/work/arxiv.webp` | Work scene card 04, index row 04 preview |
| `media/work/deca-home.webp` | Work scene card 05, index row 05 preview |
| `media/work/sat-test.webp` | Work scene card 06 |
| `media/work/ark-courses.webp` | Index row 01 preview |
| `media/work/cad-overlay-farmhouse.webp` | Index row 02 preview |
| `media/work/flowstate-leak.webp` | Index row 03 preview |
| `media/work/sat-home.webp` | Index row 06 preview |
| `media/work/nexla.webp` | Index row 08 preview |
| `media/work/kai.webp` | Index row 09 preview |
| `media/work/oakberry.webp` | Index row 10 preview |
| `media/work/oceanday.webp` | Index row 11 preview |

Index rows 07 (FluidCloud), 12 (Notch Prompter) and 13 (AP Lang Vocab Trainer) have no screenshot yet. Add a `data-img="media/work/<file>.webp"` attribute to the row in `index.html` to give one a preview.

These files are in `media/work/` but not used yet, kept as alternates: `ark-lesson`, `ark-parents`, `cad-model`, `cad-model-adu`, `cad-overlay-tower`, `deca-about`, `deca-faq`, `flowstate-fixed`, `flowstate-setup`, `sat-build`, `sat-progress`.

If an image fails to load, `main.js` replaces it with a hatched box that names what is missing, so a bad path is easy to spot and never leaves a broken-image icon.

## Fonts

Loaded from Google Fonts:

- **Archivo** (variable, width 62 to 125) for the display type. The condensed width is the default, and hover effects widen it.
- **EB Garamond** for body text.
- **Geist Mono** for small labels and numbers.

The reference design uses commercial faces (Editorial New, Fraktion Mono). These are free stand-ins chosen to keep the same contrast between tall condensed headings and a fine serif body.

## Accessibility and fallbacks

- A skip link is the first tab stop. Every link has a visible red focus ring.
- Split letters keep the real word as an `aria-label`, and decorative copies (the echo letters, the WORK columns, the hatched tiles) are hidden from screen readers.
- With `prefers-reduced-motion`, the page skips the intro, smooth scrolling, pins and scrubbed effects, and lays the work cards out as a plain grid.
- Below 700px the work scene becomes a static grid, the tunnel is hidden and the hover preview is off. On touch screens the project descriptions are always shown.
- If GSAP or Lenis fails to load, the page falls back to the same static layout and a CSS-only marquee. If the canvas isn't available, the hero frame simply stays dark.
- Text colors were checked against the background: body copy sits at 7.6:1, and the dimmer gray is only used for labels and large text.

## Credits and differences from the reference

The interaction design is modeled on [wodniack.dev](https://wodniack.dev/) by Antoine Wodniack, as the brief asked: the framed poster hero with a line field, the perspective tunnel, the tile grid, the arch portal, the pinned letter scene and the echoed sign-off. The code was written from scratch for this site. All text, awards, project names and images are Neil's. None of the reference site's own content, copy or imagery is reused.

What is not replicated, and why:

- **Content.** Wodniack's text, awards, client list and project images belong to that portfolio, so they are replaced with Neil's.
- **The "My way" section and photo archive.** That section is a personal photo story. Neil has no equivalent material yet, so it was left out rather than filled with stock images.
- **WebGL.** The reference draws its hero and work scene with WebGL. This version uses a 2D canvas and CSS 3D transforms, which keeps the page light and works everywhere, at the cost of some depth and texture in the work scene.
- **Typefaces.** Editorial New and Fraktion Mono are paid fonts. Archivo, EB Garamond and Geist Mono stand in for them.
- **Framework.** The reference is built with Astro. This site needs no framework, so it stays as static files.
- **Custom scrollbar.** The reference hides the native scrollbar and draws its own. This site keeps the native scrollbar (tinted red where the browser allows) for accessibility.

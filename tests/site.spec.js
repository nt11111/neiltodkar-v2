// @ts-check
const { test, expect } = require('@playwright/test');

// Skip the intro wipe: the page reads this flag before first paint.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('nt-intro-seen', '1'));
});

const isDesktop = (testInfo) => testInfo.project.name === 'desktop';

async function load(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.classList.contains('is-ready'));
  return errors;
}

test('loads with the right title and no script errors', async ({ page }) => {
  const errors = await load(page);
  await expect(page).toHaveTitle('Neil Todkar, Creative Developer');
  await expect(page.locator('h1.hero__title')).toBeVisible();
  // Fonts come from Google; ignore network noise if offline, but never script errors.
  expect(errors.filter((e) => !/fonts\.g/.test(e))).toEqual([]);
});

test('sections appear in order', async ({ page }) => {
  await load(page);
  const ids = await page.$$eval('main > section[id]', (els) => els.map((e) => e.id));
  expect(ids).toEqual(['about', 'awards', 'work', 'contact']);
});

for (const width of [1440, 768, 375]) {
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await load(page);
    // Scroll through the whole page so every scroll-driven transform has run once.
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 700) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
    }
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw);
  });
}

test('hero title fits inside the viewport', async ({ page }) => {
  await load(page);
  const box = await page.locator('.hero__title').boundingBox();
  const words = await page.locator('.hero__title .word').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
  const vw = page.viewportSize().width;
  expect(box).not.toBeNull();
  for (const right of words) expect(right).toBeLessThanOrEqual(vw);
  // It should also be big: the title is the poster and spans most of the width.
  const first = await page.locator('.hero__title .word').first().boundingBox();
  const last = await page.locator('.hero__title .word').last().boundingBox();
  const span = Math.max(first.x + first.width, last.x + last.width) - Math.min(first.x, last.x);
  expect(span).toBeGreaterThan(vw * 0.75);
});

test('nav links jump to their sections', async ({ page }) => {
  await load(page);
  for (const id of ['awards', 'work', 'about']) {
    await page.locator(`.nav__links a[href="#${id}"]`).click();
    await expect.poll(async () => page.evaluate((s) => {
      const r = document.getElementById(s).getBoundingClientRect();
      return r.top < innerHeight * 0.5 && r.bottom > 0;
    }, id), { timeout: 5000 }).toBe(true);
  }
});

test('work index lists 13 projects with working link targets', async ({ page }) => {
  await load(page);
  const rows = page.locator('.work__list > .row');
  await expect(rows).toHaveCount(13);
  const hrefs = await page.locator('.work__list > .row > a').evaluateAll((els) => els.map((a) => a.getAttribute('href')));
  // Only projects with a public URL are links; the rest are plain rows.
  expect(hrefs.length).toBe(5);
  for (const h of hrefs) expect(h).toMatch(/^https:\/\//);
});

test('awards show eight tiles plus filler', async ({ page }) => {
  await load(page);
  await expect(page.locator('.tiles > .tile:not(.tile--hatch)')).toHaveCount(8);
  await page.locator('.tiles').scrollIntoViewIfNeeded();
  await expect(page.locator('.tile').first()).toHaveClass(/\bin\b/);
});

test('hovering a project row shows its preview image', async ({ page }, testInfo) => {
  test.skip(!isDesktop(testInfo), 'hover preview is desktop only');
  await load(page);
  const row = page.locator('.work__list > .row').nth(2);
  await row.scrollIntoViewIfNeeded();
  await row.hover();
  await expect(page.locator('.peek')).toHaveClass(/\bon\b/);
  const src = await page.locator('.peek img').getAttribute('src');
  expect(src).toBe(await row.getAttribute('data-img'));
  await page.mouse.move(5, 5);
  await expect(page.locator('.peek')).not.toHaveClass(/\bon\b/);
});

test('desktop pins the work scene; mobile shows a static grid', async ({ page }, testInfo) => {
  await load(page);
  const cls = await page.evaluate(() => document.documentElement.className);
  if (isDesktop(testInfo)) {
    expect(cls).not.toMatch(/static-work/);
    await expect(page.locator('.pin-spacer')).toHaveCount(2);
  } else {
    expect(cls).toMatch(/static-work/);
    await expect(page.locator('.card').first()).toBeVisible();
  }
});

test('reduced motion: everything is visible without scrolling effects', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.classList.contains('is-ready'));
  const cls = await page.evaluate(() => document.documentElement.className);
  expect(cls).toMatch(/no-motion/);
  expect(cls).toMatch(/static-work/);
  await expect(page.locator('.intro')).toHaveCount(0);
  const opacity = await page.locator('.about__statement .w').first().evaluate((e) => getComputedStyle(e).opacity);
  expect(Number(opacity)).toBe(1);
  await context.close();
});

test('a missing image becomes a labeled placeholder', async ({ page }) => {
  await page.route('**/media/memoji.webp', (route) => route.fulfill({ status: 404, body: '' }));
  await load(page);
  await page.locator('#about').scrollIntoViewIfNeeded();
  const ph = page.locator('.about__portrait .img-missing');
  await expect(ph).toBeVisible();
  await expect(ph).toHaveAttribute('role', 'img');
  await expect(ph).toContainText('Memoji portrait');
});

test('works with the animation libraries blocked', async ({ page }) => {
  await page.route('**/vendor/*.js', (route) => route.abort());
  const errors = await load(page);
  const cls = await page.evaluate(() => document.documentElement.className);
  expect(cls).toMatch(/no-gsap/);
  expect(cls).toMatch(/static-work/);
  await expect(page.locator('.work__list > .row')).toHaveCount(13);
  expect(errors.filter((e) => !/vendor|ERR_FAILED|fonts\.g/.test(e))).toEqual([]);
});

test('keyboard: skip link is first and moves focus into the page', async ({ page }, testInfo) => {
  test.skip(!isDesktop(testInfo), 'keyboard flow checked on desktop');
  await load(page);
  await page.keyboard.press('Tab');
  const skip = page.locator('.skip');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#about$/);
});

test('contact links are real', async ({ page }) => {
  await load(page);
  await expect(page.locator('a.contact__big')).toHaveAttribute('href', /^mailto:/);
  const links = await page.locator('.contact__links a').evaluateAll((els) => els.map((a) => a.getAttribute('href')));
  expect(links.length).toBe(4);
  for (const l of links) expect(l).toMatch(/^(mailto:|https:\/\/)/);
});

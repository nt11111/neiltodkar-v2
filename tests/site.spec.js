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
  expect(ids).toEqual(['about', 'work', 'contact']);
  await expect(page.locator('#awards')).toHaveCount(1);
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

test('header links jump to their sections', async ({ page }) => {
  await load(page);
  for (const id of ['work', 'contact', 'about']) {
    await page.locator(`.head__menu a[href="#${id}"]`).click();
    await expect.poll(async () => page.evaluate((s) => {
      const r = document.getElementById(s).getBoundingClientRect();
      return r.top < innerHeight * 0.5 && r.bottom > 0;
    }, id), { timeout: 5000 }).toBe(true);
  }
});

test('work stage holds 10 projects with working link targets', async ({ page }) => {
  await load(page);
  await expect(page.locator('.cards > .card')).toHaveCount(10);
  const hrefs = await page.locator('.cards > .card > a').evaluateAll((els) => els.map((a) => a.getAttribute('href')));
  expect(hrefs.length).toBe(5);
  for (const h of hrefs) expect(h).toMatch(/^https:\/\//);
});

test('awards show eight tiles that wipe in', async ({ page }) => {
  await load(page);
  await expect(page.locator('.awards > .award')).toHaveCount(8);
  await page.locator('.awards').scrollIntoViewIfNeeded();
  await expect(page.locator('.award').first()).toHaveClass(/\bin\b/);
});

test('desktop runs the door scene; mobile shows a static grid', async ({ page }, testInfo) => {
  await load(page);
  const cls = await page.evaluate(() => document.documentElement.className);
  if (isDesktop(testInfo)) {
    expect(cls).not.toMatch(/static-work/);
    // the wall starts closed with a pill-shaped hole, and opens once you scroll in
    const clip = await page.locator('.wall').evaluate((e) => e.style.clipPath);
    expect(clip).toMatch(/^path\(evenodd/);
    const top = await page.locator('#work').evaluate((e) => e.getBoundingClientRect().top + scrollY);
    await page.evaluate((y) => window.scrollTo(0, y + innerHeight * 1.6), top);
    await expect.poll(() => page.locator('.wall').evaluate((e) => getComputedStyle(e).visibility)).toBe('hidden');
    await expect.poll(() => page.locator('.card').evaluateAll((els) => els.filter((c) => c.style.opacity === '1').length)).toBeGreaterThan(0);
  } else {
    expect(cls).toMatch(/static-work/);
    await page.locator('.card').first().scrollIntoViewIfNeeded();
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
  const opacity = await page.locator('.prose .w').first().evaluate((e) => getComputedStyle(e).opacity);
  expect(Number(opacity)).toBe(1);
  await context.close();
});

test('a missing image becomes a labeled placeholder', async ({ page }) => {
  await page.route('**/media/logos/ark.svg', (route) => route.fulfill({ status: 404, body: '' }));
  await load(page);
  const ph = page.locator('.card .img-missing');
  await expect(ph).toHaveCount(1);
  await expect(ph).toHaveAttribute('role', 'img');
  await expect(ph).toContainText('ARK logo');
});

test('works with smooth scrolling blocked', async ({ page }) => {
  await page.route('**/vendor/*.js', (route) => route.abort());
  const errors = await load(page);
  const cls = await page.evaluate(() => document.documentElement.className);
  expect(cls).toMatch(/no-smooth/);
  await expect(page.locator('.cards > .card')).toHaveCount(10);
  expect(errors.filter((e) => !/vendor|ERR_FAILED|fonts\.g/.test(e))).toEqual([]);
});

test('contrast switch flips the palette and remembers it', async ({ page }) => {
  await load(page);
  const btn = page.locator('.head__contrast');
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('nt-theme'))).toBe('light');
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/\blight\b/);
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
  await expect(page.locator('a.cta__button')).toHaveAttribute('href', /^mailto:/);
  const links = await page.locator('.cta__links a').evaluateAll((els) => els.map((a) => a.getAttribute('href')));
  expect(links.length).toBe(4);
  for (const l of links) expect(l).toMatch(/^(mailto:|https:\/\/)/);
});

test('all text meets WCAG AA contrast (4.5:1) in both palettes', async ({ page }) => {
  await load(page);
  const worst = async () => page.evaluate(() => {
    const parse = (c) => c.match(/[\d.]+/g).map(Number);
    const L = ([r, g, b]) => {
      const f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const bgOf = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (c.length < 4 || c[3] > 0.5) return c;
      }
      return parse(getComputedStyle(document.body).backgroundColor);
    };
    let min = 21;
    document.querySelectorAll('body *').forEach((el) => {
      if (!Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const a = L(parse(cs.color)), b = L(bgOf(el));
      min = Math.min(min, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
    });
    return min;
  });
  expect(await worst()).toBeGreaterThanOrEqual(4.5);
  await page.locator('.head__contrast').click();
  await page.waitForTimeout(700); // let the palette fade finish
  expect(await worst()).toBeGreaterThanOrEqual(4.5);
});

test('dark is the default, even with a saved setting from the old red design', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('nt-contrast', 'light'));
  await load(page);
  await expect(page.locator('html')).not.toHaveClass(/\blight\b/);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())).toBe('#0c0c0c');
});

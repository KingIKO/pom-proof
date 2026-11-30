import { expect, test } from '@playwright/test';
import { onePerKind } from '../support/problems';
import { discoverQuestions } from '../support/questions';
import { discoverStudyPages } from '../support/study';

const pages = ['', onePerKind()[0].path, 'study/', discoverStudyPages()[0].path, 'questions/', discoverQuestions()[0].path, 'tracks/', 'progress/'];

// A trace runs a script in every frame. The locator preview allows none, and the block is a console error.
test.use({ trace: 'off' });

test('every page names the site icon, so no browser asks for /favicon.ico', async ({ page, request }) => {
  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator('head link[rel="icon"]'), `/${path}`).toHaveAttribute('href', '/pom-proof/favicon.svg');
  }
  const icon = await request.get('favicon.svg');
  expect(icon.status()).toBe(200);
  expect(icon.headers()['content-type']).toContain('image/svg+xml');
});

test('the icon has the header colors', async ({ page, request }) => {
  // An icon file cannot read the page's tokens, so its two colors are copies of them.
  const colors = (await (await request.get('favicon.svg')).text()).match(/#[0-9a-f]{3,8}\b/gi);
  await page.goto('');
  const [copies, header] = await page.evaluate((hexes) => {
    const shown = (hex: string) => {
      const sample = document.body.appendChild(document.createElement('i'));
      sample.style.color = hex;
      return getComputedStyle(sample).color;
    };
    const brand = document.querySelector('.site-header .brand')!;
    return [
      (hexes ?? []).map(shown),
      [getComputedStyle(brand.closest('.site-header')!).backgroundColor, getComputedStyle(brand).color],
    ];
  }, colors);
  expect(copies).toEqual(header);
});

test('no page type writes an error to the console', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`${message.text()} ${message.location().url}`); });
  page.on('pageerror', (error) => errors.push(error.message));
  for (const path of [...pages, ...onePerKind().map((problem) => problem.path)]) {
    await page.goto(path);
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

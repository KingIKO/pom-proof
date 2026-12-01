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
    const links = await page.locator('head link[rel="icon"]').evaluateAll((icons) => icons.map((icon) => icon.getAttribute('href')));
    expect(links, `/${path}`).toEqual(['/pom-proof/favicon.png', '/pom-proof/favicon.svg']);
  }
  for (const [file, type] of [['favicon.png', 'image/png'], ['favicon.svg', 'image/svg+xml']]) {
    const icon = await request.get(file);
    expect(icon.status(), file).toBe(200);
    expect(icon.headers()['content-type'], file).toContain(type);
  }
});

test('the PNG icon is the SVG icon at the size its link says', async ({ page }) => {
  await page.goto('');
  const { size, said, different } = await page.evaluate(async () => {
    const [png, svg] = [...document.querySelectorAll<HTMLLinkElement>('head link[rel="icon"]')];
    const load = async (src: string) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    };
    const [a, b] = [await load(png.href), await load(svg.href)];
    const edge = a.naturalWidth;
    const pixels = (image: HTMLImageElement) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: edge, height: edge });
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0, edge, edge);
      return context.getImageData(0, 0, edge, edge).data;
    };
    const [c, d] = [pixels(a), pixels(b)];
    return {
      size: [a.naturalWidth, a.naturalHeight].join('x'),
      said: png.getAttribute('sizes'),
      different: c.filter((value, index) => Math.abs(value - d[index]) > 64).length / c.length,
    };
  });
  expect(size).toBe(said);
  expect(parseInt(size, 10)).toBeGreaterThanOrEqual(96);
  // Edges are drawn a little differently on each system.
  expect(different, 'share of the drawing that differs').toBeLessThan(0.01);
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

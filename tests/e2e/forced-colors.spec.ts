import { expect, test, type Page } from '@playwright/test';

// Forced colors drop backgrounds and paint every border, a transparent one too. The current link of a
// list must still be the only one that stands out.

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
});

/** Every link of a list: whether it is current, and the edge and fill it draws in forced colors. */
const links = (page: Page, selector: string, edge: 'border-inline-start' | 'border-block-end', pseudo = '') => page.locator(selector).evaluateAll((elements, [side, part]) => {
  const page = getComputedStyle(document.body).backgroundColor;
  return elements.filter((element) => element.checkVisibility()).map((element) => {
    const style = getComputedStyle(element, part || null);
    const drawn = !part || style.content !== 'none';
    const own = getComputedStyle(element);
    return {
      name: element.textContent!.trim(),
      current: [element.getAttribute('aria-current') ?? 'false', element.getAttribute('aria-pressed') ?? 'false'].some((value) => value !== 'false'),
      edge: drawn && style.getPropertyValue(`${side}-style`) === 'solid' && parseFloat(style.getPropertyValue(`${side}-width`)) >= 3
        && ![page, 'rgba(0, 0, 0, 0)'].includes(style.getPropertyValue(`${side}-color`)),
      fill: own.backgroundColor,
      legible: own.color !== own.backgroundColor,
      adjust: own.forcedColorAdjust,
    };
  });
}, [edge, pseudo] as const);

for (const width of [1280, 360]) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const [path, name] of [['study/', 'Study'], ['questions/', 'Questions'], ['', 'Practice']]) {
      test(`the header marks only ${name} as current on /${path}`, async ({ page }) => {
        await page.goto(path);
        const found = await links(page, '.site-nav a', 'border-block-end', '::after');
        expect(found.length).toBeGreaterThan(1);
        expect(found.filter(({ current }) => current).map((link) => link.name)).toEqual([name]);
        expect(found.filter(({ edge }) => edge).map((link) => link.name)).toEqual([name]);
      });
    }

    test('the question roles mark only the current one', async ({ page }) => {
      await page.goto('questions/?role=sdet');
      await expect(page.locator('.question-role-tabs [aria-current="page"], .question-role-tabs [aria-current="true"]')).toContainText('SDET');
      const found = await links(page, '.question-role-tabs > a', 'border-block-end');
      expect(found.filter(({ current }) => current)).toHaveLength(1);
      expect(found.filter(({ edge }) => edge).map(({ name }) => name)).toEqual(found.filter(({ current }) => current).map(({ name }) => name));
    });

    test('the topic list marks only the current topic', async ({ page }) => {
      await page.goto('questions/');
      const topic = page.locator('.topic-links a').nth(1);
      await topic.click();
      await expect(topic).toHaveAttribute('aria-current', /^(?:true|page)$/);
      const found = await links(page, '.topic-links a', 'border-inline-start');
      const current = found.filter((link) => link.current);
      const others = found.filter((link) => !link.current);
      expect(current).toHaveLength(1);
      expect(others.length).toBeGreaterThan(1);
      expect(current[0].legible).toBe(true);
      if (width === 1280) {
        expect(found.filter(({ edge }) => edge).map(({ name }) => name)).toEqual([current[0].name]);
      } else {
        // The chips all have a border, so the current one is filled. Without the adjustment the browser
        // draws a Canvas backplate behind the text, in the same white as HighlightText.
        for (const other of others) expect(other.fill).not.toBe(current[0].fill);
        expect(current[0].adjust).toBe('none');
      }
    });
  });
}

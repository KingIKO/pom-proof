import { expect, test, type Page } from '@playwright/test';
import { expectNoViolations, openAt, sidewaysScroll, stateLabel, withScrollbars, type FitState } from '../support/diagrams';
import { discoverStudyPages } from '../support/study';

// How a Study page reads: model answers (quotes), lists in the text, and the module list with large
// text and in forced colors, where the browser drops tints and draws every border it finds.

test.use(withScrollbars);

const pages = discoverStudyPages();
const withAnswers = pages.filter(({ body }) => /^> /m.test(body));
const withLists = pages.filter(({ body }) => /^(?:[-*]|\d+\.) /m.test(body));
const states: FitState[] = [{ width: 1280, text: 100 }, { width: 360, text: 100 }, { width: 320, text: 100 }, { width: 320, text: 200 }];

/** Each quote: its sides against the text column, the space its text adds to the padding above and below, its edge. */
const quotes = () => [...document.querySelectorAll('.study-body blockquote')].map((quote) => {
  const box = quote.getBoundingClientRect();
  const column = document.querySelector('.study-body')!.getBoundingClientRect();
  const lines = [...quote.querySelectorAll('p, li')].map((line) => line.getBoundingClientRect());
  const style = getComputedStyle(quote);
  return {
    inset: [box.left - column.left, column.right - box.right].map((px) => Math.round(px) + 0),
    spare: [Math.min(...lines.map(({ top }) => top)) - box.top - parseFloat(style.paddingBlockStart),
      box.bottom - Math.max(...lines.map(({ bottom }) => bottom)) - parseFloat(style.paddingBlockEnd)].map((px) => Math.round(px) + 0),
    edge: `${style.borderInlineStartStyle} ${style.borderInlineStartWidth}`,
    edgeSeen: ![getComputedStyle(document.body).backgroundColor, 'rgba(0, 0, 0, 0)'].includes(style.borderInlineStartColor),
  };
});

async function openModules(page: Page) {
  const modules = page.locator('details[data-study-nav]');
  if (await modules.getAttribute('open') === null) await modules.locator('summary').click();
  await expect(page.locator('.study-nav-links > li').last()).toBeVisible();
}

test('at least one Study page has a model answer, and one has a list', () => {
  expect(withAnswers.length).toBeGreaterThan(0);
  expect(withLists.length).toBeGreaterThan(0);
});

for (const study of withAnswers) {
  for (const state of states) {
    test(`/${study.path} sets its model answers off at the full text width at ${stateLabel(state)}`, async ({ page }) => {
      await openAt(page, study.path, state);
      const found = await page.evaluate(quotes);
      expect(found.length).toBeGreaterThan(0);
      for (const quote of found) expect(quote).toEqual({ inset: [0, 0], spare: [0, 0], edge: 'solid 4px', edgeSeen: true });
      expect(await page.evaluate(sidewaysScroll)).toBe(0);
      await expectNoViolations(page, '.study-body', stateLabel(state));
    });
  }

  test(`/${study.path} keeps the edge of its model answers in forced colors`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openAt(page, study.path, { width: 1280, text: 100 });
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
    const found = await page.evaluate(quotes);
    expect(found.length).toBeGreaterThan(0);
    for (const quote of found) expect(quote).toMatchObject({ edge: 'solid 4px', edgeSeen: true });
  });
}

for (const study of withLists) {
  test(`/${study.path} spaces the items of its lists`, async ({ page }) => {
    await page.goto(study.path);
    const gaps = await page.evaluate(() => [...document.querySelectorAll('.study-body > :is(ul, ol) > li + li, .study-body > blockquote > :is(ul, ol) > li + li')]
      .map((item) => Math.round(item.getBoundingClientRect().top - item.previousElementSibling!.getBoundingClientRect().bottom)));
    expect(gaps.length).toBeGreaterThan(0);
    expect([...new Set(gaps)]).toEqual([8]);
  });
}

test('in forced colors only the current module and page have a bar in the module list', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(withAnswers[0].path);
  const rows = await page.locator('.study-nav-links a, .study-nav-soon').evaluateAll((elements) => elements.map((element) => {
    const { borderInlineStartWidth, borderInlineStartColor, color } = getComputedStyle(element);
    return { name: element.textContent!.trim(), current: element.hasAttribute('aria-current'), bar: borderInlineStartWidth !== '0px', seen: borderInlineStartColor === color };
  }));
  expect(rows.filter(({ current }) => current), 'the module and the page').toHaveLength(2);
  expect(rows.filter(({ bar }) => bar).map(({ name }) => name)).toEqual(rows.filter(({ current }) => current).map(({ name }) => name));
  expect(rows.filter(({ current, seen }) => current && !seen), 'bars in a color that is not the text color').toEqual([]);
});

for (const state of [{ width: 390, text: 200 }, { width: 360, text: 200 }, { width: 320, text: 200 }, { width: 320, text: 100 }] satisfies FitState[]) {
  test(`the open module list fits without sideways scroll at ${stateLabel(state)}`, async ({ page }) => {
    await openAt(page, withAnswers[0].path, state);
    await openModules(page);
    expect(await page.evaluate(sidewaysScroll)).toBe(0);
  });
}

for (const width of [1280, 320]) {
  test(`Coming soon stays beside its module title at ${width}px`, async ({ page }) => {
    await openAt(page, withAnswers[0].path, { width, text: 100 });
    await openModules(page);
    const below = await page.locator('.study-nav-soon').evaluateAll((rows) => rows
      .filter((row) => row.lastElementChild!.getBoundingClientRect().top >= row.firstElementChild!.getBoundingClientRect().bottom)
      .map((row) => row.textContent));
    expect(below).toEqual([]);
  });
}

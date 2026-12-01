import { expect, test, type Page } from '@playwright/test';
import { eachState, expectNoViolations, openAt, sidewaysScroll, stateGroups, withScrollbars, type FitState } from '../support/diagrams';
import { discoverStudyPages, outsideCode } from '../support/study';

// Tables in a lesson: each sits in a box that scrolls sideways when the table is too wide, so no word
// is split over two lines and the page itself never scrolls sideways.

test.use(withScrollbars);

const withTables = discoverStudyPages().filter(({ body }) => /^\|.*\|\s*\n\|\s*:?-/m.test(outsideCode(body)));
const fitStates: FitState[] = [{ width: 320, text: 100 }, { width: 360, text: 100 }, { width: 320, text: 200 }, { width: 360, text: 200 }, { width: 1280, text: 100 }];

/** Each table in the text: words over two lines, its box's name and tab stop, and how far the box scrolls. */
const tables = () => [...document.querySelectorAll<HTMLElement>('.study-body > .study-table')].map((box) => {
  const split: string[] = [];
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const { 0: word, index } of node.textContent!.matchAll(/[\p{L}\p{N}_]{2,}/gu)) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      if (new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1) split.push(word);
    }
  }
  return { split, named: Boolean(box.getAttribute('aria-label')), name: box.getAttribute('aria-label'), role: box.getAttribute('role'), scrolls: box.scrollWidth > box.clientWidth,
    stop: box.tabIndex === 0, above: box.scrollHeight > box.clientHeight };
});

/** The page's first table box, the one `tables` lists first. */
const firstBox = (page: Page) => page.locator('.study-body > .study-table').first();

/**
 * Writes a table of its own into the first table box: a head row and a body row of `columns` cells of
 * `text`. The checks below then measure the same table whichever lesson they open, since a lesson's
 * own first table may have two columns or five.
 */
const plant = (page: Page, columns: number, text: string) => firstBox(page).locator(':scope > table').evaluate((table, [count, words]) => {
  const row = (cell: string) => `<tr>${`<${cell}>${words}</${cell}>`.repeat(count)}</tr>`;
  table.innerHTML = `<thead>${row('th')}</thead><tbody>${row('td')}</tbody>`;
}, [columns, text] as const);

/**
 * Three columns of long words: wider than a phone and narrower than the text at 1280px. Measured on
 * 2026-11-30, the table is 467px wide; a table box has 313px at 360px and 738px at 1280px. Two columns
 * were 311px, which fits at 360px.
 */
const widen = (page: Page) => plant(page, 3, 'internationalisation synchronisation');

/** Two columns of a short word, which fit at any width. */
const narrow = (page: Page) => plant(page, 2, 'Yes');

test('at least one Study page has a table in its text', () => {
  expect(withTables.length).toBeGreaterThan(0);
});

for (const study of withTables) {
  for (const { name, states } of stateGroups(fitStates)) {
    test(`/${study.path} keeps the words of its tables whole, and a table too wide scrolls in its own box, ${name}`, async ({ page }) => {
      await eachState(page, states, async (state, label) => {
        await openAt(page, study.path, state);
        const soft = (value: unknown, what: string) => expect.soft(value, `${label}: ${what}`);
        soft(await page.locator('.study-body table:not(figure table)').count(), 'tables without a box of their own').toBe(await page.locator('.study-body > .study-table > table').count());
        // The page settles its focus stops in the first frame after its script runs.
        await expect.configure({ soft: true }).poll(async () => (await page.evaluate(tables)).filter(({ stop, scrolls }) => stop !== scrolls), `${label}: a focus stop only while it scrolls`).toEqual([]);
        const found = await page.evaluate(tables);
        soft(found.length, 'tables found').toBeGreaterThan(0);
        for (const table of found) soft(table, 'a table keeps its words, name and role').toMatchObject({ split: [], named: true, role: 'group', above: false });
        soft(new Set(found.map(({ name }) => name)).size, 'no two tables share a name').toBe(found.length);
        soft(await page.evaluate(sidewaysScroll), 'no sideways page scroll').toBe(0);
        await expectNoViolations(page, '.study-table', label, expect.soft);
      });
    });
  }
}

test('a table of long words keeps them whole', async ({ page }) => {
  await eachState(page, fitStates, async (state, label) => {
    await openAt(page, withTables[0].path, state);
    const soft = (value: unknown, what: string) => expect.soft(value, `${label}: ${what}`);
    await widen(page);
    const [table] = await page.evaluate(tables);
    soft(table.split, 'no word over two lines').toEqual([]);
    soft(await page.evaluate(sidewaysScroll), 'no sideways page scroll').toBe(0);
    soft(table.scrolls, 'the box scrolls on a phone and not on a desktop').toBe(state.width < 1280);
  });
});

test('a keyboard reaches a table that scrolls and scrolls it, and skips one that fits', async ({ page }) => {
  await openAt(page, withTables[0].path, { width: 320, text: 100 });
  const box = firstBox(page);
  /** Tabs from the top of the article to the end of its text, and tells whether the box took focus on the way. */
  const reached = async () => {
    await page.locator('.study-summary').evaluate((element) => {
      element.setAttribute('tabindex', '-1');
      (element as HTMLElement).focus();
    });
    for (;;) {
      await page.keyboard.press('Tab');
      if (await box.evaluate((element) => element === document.activeElement)) return true;
      const past = await page.evaluate(() => {
        const table = document.querySelector('.study-body > .study-table')!;
        return document.activeElement === document.body || Boolean(table.compareDocumentPosition(document.activeElement!) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      if (past) return false;
    }
  };
  await narrow(page);
  expect(await box.evaluate((element) => element.scrollWidth > element.clientWidth), 'a narrow table fits').toBe(false);
  await expect(box).not.toHaveAttribute('tabindex');
  expect(await reached()).toBe(false);
  await widen(page);
  await expect(box).toHaveAttribute('tabindex', '0');
  expect(await reached()).toBe(true);
  expect(await box.evaluate((element) => getComputedStyle(element).outlineStyle), 'a visible focus ring').not.toBe('none');
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => box.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => scrollX)).toBe(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every table box is a focus stop', async ({ page }) => {
    await page.goto(withTables[0].path);
    const boxes = page.locator('.study-table');
    for (const box of await boxes.all()) await expect(box).toHaveAttribute('tabindex', '0');
    expect(await boxes.count()).toBeGreaterThan(0);
  });
});

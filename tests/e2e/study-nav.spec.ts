import { expect, test, type Page } from '@playwright/test';
import { encodeStudy, studyKey } from '../../src/components/study/read-state';
import { withScrollbars } from '../support/diagrams';
import { discoverStudyModules, discoverStudyPages, readTopicMap } from '../support/study';
import { openStages } from '../support/study-nav';

// The Study module list from the practice and study plan, section 3: stages that fold, with only the
// current one open, and the current module and page on screen at load at every laptop size.

test.use(withScrollbars);

const modules = discoverStudyModules().sort((a, b) => Number(a.data.order) - Number(b.data.order));
const pages = discoverStudyPages();
const stages = readTopicMap().meta.stages.map(({ stage }) => stage);
const paths = [...new Set(pages.map(({ folder }) => `study/${folder}/`)), ...pages.map(({ path }) => path)];
const stageOf = (folder: string) => String(modules.find(({ id }) => id === folder)!.data.stage);
const inStage = (stage: string) => pages.filter(({ folder }) => stageOf(folder) === stage);
/** The last page of a long module, so its row is far down the list. */
const last = pages.filter(({ folder }) => folder === 'framework-design')
  .sort((a, b) => Number(a.frontmatter.order) - Number(b.frontmatter.order)).at(-1)!;

const nav = (page: Page) => page.getByRole('navigation', { name: 'Study modules' });
const stage = (page: Page, label: string) => nav(page).locator('details.study-nav-group', { has: page.getByText(label, { exact: true }) });
const readAll = (page: Page) => page.addInitScript(([key, value]) => localStorage.setItem(key, value),
  [studyKey, encodeStudy(Object.fromEntries(pages.map(({ id }) => [id, '2026-11-01'])))]);

/** Each current row: whether it is wholly inside the window and inside the list's own box. */
const currentRows = () => {
  const box = document.querySelector('.study-sidebar')!.getBoundingClientRect();
  return [...document.querySelectorAll('.study-nav a[aria-current]')].map((row) => {
    const { top, bottom } = row.getBoundingClientRect();
    return { name: row.firstChild!.textContent!.trim() || row.textContent!.trim(), shown: top >= Math.max(0, box.top) && bottom <= Math.min(innerHeight, box.bottom) };
  });
};

for (const path of paths) {
  test(`/${path} shows the current module and page in the module list at load at every laptop size`, async ({ page }) => {
    await readAll(page);
    // Whole laptop screens, then what a browser leaves of 1366 by 768, then a list with little room.
    for (const [width, height] of [[1280, 720], [1280, 800], [1366, 768], [1366, 641], [1280, 480]]) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const rows = await page.evaluate(currentRows);
      expect(rows, 'the module, and the page on a reading page').toHaveLength(path.split('/').length === 4 ? 2 : 1);
      // With little room only the last row is sure to fit: the page, whose module the breadcrumb names.
      for (const row of height > 600 ? rows : rows.slice(-1)) expect(row, `${width}x${height}`).toMatchObject({ shown: true });
      expect(await page.evaluate(() => scrollY), 'the page itself does not scroll').toBe(0);
    }
  });
}

test('each stage row shows its title and progress, and only the current stage is open', async ({ page }) => {
  await page.goto(last.path);
  await expect(nav(page).locator('.study-nav-group')).toHaveCount(stages.length);
  for (const label of stages) {
    const count = inStage(label[0]).length;
    await expect(stage(page, label).locator('summary')).toContainText(count ? `${count} page${count === 1 ? '' : 's'}` : 'Coming soon');
    expect(await stage(page, label).evaluate((element) => (element as HTMLDetailsElement).open), label).toBe(label[0] === stageOf(last.folder));
  }
  await page.getByRole('button', { name: 'Mark as read' }).click();
  const total = inStage(stageOf(last.folder)).length;
  await expect(stage(page, stages.find((label) => label[0] === stageOf(last.folder))!).locator('summary')).toContainText(`1 of ${total} read`);
  await page.getByRole('button', { name: 'Mark as unread' }).click();
  await expect(stage(page, stages.find((label) => label[0] === stageOf(last.folder))!).locator('summary')).toContainText(`${total} pages`);
});

test('a keyboard opens and closes a stage, and its links follow it in the tab order', async ({ page }) => {
  await page.goto(last.path);
  const foundations = stage(page, stages[0]);
  const summary = foundations.locator('summary');
  const first = foundations.getByRole('link').first();
  await summary.focus();
  await page.keyboard.press('Tab');
  await expect(stage(page, stages[1]).locator('summary'), 'Tab skips the links of a closed stage').toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(summary).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(first).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Space');
  await expect(first).toBeHidden();
});

test('the list scrolls itself when it is taller than the window, shows each focused row and its whole focus ring, and stays beside the text', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto(last.path);
  const sidebar = page.locator('.study-sidebar');
  await openStages(page);
  expect(await sidebar.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  expect(await sidebar.evaluate((element) => element.scrollWidth - element.clientWidth), 'no sideways scroll in the list').toBe(0);
  // Focus from the keyboard, so the browser draws the ring.
  await nav(page).locator('summary').first().focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  const rows = await nav(page).locator('summary:visible, a:visible').count();
  for (let row = 0; row < rows; row += 1) {
    if (row) await page.keyboard.press('Tab');
    const ring = await page.evaluate(() => {
      const element = document.activeElement!;
      const box = document.querySelector('.study-sidebar')!.getBoundingClientRect();
      const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(element);
      const reach = parseFloat(outlineWidth) + parseFloat(outlineOffset);
      const { top, bottom, left, right } = element.getBoundingClientRect();
      const scrollbar = (document.querySelector('.study-sidebar') as HTMLElement).offsetWidth - document.querySelector('.study-sidebar')!.clientWidth;
      return { name: element.textContent!.trim(), inList: Boolean(element.closest('.study-nav')), seen: outlineStyle !== 'none' && reach > 0,
        whole: top >= box.top - 0.5 && bottom <= box.bottom + 0.5 && left - reach >= box.left - 0.5 && right + reach <= box.right - scrollbar + 0.5 };
    });
    expect(ring).toMatchObject({ inList: true, seen: true, whole: true });
  }
  // The window scrolls down the page; the list keeps its place under the header.
  await page.evaluate(() => scrollTo(0, 600));
  await expect.poll(() => sidebar.evaluate((element) => Math.round(element.getBoundingClientRect().top - document.querySelector('.site-header')!.getBoundingClientRect().bottom)))
    .toBe(24);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the list is whole, the current stage is open and the others open by themselves', async ({ page }) => {
    await page.goto(last.path);
    const interview = stage(page, 'E. The interview');
    await expect(nav(page).getByRole('link', { name: 'Framework design' })).toBeVisible();
    await interview.locator('summary').click();
    await expect(interview.locator('.study-nav-links')).toBeVisible();
  });
});

test.describe('at 360px', () => {
  test.use({ viewport: { width: 360, height: 760 } });

  test('every row of the open module list is a touch target at least 44px tall', async ({ page }) => {
    await page.goto(last.path);
    await page.locator('details[data-study-nav] > summary').click();
    await openStages(page);
    const heights = await nav(page).locator('summary:visible, a:visible').evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height));
    expect(heights.length).toBeGreaterThan(modules.length);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  });
});

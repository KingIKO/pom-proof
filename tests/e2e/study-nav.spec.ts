import { expect, test, type Page } from '@playwright/test';
import { encodeStudy, studyKey } from '../../src/lib/read-state';
import { openAt, withScrollbars, type FitState } from '../support/diagrams';
import { eachStep, type Step } from '../support/steps';
import { discoverStudyModules, discoverStudyPages, readTopicMap } from '../support/study';
import { openStages } from '../support/study-nav';

// The Study module list from the practice and study plan, section 3: stages that fold, with only the
// current one open, and the current module and page on screen at load at every laptop size.

test.use(withScrollbars);

const modules = discoverStudyModules().toSorted((a, b) => Number(a.data.order) - Number(b.data.order));
const pages = discoverStudyPages();
const stages = readTopicMap().meta.stages.map(({ stage }) => stage);
// Only lessons have the module list: a module page has none (Study redesign plan, D10).
const paths = pages.map(({ path }) => path);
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
  test(`/${path} shows the modules of each stage a reader opens at 1280x720, and its current module and page in the module list at load at every laptop size`, async ({ page }) => {
    const openedStages = async () => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const sidebar = page.locator('.study-sidebar');
      const start = await sidebar.evaluate((element) => element.scrollTop);
      const closed = stages.filter((label) => label[0] !== stageOf(path.split('/')[1]));
      expect(closed).toHaveLength(stages.length - 1);
      for (const label of closed) {
        const row = stage(page, label);
        await row.locator('summary').scrollIntoViewIfNeeded();
        const before = await sidebar.evaluate((element) => element.scrollTop);
        await row.locator('summary').click();
        const opened = await row.evaluate((element) => {
          const list = document.querySelector('.study-sidebar')!;
          const box = list.getBoundingClientRect();
          const { top, bottom } = element.getBoundingClientRect();
          const inView = (part: Element) => part.getBoundingClientRect().top >= box.top - 0.5 && part.getBoundingClientRect().bottom <= box.bottom + 0.5;
          const modules = [...element.querySelectorAll('.study-nav-links > li')];
          const atTop = Math.abs(top - 4 - box.top) <= 1;
          return { row: inView(element.querySelector('summary')!), first: inView(modules[0]), all: atTop || modules.every(inView),
            spare: Math.min(bottom + 4 - box.bottom, top - 4 - box.top), scrollTop: list.scrollTop };
        });
        expect.soft(opened, `${label} at 1280x720`).toMatchObject({ row: true, first: true, all: true });
        if (opened.scrollTop !== before) expect.soft(Math.abs(opened.spare), `${label} scrolls just far enough`).toBeLessThanOrEqual(1);
        await row.locator('summary').click();
        await sidebar.evaluate((element, top) => { element.scrollTop = top; }, start);
      }
    };
    const atLoad = async (width: number, height: number, label: string) => {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const rows = await page.evaluate(currentRows);
      expect(rows, `${label}: the module, and the page on a reading page`).toHaveLength(path.split('/').length === 4 ? 2 : 1);
      // With less room only the last row is sure to fit: the page, whose module the breadcrumb names.
      for (const row of height >= 720 ? rows : rows.slice(-1)) expect.soft(row, label).toMatchObject({ shown: true });
      expect.soft(await page.evaluate(() => scrollY), `${label}: the page itself does not scroll`).toBe(0);
      expect.soft(await page.evaluate(() => {
        const list = document.querySelector('.study-sidebar')!;
        const scrolled = list.scrollTop > 0;
        list.scrollTop = 0;
        const bottom = [...list.querySelectorAll('.study-nav a[aria-current]')].at(-1)!.getBoundingClientRect().bottom;
        return scrolled && bottom + 4 < list.getBoundingClientRect().bottom - 1;
      }), `${label}: the list scrolls at load only when its current row would not show`).toBe(false);
    };
    // The laptop sizes, then what a browser leaves of 1366 by 768, then a window with little room.
    const sizes = [[1280, 720], [1280, 800], [1366, 768], [1366, 641], [1280, 480]];
    await eachStep(page, [
      // First, while no page is marked as read.
      ['stages a reader opens', openedStages],
      ['every page marked as read', () => readAll(page)],
      ...sizes.map(([width, height]): Step => [`${width}x${height} at load`, (label) => atLoad(width, height, label)]),
    ]);
  });
}

// Stage counts cover core lessons only, like every Study count (Study redesign plan, D1).
test('each stage row shows its title and core lesson progress, and only the current stage is open', async ({ page }) => {
  const isCore = ({ frontmatter }: (typeof pages)[number]) => frontmatter.level === 'core';
  await page.goto(last.path);
  await expect(nav(page).locator('.study-nav-group')).toHaveCount(stages.length);
  for (const label of stages) {
    const count = inStage(label[0]).filter(isCore).length;
    await expect(stage(page, label).locator('summary')).toContainText(count ? `${count} core lesson${count === 1 ? '' : 's'}` : 'Coming soon');
    expect(await stage(page, label).evaluate((element) => (element as HTMLDetailsElement).open), label).toBe(label[0] === stageOf(last.folder));
  }
  const lessons = inStage(stageOf(last.folder));
  const total = lessons.filter(isCore).length;
  const summary = stage(page, stages.find((label) => label[0] === stageOf(last.folder))!).locator('summary');
  const extended = lessons.find((lesson) => !isCore(lesson))!;
  const core = lessons.find(isCore)!;
  expect(extended, 'an extended lesson in the stage').toBeDefined();

  // An extended lesson's mark leaves the count alone.
  await page.goto(extended.path);
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(page.getByRole('button', { name: 'Mark as unread' })).toBeVisible();
  await expect(summary).toContainText(`${total} core lessons`);
  await page.goto(core.path);
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(summary).toContainText(`1 of ${total} read`);
  await page.getByRole('button', { name: 'Mark as unread' }).click();
  await expect(summary).toContainText(`${total} core lessons`);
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

// The list is first placed while the page is parsed. The Read marks and the web font then change how its rows
// wrap, and a list that gets shorter must not stay scrolled past rows that now fit: on Linux the deploy run of
// #52 found one. Here a style pads the stage rows until DOMContentLoaded, so the list gets shorter on every system.
test('the list is placed again from its top when it gets shorter after it was first placed', async ({ page }) => {
  const [first] = pages.filter(({ folder }) => folder === modules[0].id).sort((a, b) => Number(a.frontmatter.order) - Number(b.frontmatter.order));
  await page.route(`**/${first.path}`, async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace('</head>', `<style id="tall">.study-nav-group > summary { padding-block-end: 600px; }</style>
      <script>addEventListener('DOMContentLoaded', () => { window.parsedScroll = document.querySelector('.study-sidebar').scrollTop; document.getElementById('tall').remove(); });</script></head>`);
    await route.fulfill({ response, body: html });
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(first.path);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => (window as unknown as { parsedScroll: number }).parsedScroll), 'scrolled while the stage rows were tall').toBeGreaterThan(0);
  expect(await page.locator('.study-sidebar').evaluate((element) => element.scrollTop), 'at the top once they are not').toBe(0);
  for (const row of await page.evaluate(currentRows)) expect(row).toMatchObject({ shown: true });
});

test('a list the reader has scrolled stays where they put it when the web font arrives', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => { release = done; });
  await page.route('**/figtree-latin-wght-normal*.woff2', async (route) => {
    await held;
    await route.continue();
  });
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto(last.path, { waitUntil: 'domcontentloaded' });
  const sidebar = page.locator('.study-sidebar');
  expect(await page.evaluate(() => document.fonts.status), 'the font is still on its way').toBe('loading');
  expect(await sidebar.evaluate((element) => element.scrollTop), 'the list was scrolled to the current page').toBeGreaterThan(0);
  // The reader turns the wheel over the list, back to its top.
  const { x, y, width, height } = (await sidebar.boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.wheel(0, -5000);
  await expect.poll(() => sidebar.evaluate((element) => element.scrollTop)).toBe(0);
  release();
  await page.evaluate(() => document.fonts.ready);
  expect(await sidebar.evaluate((element) => element.scrollTop)).toBe(0);
});

// Moving focus into the list counts as the reader's input. The Tab that moves it there fires its keydown
// outside the list, so only focusin tells the script, and the late font must not place the list again and
// leave the row they tabbed to out of view.
test('a row the reader tabs to before the web font arrives stays in view when it does', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => { release = done; });
  await page.route('**/figtree-latin-wght-normal*.woff2', async (route) => {
    await held;
    await route.continue();
  });
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto(last.path, { waitUntil: 'domcontentloaded' });
  const sidebar = page.locator('.study-sidebar');
  expect(await page.evaluate(() => document.fonts.status), 'the font is still on its way').toBe('loading');
  expect(await sidebar.evaluate((element) => element.scrollTop), 'the list was scrolled to the current page').toBeGreaterThan(0);
  // The breadcrumb comes just before the list, so one Tab moves into it, to its first row.
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link').last().focus();
  await page.keyboard.press('Tab');
  const focused = () => page.evaluate(() => {
    const row = document.activeElement!;
    const box = document.querySelector('.study-sidebar')!.getBoundingClientRect();
    const { top, bottom } = row.getBoundingClientRect();
    return { name: row.textContent!.trim(), inList: Boolean(row.closest('.study-nav')), shown: top >= box.top - 0.5 && bottom <= box.bottom + 0.5 };
  });
  const tabbed = await focused();
  expect(tabbed, 'the first row of the list, in view').toMatchObject({ inList: true, shown: true });
  expect(await page.evaluate(() => document.fonts.status), 'the font is still on its way after the Tab').toBe('loading');
  release();
  await page.evaluate(() => document.fonts.ready);
  expect(await focused(), 'the same row, still in view, once the font has arrived').toEqual(tabbed);
});
test('the list takes the room a scrolled page leaves it, and stays below the header to the end of the text', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto(last.path);
  await openStages(page);
  const place = () => page.evaluate(() => {
    const box = document.querySelector('.study-sidebar')!.getBoundingClientRect();
    const end = Math.min(innerHeight, document.querySelector('.study-main')!.getBoundingClientRect().bottom);
    return { top: Math.round(box.top - document.querySelector('.site-header')!.getBoundingClientRect().bottom), below: Math.round(end - box.bottom) };
  });
  expect((await place()).below).toBe(4);
  expect((await place()).top, 'the title band is above the list at load').toBeGreaterThan(24);
  await page.evaluate(() => scrollTo(0, 600));
  await expect.poll(place).toEqual({ top: 24, below: 4 });
  expect(await page.locator('.study-sidebar').evaluate((element) => element.scrollHeight > element.clientHeight), 'the list is longer than its room').toBe(true);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(place).toEqual({ top: 24, below: 4 });
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(async () => (await place()).below).toBe(4);
});

test('beside a short text the list does not make the page longer while it scrolls', async ({ page }) => {
  // Every lesson is longer than the window, so the text of one is cut to 400px before the page loads.
  await page.route(`**/${last.path}`, async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace('</head>', '<style>.study-main { max-block-size: 400px; overflow: hidden; contain: paint; }</style></head>');
    await route.fulfill({ response, body: html });
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(last.path);
  await openStages(page);
  const size = () => page.evaluate(() => ({ page: document.documentElement.scrollHeight, text: document.querySelector('.study-main')!.getBoundingClientRect().height }));
  const before = await size();
  expect(before.text, 'the text is shorter than the window').toBeLessThan(600);
  // The whole list would reach past the end of the page, so a list that kept growing would make it longer.
  const listEnd = await page.locator('.study-sidebar').evaluate((list) => list.getBoundingClientRect().top + scrollY + list.scrollHeight);
  expect(listEnd, 'the whole list is longer than the page').toBeGreaterThan(before.page);
  for (let turn = 0; turn < 5; turn += 1) {
    await page.evaluate(() => new Promise((done) => {
      scrollTo(0, document.documentElement.scrollHeight);
      requestAnimationFrame(() => requestAnimationFrame(done));
    }));
  }
  expect(await size()).toEqual(before);
});

test('a closed stage with the current module in it is the current row, and its text stays in line with the other rows', async ({ page }) => {
  for (const state of [{ width: 1280, text: 100 }, { width: 360, text: 100 }, { width: 320, text: 200 }] as FitState[]) {
    await openAt(page, last.path, state);
    if (state.width < 1280) await page.locator('details[data-study-nav] > summary').click();
    const rows = () => page.locator('.study-nav-group > summary').evaluateAll((elements) => elements.map((element) => {
      const name = document.createRange();
      name.selectNodeContents(element.querySelector('.study-nav-stage-name')!);
      const { borderInlineStartWidth, backgroundColor } = getComputedStyle(element);
      return { current: !element.parentElement!.hasAttribute('open') && Boolean(element.parentElement!.querySelector('[aria-current]')),
        marked: borderInlineStartWidth === '3px' && backgroundColor !== 'rgba(0, 0, 0, 0)', start: Math.round(name.getClientRects()[0].left) };
    }));
    const open = await rows();
    expect(open.filter(({ current, marked }) => current || marked), 'no stage row while the module list shows').toEqual([]);
    await page.locator('.study-nav-group[open] > summary').click();
    const closed = await rows();
    expect(closed.filter(({ marked }) => marked)).toHaveLength(1);
    for (const row of closed) expect(row.marked).toBe(row.current);
    expect(new Set([...open, ...closed].map(({ start }) => start)).size, `one text edge at ${state.width}px`).toBe(1);
  }
});

test('the chevron of a stage row is level with the first line of its name', async ({ page }) => {
  for (const state of [{ width: 1280, text: 100 }, { width: 320, text: 100 }] as FitState[]) {
    await openAt(page, last.path, state);
    if (state.width < 1280) await page.locator('details[data-study-nav] > summary').click();
    const rows = await page.locator('.study-nav-group > summary').evaluateAll((elements) => elements.map((element) => {
      const name = document.createRange();
      name.selectNodeContents(element.querySelector('.study-nav-stage-name')!);
      const lines = [...name.getClientRects()];
      const chevron = element.querySelector('.chevron')!.getBoundingClientRect();
      return { lines: lines.length, off: Math.abs((chevron.top + chevron.bottom) / 2 - (lines[0].top + lines[0].bottom) / 2) };
    }));
    expect(Math.max(...rows.map(({ lines }) => lines)), 'a name that wraps').toBeGreaterThan(1);
    expect(Math.max(...rows.map(({ off }) => off)), `${state.width}px`).toBeLessThan(3);
  }
});

test('no stage name breaks inside a word on a phone with 200% text', async ({ page }) => {
  for (const width of [320, 360]) {
    await openAt(page, last.path, { width, text: 200 });
    await page.locator('details[data-study-nav] > summary').click();
    const broken = await page.locator('.study-nav-stage-name').evaluateAll((names) => names.flatMap((name) => [...name.textContent!.matchAll(/\p{L}{2,}/gu)].filter(({ 0: word, index }) => {
      const range = document.createRange();
      range.setStart(name.firstChild!, index);
      range.setEnd(name.firstChild!, index + word.length);
      return range.getClientRects().length > 1;
    }).map(([word]) => word)));
    expect(broken, `${width}px`).toEqual([]);
  }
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

import { expect, test, type Page } from '@playwright/test';
import { encodeStudy, studyKey } from '../../src/lib/read-state';
import { eachState, expectNoViolations, openAt, sidewaysScroll, stateLabel, stateSteps, withScrollbars, type FitState } from '../support/diagrams';
import { discoverStudyPages, outsideCode } from '../support/study';
import { eachStep } from '../support/steps';
import { openStages, showStages } from '../support/study-nav';

// How a Study page reads: model answers (quotes), lists in the text, and the module list with large
// text and in forced colors, where the browser drops tints and draws every border it finds.

test.use(withScrollbars);

const pages = discoverStudyPages();
const withAnswers = pages.filter(({ body }) => /^> /m.test(outsideCode(body)));
const withLists = pages.filter(({ body }) => /^(?:[-*]|\d+\.) /m.test(outsideCode(body)));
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

/** Opens the module list, as a reader does. */
async function openList(page: Page) {
  const modules = page.locator('details[data-study-nav]');
  if (await modules.getAttribute('open') === null) await modules.locator(':scope > summary').click();
}

/** Opens the module list and every stage in it, as a reader does. */
async function openModules(page: Page) {
  await openList(page);
  await openStages(page);
  await expect(page.locator('.study-nav-links > li').last()).toBeVisible();
}

test('at least one Study page has a model answer, and one has a list', () => {
  expect(withAnswers.length).toBeGreaterThan(0);
  expect(withLists.length).toBeGreaterThan(0);
});

for (const study of withAnswers) {
  test(`/${study.path} sets its model answers off at the full text width, and keeps their edge in forced colors`, async ({ page }) => {
    const inState = async (state: FitState, label: string) => {
      await openAt(page, study.path, state);
      const found = await page.evaluate(quotes);
      expect.soft(found.length, `${label}: model answers found`).toBeGreaterThan(0);
      for (const quote of found) expect.soft(quote, `${label}: a model answer keeps its inset, space and edge`).toEqual({ inset: [0, 0], spare: [0, 0], edge: 'solid 4px', edgeSeen: true });
      expect.soft(await page.evaluate(sidewaysScroll), `${label}: no sideways page scroll`).toBe(0);
      await expectNoViolations(page, '.study-body', label, expect.soft);
    };
    const inForcedColors = async (label: string) => {
      await page.emulateMedia({ forcedColors: 'active' });
      await openAt(page, study.path, { width: 1280, text: 100 });
      expect.soft(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), `${label}: active`).toBe(true);
      const found = await page.evaluate(quotes);
      expect.soft(found.length, `${label}: model answers found`).toBeGreaterThan(0);
      for (const quote of found) expect.soft(quote, `${label}: a model answer keeps its edge`).toMatchObject({ edge: 'solid 4px', edgeSeen: true });
    };
    await eachStep(page, [...stateSteps(states, inState), ['forced colors', inForcedColors]]);
  });
}

test('a list whose items hold paragraphs and code keeps the same space between items, and less between the parts of one', async ({ page }) => {
  await page.goto(withAnswers[0].path);
  const gaps = await page.evaluate(() => {
    const gap = (part: Element) => Math.round(part.getBoundingClientRect().top - part.previousElementSibling!.getBoundingClientRect().bottom);
    return [...document.querySelectorAll('.study-body, .study-body > blockquote')].slice(0, 2).map((holder) => {
      holder.insertAdjacentHTML('beforeend', '<ol><li><p>One.</p></li><li><p>Two.</p><pre class="astro-code"><code><span class="line">npx playwright test</span></code></pre><p>Then this.</p></li><li><p>Three.</p></li><li><p>Four.</p><pre class="astro-code"><code><span class="line">exit</span></code></pre></li><li><p>Five.</p></li></ol>');
      const list = holder.lastElementChild!;
      return { items: [...list.querySelectorAll('li + li')].map(gap), parts: [...list.querySelectorAll('li > * + *')].map(gap) };
    });
  });
  expect(gaps).toEqual([{ items: [8, 8, 8, 8], parts: [4, 4, 4] }, { items: [8, 8, 8, 8], parts: [4, 4, 4] }]);
});

test('in forced colors only the current module and page have a bar in the module list', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(withAnswers[0].path);
  const bars = async () => (await page.locator('.study-nav-group > summary, .study-nav-links a, .study-nav-soon').evaluateAll((elements) => elements.map((element) => {
    const { borderInlineStartWidth, borderInlineStartColor, color } = getComputedStyle(element);
    return { name: element.textContent!.trim(), current: element.hasAttribute('aria-current'), bar: borderInlineStartWidth !== '0px', seen: borderInlineStartColor === color, shown: element.checkVisibility() };
  }))).filter(({ bar, current }) => bar || current);
  const open = await bars();
  expect(open, 'the module and the page').toHaveLength(2);
  for (const row of open) expect(row).toMatchObject({ bar: true, current: true, seen: true, shown: true });
  // Closed, the stage they are in has the only bar there is to see.
  const stage = page.locator('.study-nav-group[open] > summary');
  const name = (await stage.textContent())!.trim();
  await stage.click();
  expect((await bars()).filter(({ shown }) => shown)).toEqual([{ name, current: false, bar: true, seen: true, shown: true }]);
});

/**
 * Words of two letters or more that run over two lines, outside figures and code boxes, which have their
 * own rules. A word wider than the whole column has to break, so it is left out.
 */
const brokenWords = (part: string) => {
  const found: string[] = [];
  const column = document.querySelector('.title-copy')!.clientWidth;
  const walker = document.createTreeWalker(document.querySelector(part)!, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement!.closest('figure, pre')) continue;
    for (const { 0: word, index } of node.textContent!.matchAll(/\p{L}{2,}/gu)) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      const lines = [...range.getClientRects()];
      if (new Set(lines.map(({ top }) => Math.round(top))).size > 1 && lines.reduce((sum, { width }) => sum + width, 0) <= column) found.push(word);
    }
  }
  return found;
};

type Soft = (value: unknown, what: string) => ReturnType<typeof expect.soft>;

/** Words of a pager whose link breaks, or that do not take the whole row. */
async function pagerProblems(page: Page) {
  const found = await page.locator('.study-pager').evaluate((pager) => {
    // Previous, and Next or Finish with any optional extended lessons under it.
    const boxes = [...pager.querySelectorAll(':scope > :is(.previous, .next)')].map((part) => part.getBoundingClientRect());
    return { room: pager.clientWidth, widths: boxes.map(({ width }) => Math.round(width)), overlap: boxes.length > 1 && boxes[0].bottom > boxes[1].top };
  });
  const problems: string[] = [];
  if (!found.widths.every((width) => width === found.room)) problems.push(`links ${found.widths.join(', ')}px wide in a row of ${found.room}px`);
  if (found.overlap) problems.push('the links overlap');
  return [...problems, ...(await page.evaluate(brokenWords, '.study-pager')).map((word) => `"${word}" runs over two lines`)];
}

const codeBlocks = () => ({
  text: [...document.querySelectorAll<HTMLElement>('.study-body pre')].map((block) => ({ scrolls: block.scrollWidth > block.clientWidth, stop: block.tabIndex >= 0 })),
  example: [...document.querySelectorAll<HTMLElement>('.study-examples pre')].map((block) => ({ stop: block.tabIndex === 0, named: block.getAttribute('role') === 'region' && Boolean(block.getAttribute('aria-label')) })),
});
/** Whether a page has a code block in its text or an example. study-body-html.test.ts plants one. */
const hasCode = ({ body, frontmatter }: (typeof pages)[number]) => /^ *```(?!diagram)\w/m.test(body) || Array.isArray(frontmatter.examples);

/** A code block in the text never scrolls and is no focus stop; one in an example has a role and a name. */
async function codeBlockProblems(page: Page, soft: Soft) {
  const { text, example } = await page.evaluate(codeBlocks);
  soft(text.length + example.length, 'code blocks').toBeGreaterThan(0);
  for (const block of text) soft(block, 'a code block in the text').toEqual({ scrolls: false, stop: false });
  for (const block of example) soft(block, 'a code block in an example').toEqual({ stop: true, named: true });
}

/** The distinct spaces between the items of the lists in the text. */
const listGaps = () => [...new Set([...document.querySelectorAll('.study-body > :is(ul, ol) > li + li, .study-body > blockquote > :is(ul, ol) > li + li')]
  .map((item) => Math.round(item.getBoundingClientRect().top - item.previousElementSibling!.getBoundingClientRect().bottom)))];

for (const path of ['study/', ...new Set(pages.map(({ folder }) => `study/${folder}/`)), ...pages.map((study) => study.path)]) {
  const study = pages.find((each) => each.path === path);
  // The checks of the parts of a page run in the same loads, before the module list opens: none of them reads
  // the read marks or the list.
  test(`/${path} fits at 320px with 200% text, module list open and every page read, keeps the words of its pager, its lists and its code blocks, and breaks no word at normal size`, async ({ page }) => {
    const read = encodeStudy(Object.fromEntries(pages.map(({ id }) => [id, '2026-11-01'])));
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [studyKey, read]);
    const large: FitState = { width: 320, text: 200 };
    const normal: FitState[] = [{ width: 1280, text: 100, height: 480 }, { width: 320, text: 100, height: 480 }];
    await eachState(page, [large, ...normal], async (state, label) => {
      const soft = (value: unknown, what: string) => expect.soft(value, `${label}: ${what}`);
      await openAt(page, path, state);
      const modules = await page.locator('details[data-study-nav]').count();
      if (study && hasCode(study) && (state === large || state.width === 1280)) await codeBlockProblems(page, soft);
      if (state === large) {
        if (study) soft(await pagerProblems(page), 'the pager keeps its words whole').toEqual([]);
        if (modules) await openModules(page);
        soft(await page.evaluate(sidewaysScroll), 'no sideways page scroll').toBe(0);
        return;
      }
      if (study && state.width === 1280 && withLists.includes(study)) soft(await page.evaluate(listGaps), 'the space between list items').toEqual([8]);
      if (modules) {
        await openList(page);
        // Stages are opened by hand at 320px in study.spec.ts and at 1280px in study-nav.spec.ts.
        await showStages(page);
      }
      soft(await page.evaluate(brokenWords, 'main'), 'no word over two lines').toEqual([]);
    });
  });
}

test('a lesson row on a module page keeps the number beside its text at normal size and gives the text the row width with 200% text', async ({ page }) => {
  const folder = withLists[0].folder;
  const card = () => page.locator('.study-lesson-row').first().evaluate((element) => {
    const copy = element.querySelector('.study-lesson-copy')!.getBoundingClientRect();
    const number = element.querySelector('.study-lesson-number')!.getBoundingClientRect();
    const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(element);
    return { beside: number.right <= copy.left, share: copy.width / (element.clientWidth - parseFloat(paddingInlineStart) - parseFloat(paddingInlineEnd)) };
  });
  await openAt(page, `study/${folder}/`, { width: 320, text: 100 });
  expect((await card()).beside).toBe(true);
  await openAt(page, `study/${folder}/`, { width: 320, text: 200 });
  const large = await card();
  expect(large.beside).toBe(false);
  expect(large.share).toBeGreaterThan(0.99);
});

test('a long unbreakable example title or breadcrumb breaks instead of widening the page', async ({ page }) => {
  const example = pages.find(({ frontmatter }) => Array.isArray(frontmatter.examples) && (frontmatter.examples as Array<{ title?: string }>).some(({ title }) => title))!;
  const places = ['.question-example-heading strong', '.breadcrumb [aria-current="page"]'];
  for (const state of [{ width: 320, text: 200 }, { width: 320, text: 100 }, { width: 1280, text: 100 }] as FitState[]) {
    for (const place of places) {
      await openAt(page, example.path, state);
      await page.locator(place).first().evaluate((element) => { element.textContent = 'playwright.authenticated.config.ts'.repeat(8); });
      expect(await page.evaluate(sidewaysScroll), `${place} at ${stateLabel(state)}`).toBe(0);
      // The words run to the end of the box, and nothing of them is cut off.
      const cut = await page.locator(place).first().evaluate((element) => element.getBoundingClientRect().right - element.closest('figure, nav')!.getBoundingClientRect().right);
      expect(cut, `${place} at ${stateLabel(state)}`).toBeLessThanOrEqual(0.5);
    }
  }
});

test('in forced colors the pressed example language is drawn in the selected colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('study/framework-design/parameterised-tests/');
  const language = page.getByRole('group', { name: 'Example language' }).first().getByRole('button');
  await expect(language.first()).toBeVisible();
  const buttons = await language.evaluateAll((elements) => elements.map((element) => {
    const { backgroundColor, color, forcedColorAdjust } = getComputedStyle(element);
    return { pressed: element.getAttribute('aria-pressed') === 'true', backgroundColor, color, forcedColorAdjust };
  }));
  const pressed = buttons.filter((button) => button.pressed);
  expect(pressed).toHaveLength(1);
  expect(buttons.length).toBeGreaterThan(1);
  for (const other of buttons.filter((button) => !button.pressed)) expect(pressed[0].backgroundColor).not.toBe(other.backgroundColor);
  expect(pressed[0].color).not.toBe(pressed[0].backgroundColor);
  // Otherwise the browser draws a Canvas backplate behind the text, in the same white as HighlightText.
  expect(pressed[0].forcedColorAdjust).toBe('none');
});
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

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { figures, states } from '../fixtures/timeline-blocks/figures';
import { drawingProblems } from '../support/diagram-drawing';
import { expectNoViolations, figureOverflow, fitStates, sidewaysScroll, stateLabel, withScrollbars } from '../support/diagrams';
import { fixtureSite } from '../support/fixture-site';
import { root } from '../support/problems';

// Timeline and blocks figures that no Study page has yet: a moment at the end of the scale, states over
// three rows with the strong one first, ticks that are words, the arrow between boxes in one row, four steps
// that share a mark, and reports of three lines.

const test = fixtureSite('timeline-blocks');
test.use(withScrollbars);

// One worker builds the fixture once and runs these in order.
test.describe.configure({ mode: 'default' });

const figureOf = (page: Page, id: string) => page.locator(`figure[data-diagram]:has(> #dg-${id})`);
const tidy = (texts: string[]) => texts.map((text) => text.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim());

/** Drawing problems of every fixture figure. */
async function allProblems(page: Page) {
  const found: string[] = [];
  for (const figure of figures) found.push(...(await drawingProblems(page, figure)).map((problem) => `${figure.id}: ${problem}`));
  return found;
}

for (const state of fitStates) {
  test(`every figure fits and is drawn as its data says at ${stateLabel(state)}`, async ({ page, open }) => {
    await open(state.width, state);
    await expect(page.locator('figure[data-diagram]')).toHaveCount(figures.length);
    // At the default text size words keep inside their boxes; larger text may use the card padding, up to the edge.
    if (state.text === 100) expect(await page.evaluate(sidewaysScroll), 'no sideways page scroll').toBe(0);
    expect(await page.evaluate(figureOverflow, state.text === 100), 'nothing crosses the card edge').toEqual([]);
    expect(await allProblems(page)).toEqual([]);
    if (!state.spacing) await expectNoViolations(page, 'main', stateLabel(state));
  });
}

test('a moment at the end of the scale is said as the end of the bar that reaches it', async ({ page, open }) => {
  await open(1280);
  const rows = figureOf(page, 'match').getByRole('listitem');
  expect(tidy(await rows.allTextContents())).toEqual(['One read, starts and ends before Match, Too early', 'Repeated reads, starts before Match, ends at Match']);
});

test('a timeline with states says its states in order and what each row reads', async ({ page, open }) => {
  for (const text of [100, 200] as const) {
    await open(320, { text });
    const figure = figureOf(page, 'states');
    await expect(figure.getByRole('list', { name: 'Page text', exact: true }).getByRole('listitem')).toHaveText(['Empty', 'Loading', 'Ready']);
    // Each row's words once, whether the bar shows them or a screen reader hears them in its place.
    const rows = figure.getByRole('list', { name: states.title, exact: true }).getByRole('listitem');
    expect(await rows.evaluateAll((items) => items.map((item) => [...item.querySelectorAll('.dg-read > *')]
      .filter((part) => getComputedStyle(part).display !== 'none').map((part) => part.textContent)))).toEqual([['Reads until Ready shows'], ['Pauses, then reads once'], [text === 100 ? 'Reads once.' : 'Reads once']]);
  }
});

test('the arrow row says each link once and draws its arrows for the eye only', async ({ page, open }) => {
  for (const width of [1280, 320]) {
    await open(width);
    const figure = figureOf(page, 'pipeline');
    expect(tidy(await figure.locator('.dg-box-title').allTextContents()))
      .toEqual(['Build, hands over to Test', 'Test, hands over to Deploy', 'Deploy, writes to Log', 'Log']);
    const arrows = figure.getByText(/[→↓]/).filter({ visible: true });
    await expect(arrows).toHaveText(['→', '→', '↓']);
    expect(await arrows.evaluateAll((elements) => elements.every((element) => element.closest('[aria-hidden="true"]')))).toBe(true);
    await expect(figure.getByRole('list').first().getByRole('listitem').filter({ has: page.locator('.dg-box-title') })).toHaveCount(3);
  }
});

test('four steps draw their mark once each, and leave the same digit in a longer number alone', async ({ page, open }) => {
  await open(1280);
  const marks = figureOf(page, 'chain').locator('.dg-chain-mark');
  await expect(marks).toHaveText(['7', '7', '7', '7']);
  await expect(figureOf(page, 'chain').getByText('Amount: 70', { exact: true })).toBeVisible();
});

test('with 200% text on a phone, an arrow between stacked boxes points down', async ({ page, open }) => {
  await open(320);
  const arrows = figureOf(page, 'pipeline').getByText(/[→↓]/).filter({ visible: true });
  await expect(arrows).toHaveText(['→', '→', '↓']);
  await open(320, { text: 200 });
  // The same character as the arrow down to the log, so both come from one font.
  await expect(arrows).toHaveText(['↓', '↓', '↓']);
  expect(await arrows.evaluateAll((elements) => elements.map((element) => getComputedStyle(element).transform))).toEqual(['none', 'none', 'none']);
});

test('the checks report planted faults', async ({ page, open }) => {
  for (const [width, text, css, message] of [
    [1280, 100, '.dg-arrow-across { translate: 0 300px; }', 'pipeline: no arrow runs from "Build" to "Test"'],
    [1280, 100, '.dg-arrow-across { display: none; }', 'pipeline: no arrow runs from "Build" to "Test"'],
    [320, 200, '.dg-time-grid[data-words] > .dg-time-head { grid-row: 2 !important; }', 'stages: tick 2 shares a line with tick 1'],
    [320, 200, '.dg-time-grid[data-words] > .dg-time-head { justify-self: center !important; }', 'stages: tick 2 is not over its column'],
    [320, 200, '.dg-time-grid[data-words] > .dg-time-head { white-space: normal !important; inline-size: 1em; overflow-wrap: anywhere; }', 'stages: tick 2 breaks over two lines'],
    [320, 150, '.dg-time-grid[data-words] > .dg-time-head:last-child { grid-row: 3; }', 'stages: tick 3 is not on the line of tick 2'],
    [320, 200, '.dg-arrow-across > :first-child { display: inline !important; } .dg-arrow-across > :last-child { display: none !important; }', 'pipeline: the arrow from "Build" points the wrong way'],
    [1280, 100, '.dg-chain-mark { background: none !important; color: inherit !important; }', 'chain: the mark of "Create" is not a filled box'],
    [320, 200, '.dg-chain-body { padding: 0 !important; translate: 1rem; }', 'chain: the body of "Create" is in the wrong place'],
    [320, 200, '.dg-report-result { justify-self: end; }', 'runs: Failed is not at the end of "shows the total after a late reply"'],
    [360, 100, '.dg-report > li { margin-block-start: 6px !important; }', 'runs: "signs out" is not 2px under the line before'],
  ] as const) {
    await open(width, { text });
    expect(await allProblems(page)).toEqual([]);
    await page.addStyleTag({ content: css });
    expect((await allProblems(page)).join('\n'), css).toContain(message);
  }
});

test('the fixture page checks its figures with the schema the site uses', () => {
  expect(readFileSync(join(root, 'tests', 'fixtures', 'timeline-blocks', 'src', 'pages', 'index.astro'), 'utf8'))
    .toContain('diagramSchema.array().parse(figures)');
});
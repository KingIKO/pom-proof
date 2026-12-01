import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { figures, match, stages, states } from '../fixtures/timeline-blocks/figures';
import { drawingProblems } from '../support/diagram-drawing';
import { blocksTree, expectEveryTextMissed, figureTree, list, type Tree } from '../support/diagram-spoken';
import { eachState, expectNoViolations, figureOverflow, fitStates, sidewaysScroll, stateGroups, withScrollbars } from '../support/diagrams';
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

/** What a screen reader gets from a timeline, under its caption: a bar's words come from its place, so they are written out here. */
const spoken: Record<string, (stop: string) => Tree> = {
  [match.id]: () => [
    { text: 'Match' },
    // A moment at the end of the scale is said as the end of the bar that reaches it.
    list(['One read , starts and ends before Match , Too early', 'Repeated reads , starts before Match, ends at Match'], match.title),
  ],
  // Only where the rows stack do the words of the short bar show, without their full stop.
  [states.id]: (stop) => [
    { text: 'Page text' },
    list(['Empty', 'Loading', 'Ready'], 'Page text'),
    list(['Repeated reads Reads until Ready shows Match, passes', 'Wait, then read Pauses, then reads once Match, passes', `One read Reads once${stop} No match, fails`], states.title),
  ],
  [stages.id]: () => [list(['Short suite , Stage PR only', 'Long suite , Stage Main only', 'Live suite , Stage Live only'], stages.title)],
};
const treeOf = (figure: typeof figures[number], stop = '.') =>
  ('lanes' in figure ? figureTree(figure, spoken[figure.id](stop)) : blocksTree(figure));

/** Drawing problems of every fixture figure. */
async function allProblems(page: Page) {
  const found: string[] = [];
  for (const figure of figures) found.push(...(await drawingProblems(page, figure)).map((problem) => `${figure.id}: ${problem}`));
  return found;
}

for (const { name, states } of stateGroups(fitStates)) {
  test(`every figure fits and is drawn as its data says ${name}`, async ({ page, open }) => {
    await eachState(page, states, async (state, label) => {
      const soft = (value: unknown, what: string) => expect.soft(value, `${label}: ${what}`);
      await open(state.width, state);
      await expect(page.locator('figure[data-diagram]'), `${label}: every figure shows`).toHaveCount(figures.length);
      // At the default text size words keep inside their boxes; larger text may use the card padding, up to the edge.
      if (state.text === 100) soft(await page.evaluate(sidewaysScroll), 'no sideways page scroll').toBe(0);
      soft(await page.evaluate(figureOverflow, state.text === 100), 'nothing crosses the card edge').toEqual([]);
      soft(await allProblems(page), 'each figure is drawn as its data says').toEqual([]);
      if (!state.spacing) await expectNoViolations(page, 'main', label, expect.soft);
    });
  });
}

test('a screen reader gets all of every figure once, and the check misses every text that is hidden from it', async ({ page, open }) => {
  for (const [width, text] of [[1280, 100], [320, 100], [320, 200]] as const) {
    await open(width, { text });
    for (const figure of figures) await expect(figureOf(page, figure.id), figure.id).toMatchAriaSnapshot(treeOf(figure, width === 320 && text === 200 ? '' : '.'));
  }
  await open(1280);
  for (const figure of figures) await expectEveryTextMissed(figureOf(page, figure.id), treeOf(figure));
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
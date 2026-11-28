import { expect, type Page } from '@playwright/test';
import { doubles, risk } from '../fixtures/diagrams/matrices';
import { drawingProblems } from '../support/diagram-drawing';
import { expectNoViolations, figureOverflow, fitStates, overlappingHeads, sidewaysScroll, stateLabel, withScrollbars, type FitState } from '../support/diagrams';
import { fixtureSite } from '../support/fixture-site';

// The matrix kind (diagram spec, Matrix and Yes/no matrix) on a fixture page that shows a risk matrix and
// an answers matrix together. The risk matrix is the one on the Risk-based testing page.

const test = fixtureSite('diagrams');
test.use(withScrollbars);

// One worker builds the fixture once and runs these in order.
test.describe.configure({ mode: 'default' });

const figureOf = (page: Page, id: string) => page.locator(`figure[data-diagram="matrix"]:has(> #dg-${id})`);
const tidy = (texts: string[]) => texts.map((text) => text.replace(/\s+/g, ' ').trim());

/** The figures whose box scrolls sideways. */
const scrolled = () => [...document.querySelectorAll('.dg-scroll')].filter((box) => box.scrollWidth > box.clientWidth)
  .map((box) => box.closest('figure')!.querySelector('figcaption')!.id.replace('dg-', ''));

/** The matrices that may scroll in their own box: the risk matrix at 320px with the overrides, and both with enlarged text on a phone (spec, narrow layouts). */
const mayScroll = ({ width, text, spacing }: FitState) => {
  if (width > 360) return [];
  return text > 100 ? ['risk', 'doubles'] : spacing && width === 320 ? ['risk'] : [];
};

for (const width of [1280, 360, 320]) {
  test(`the levels matrix is one table with its axes, levels and placed items at ${width}px`, async ({ page, open }) => {
    await open(width);
    const figure = figureOf(page, 'risk');
    const table = figure.getByRole('table');
    await expect(table).toHaveCount(1);
    await expect(figure.getByRole('table', { name: risk.title, exact: true })).toBeVisible();
    await expect(figure.locator('[role="img"], svg, img')).toHaveCount(0);
    // Each axis name heads its own heads, so the line of column names holds column names only.
    await expect(table.getByRole('columnheader')).toHaveText([risk.columnAxis, ...risk.columns]);
    await expect(table.getByRole('rowheader')).toHaveText([risk.rowAxis, ...risk.entries.map(({ head }) => head)]);
    await expect(table.locator('th[scope="colgroup"]')).toHaveText(risk.columnAxis);
    await expect(table.locator('th[scope="rowgroup"]')).toHaveText(risk.rowAxis);
    expect(await table.locator('th[scope="rowgroup"]').evaluate((head: HTMLTableCellElement) => head.rowSpan)).toBe(risk.entries.length);
    expect(await table.locator('thead td').evaluateAll((cells) => cells.map((cell) => [(cell as HTMLTableCellElement).colSpan, cell.textContent]))).toEqual([[2, ''], [2, '']]);
    for (const { head, cells } of risk.entries) {
      const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: head, exact: true }) });
      expect(tidy(await row.getByRole('cell').allInnerTexts()), head).toEqual(cells.map((word, index) =>
        [word, ...risk.placed.filter((item) => item.row === head && item.column === risk.columns[index]).map(({ label }) => label)].join(' ')));
      // Every cell writes its level, and High is bold, so shading carries nothing alone.
      expect(await row.locator('.dg-level').evaluateAll((words) => words.map((word) => [word.textContent, Number(getComputedStyle(word).fontWeight) >= 700])), head)
        .toEqual(cells.map((word) => [word, word === 'High']));
    }
  });

  test(`the answers matrix is read once at ${width}px, every answer with its item and question`, async ({ page, open }) => {
    await open(width);
    const figure = figureOf(page, 'doubles');
    const table = figure.getByRole('table', { name: doubles.title, exact: true });
    await expect(table).toHaveCount(1);
    await expect(figure.getByRole('table')).toHaveCount(1);
    await expect(figure.locator('[role="img"], svg, img')).toHaveCount(0);
    const items = doubles.entries.map(({ head }) => head);
    // Each item and question heads the table once, whichever way it is turned.
    const heads = await table.locator('th').evaluateAll((list) => list.map((head) => [head.getAttribute('scope'), head.textContent!.trim()]));
    expect(heads).toEqual(width === 1280
      ? [...doubles.columns.map((text) => ['col', text]), ...items.map((text) => ['row', text])]
      : [...items.map((text) => ['col', text]), ...doubles.columns.map((text) => ['rowgroup', text])]);
    const answers = await table.evaluate((element, turned) => [...element.querySelectorAll('tbody td')].map((cell) => {
      const row = cell.parentElement as HTMLTableRowElement;
      const named = turned
        ? cell.getAttribute('headers')!.split(' ').map((id) => {
          const head = document.getElementById(id);
          return head?.closest('table') === element && head.tagName === 'TH' ? head.textContent!.trim() : `missing ${id}`;
        })
        : [row.querySelector('th[scope="row"]')!.textContent!.trim(), element.querySelectorAll('thead th')[(cell as HTMLTableCellElement).cellIndex - 1].textContent!.trim()];
      return `${named.join(', ')}: ${cell.textContent!.trim()}`;
    }), width !== 1280);
    expect(answers.sort()).toEqual(doubles.entries.flatMap(({ head, cells }) => cells.map((word, index) => `${head}, ${doubles.columns[index]}: ${word}`)).sort());
    // Every cell writes its answer, and only Yes is bold.
    expect((await table.locator('tbody td').evaluateAll((cells) => cells.map((cell) => [cell.textContent!.trim(), Number(getComputedStyle(cell).fontWeight) >= 700])))
      .filter(([word, bold]) => !word || bold !== (word === 'Yes'))).toEqual([]);
  });
}

for (const state of fitStates) {
  test(`both matrices fit at ${stateLabel(state)}`, async ({ page, open }) => {
    await open(state.width, state);
    const plain = state.text === 100 && !state.spacing;
    if (state.text === 100) expect(await page.evaluate(sidewaysScroll), 'no sideways page scroll').toBe(0);
    // At the default text size nothing may even use the card padding; larger text may, up to the edge.
    expect(await page.evaluate(figureOverflow, plain), 'nothing crosses the card edge').toEqual([]);
    expect(await page.evaluate(overlappingHeads)).toEqual([]);
    expect(await drawingProblems(page, risk)).toEqual([]);
    expect(await page.evaluate(scrolled), 'boxes that scroll').toEqual(mayScroll(state));
    if (!state.spacing) await expectNoViolations(page, 'main', stateLabel(state));
    for (const id of mayScroll(state)) {
      const box = figureOf(page, id).getByRole('group');
      await expect(box).toHaveCount(1);
      await box.focus();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => box.evaluate((element) => element.scrollLeft), `a keyboard scrolls ${id}`).toBeGreaterThan(0);
    }
  });
}

test('the fit and overlap checks report planted faults', async ({ page, open }) => {
  await open(320);
  expect(await page.evaluate(figureOverflow, true)).toEqual([]);
  await page.addStyleTag({ content: '.dg-matrix td { min-inline-size: 9rem; }' });
  // Every cell past the edge, and none of the rows, the table and the box around them.
  const found = await page.evaluate(figureOverflow, true);
  expect(found.join('\n')).toMatch(/^span\.dg-level "High" passes the card edge by [\d.]+px$/m);
  expect(found.filter((problem) => /^(?:tr|tbody|table|div|figure)\b/.test(problem))).toEqual([]);
  await open(320);
  expect(await page.evaluate(overlappingHeads)).toEqual([]);
  await page.addStyleTag({ content: '.dg-axis-side > span { left: 40px !important; }' });
  expect((await page.evaluate(overlappingHeads)).join('\n')).toContain('"Likelihood" overlaps "Medium"');
});

for (const [name, width, css, message] of [
  // What the build's minifier makes of a `translate` before a `transform`: the name loses half its own size.
  ['that loses its centring', 1280, '.dg-axis-side > span { transform: rotate(180deg) !important; }', /the side name stands \d+px off the middle of its rows[\s\S]*the side name stands \d+px off the middle of its column/],
  ['that reads top to bottom', 1280, '.dg-axis-side > span { transform: translate(-50%, -50%) !important; }', /the side name does not read bottom to top/],
  ['that is not turned', 1280, '.dg-axis-side > span { writing-mode: horizontal-tb !important; }', /the side name does not read bottom to top/],
  ['in flow, which widens its column', 360, '.dg-axis-side > span { position: static !important; transform: none !important; }', /the column of the side name is [\d.]+rem wide/],
  ['in a column of the desktop width on a phone', 360, '.dg-matrix-axis { inline-size: 1.75rem !important; }', /the column of the side name is 1\.75rem wide/],
  ['longer than its rows', 1280, '.dg-axis-side > span { letter-spacing: 2rem !important; }', /the side name is longer than its rows/],
] as const) {
  test(`the drawing check reports a side name ${name}`, async ({ page, open }) => {
    await open(width);
    expect(await drawingProblems(page, risk)).toEqual([]);
    await page.addStyleTag({ content: css });
    expect((await drawingProblems(page, risk)).join('\n')).toMatch(message);
  });
}

test('a question stays in view while its answers scroll', async ({ page, open }) => {
  await open(360, { text: 200 });
  const box = figureOf(page, 'doubles').getByRole('group');
  const room = await box.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(room, 'the table is wider than its box').toBeGreaterThan(20);
  for (const left of [0, Math.round(room / 2), room]) {
    expect(await box.evaluate((element, to) => {
      element.scrollLeft = to;
      const view = element.getBoundingClientRect();
      return [...element.querySelectorAll('.dg-question')].map((question) => {
        const { left: start, right: end, width } = question.getBoundingClientRect();
        return width > 0 && start >= view.left - 0.5 && end <= view.right + 0.5;
      });
    }, left), `scrolled ${left}px`).toEqual(doubles.columns.map(() => true));
  }
  // The plant: without the sticky position the questions scroll away with their answers.
  await page.addStyleTag({ content: '.dg-question { position: static !important; }' });
  expect(await box.evaluate((element) => element.querySelector('.dg-question')!.getBoundingClientRect().left - element.getBoundingClientRect().left)).toBeLessThan(-10);
});

test('a screen reader would meet the answers twice if both renderings showed', async ({ page, open }) => {
  await open(1280);
  const tables = figureOf(page, 'doubles').getByRole('table');
  await expect(tables).toHaveCount(1);
  await page.addStyleTag({ content: '.dg-matrix-narrow { display: block !important; }' });
  await expect(tables).toHaveCount(2);
});

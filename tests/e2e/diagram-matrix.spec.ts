import { expect, test, type Page } from '@playwright/test';
import { drawingProblems, type ExamplesData, type MatrixData } from '../support/diagram-drawing';
import { figureOverflow, openAt, overlappingHeads, withScrollbars, type FitState } from '../support/diagrams';
import { discoverStudyPages } from '../support/study';

// The matrix kind on its Study pages (diagram spec, Matrix, Yes/no matrix and Second batch): what a screen reader gets,
// and that the checks report planted faults. study.spec.ts checks placement and caption for every kind,
// and study-diagrams.spec.ts checks fit, drawing and which tables scroll in their own box.

test.use(withScrollbars);

const matrices = discoverStudyPages().flatMap(({ path, frontmatter }) =>
  (Array.isArray(frontmatter.diagrams) ? frontmatter.diagrams as MatrixData[] : []).filter(({ type }) => type === 'matrix').map((matrix) => ({ path, matrix })));
const onLevels = matrices.find(({ matrix }) => matrix.kind === 'levels')!;
// Named, because the test that scrolls its answers needs a table too wide for a phone.
const onAnswers = matrices.find(({ matrix }) => matrix.id === 'double-roles')!;
const [risk, doubles] = [onLevels.matrix, onAnswers.matrix];
const onExamples = matrices.find(({ matrix }) => matrix.kind === 'examples')!;
const severity = onExamples.matrix as unknown as ExamplesData;

const openLevels = (page: Page, state: Partial<FitState>) => openAt(page, onLevels.path, { width: 1280, text: 100, ...state });
const openAnswers = (page: Page, state: Partial<FitState>) => openAt(page, onAnswers.path, { width: 1280, text: 100, ...state });
const openExamples = (page: Page, state: Partial<FitState>) => openAt(page, onExamples.path, { width: 1280, text: 100, ...state });
const figureOf = (page: Page, { id }: { id: string }) => page.locator(`figure[data-diagram="matrix"]:has(> #dg-${id})`);
const tidy = (texts: string[]) => texts.map((text) => text.replace(/\s+/g, ' ').trim());

for (const width of [1280, 360, 320]) {
  test(`the levels matrix is one table with its axes, levels and placed items at ${width}px`, async ({ page }) => {
    await openLevels(page, { width });
    const figure = figureOf(page, risk);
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

  test(`the examples matrix is one table, every example with its row and column at ${width}px`, async ({ page }) => {
    await openExamples(page, { width });
    const figure = figureOf(page, severity);
    const table = figure.getByRole('table', { name: severity.title, exact: true });
    await expect(table).toHaveCount(1);
    await expect(figure.locator('[role="img"], svg, img')).toHaveCount(0);
    await expect(table.getByRole('columnheader')).toHaveText([severity.columnAxis, ...severity.columns]);
    await expect(table.getByRole('rowheader')).toHaveText([severity.rowAxis, ...severity.entries.map(({ head }) => head)]);
    for (const { head, cells } of severity.entries) {
      const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: head, exact: true }) });
      expect(tidy(await row.getByRole('cell').allInnerTexts()), head).toEqual(cells.map(({ name, words }) => `${name} ${words}`));
    }
  });

  test(`the answers matrix is read once at ${width}px, every answer with its item and question`, async ({ page }) => {
    await openAnswers(page, { width });
    const figure = figureOf(page, doubles);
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

test('the fit and overlap checks report planted faults', async ({ page }) => {
  await openLevels(page, { width: 320 });
  expect(await page.evaluate(figureOverflow, true)).toEqual([]);
  await page.addStyleTag({ content: '.dg-matrix td { min-inline-size: 9rem; }' });
  // Every cell past the edge, and none of the rows, the table and the box around them.
  const found = await page.evaluate(figureOverflow, true);
  expect(found.join('\n')).toMatch(/^span\.dg-level "High" passes the card edge by [\d.]+px$/m);
  expect(found.filter((problem) => /^(?:tr|tbody|table|div|figure)\b/.test(problem))).toEqual([]);
  await openLevels(page, { width: 320 });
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
  test(`the drawing check reports a side name ${name}`, async ({ page }) => {
    await openLevels(page, { width });
    expect(await drawingProblems(page, risk)).toEqual([]);
    await page.addStyleTag({ content: css });
    expect((await drawingProblems(page, risk)).join('\n')).toMatch(message);
  });
}

for (const [name, width, css, message] of [
  ['with a strong cell told apart by nothing but its fill', 1280, '.dg-example { font-weight: 500 !important; }', /"Annual export fails" has the wrong weight/],
  ['with a strong cell told apart by nothing but its weight', 1280, '.dg-matrix td { background: var(--dg-low) !important; }', /"Annual export fails" has the wrong fill/],
  ['with a name beside its words', 1280, '.dg-example { display: inline !important; }', /the words of "Typo on a help page" are not under it/],
  ['with low cells', 1280, '.dg-matrix tbody td { block-size: 2rem !important; padding-block: 0 !important; }', /the cell of "Typo on a help page" is \d+px tall/],
  ['with uneven columns on a phone', 360, '.dg-matrix tbody td { inline-size: auto !important; } .dg-matrix tbody td:last-child { padding-inline-end: 40px !important; }', /the two columns have different widths/],
  ['with the wide gaps on a phone', 360, '.dg-matrix { border-spacing: 6px !important; }', /"Booking missing after reload" is not 2px from its neighbours/],
  ['with a side name that is not turned', 1280, '.dg-axis-side > span { writing-mode: horizontal-tb !important; }', /the side name does not read bottom to top/],
] as const) {
  test(`the drawing check reports an examples matrix ${name}`, async ({ page }) => {
    await openExamples(page, { width });
    expect(await drawingProblems(page, severity)).toEqual([]);
    await page.addStyleTag({ content: css });
    expect((await drawingProblems(page, severity)).join('\n')).toMatch(message);
  });
}

test('the drawing check reports an example the page does not draw', async ({ page }) => {
  await openExamples(page, {});
  const changed = structuredClone(severity);
  changed.entries[1].cells[0].strong = true;
  changed.entries[0].cells[1].words = 'Fix it today';
  expect((await drawingProblems(page, changed)).join('\n'))
    .toMatch(/the cell of "Booking missing after reload" holds "Booking missing after reload" and "Fix before the calendar goes live"[\s\S]*"Typo on a help page" has the wrong fill/);
});

test('a question stays in view while its answers scroll', async ({ page }) => {
  await openAnswers(page, { width: 360, text: 200 });
  const box = figureOf(page, doubles).getByRole('group');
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

test('a screen reader would meet the answers twice if both renderings showed', async ({ page }) => {
  await openAnswers(page, {});
  const tables = figureOf(page, doubles).getByRole('table');
  await expect(tables).toHaveCount(1);
  await page.addStyleTag({ content: '.dg-matrix-narrow { display: block !important; }' });
  await expect(tables).toHaveCount(2);
});

import { expect, test, type Page } from '@playwright/test';
import { drawingProblems, type FigureData, type MatrixData } from '../support/diagram-drawing';
import { eachState, expectNoViolations, figureOverflow, fitStates, openAt, overlappingHeads, sidewaysScroll, stateGroups, stateLabel, tightestWide, withScrollbars, type FitState } from '../support/diagrams';
import { discoverStudyPages } from '../support/study';

// How Study concept diagrams of every kind fit their card and draw their data, in one page load per
// state, and that layer stack bars keep their widths (diagram spec, "Layer stack width limits" in
// docs/design/study-diagrams/spec.md). Placement and captions are checked in study.spec.ts. What a screen
// reader gets, and that each drawing check reports a planted fault, is in the spec of each kind.

test.use(withScrollbars);

const withDiagrams = discoverStudyPages().filter(({ frontmatter }) => Array.isArray(frontmatter.diagrams));
const layerStackPages = withDiagrams.filter(({ frontmatter }) => (frontmatter.diagrams as Array<{ type: string }>).some(({ type }) => type === 'layer-stack'));

/**
 * How far apart two bars with the same width may draw. The spec measured the fix drawing them equal
 * (spec, "Layer stack width limits", the 1280, 768, 360 and 320 rows), except for the limits it
 * accepts: 1.8px at 1024, 10px at 1280 with 200% text, and 3.3px at 1280 with the spacing overrides.
 * null: the spec records only the card edge for that state, so equal widths are not checked there.
 */
function sameWidthGap({ width, text, spacing }: FitState) {
  // With 200% text and the overrides, a shape name such as Honeycomb can be the longest word and widen its
  // own column, so its bars use a wider scale (9.8px at width 5 on 2026-11-28).
  if (spacing && text === 200) return null;
  if (spacing) return width === 1280 ? 3.3 : 0;
  if (width === 1280 && text === 200) return 10;
  // The spec has no row for the tightest wide layout (7px between UI and Integrated on 2026-11-28). Between
  // the rows it has, UI and Integrated also differ at 1008px (3.9px) and 992px (6.1px), and those widths
  // are not fit states.
  if (width === tightestWide.width) return null;
  return width === 1024 ? 1.8 : 0;
}

/** Every bar of every layer stack, as drawn: its own box, or its ::after when the label sits above it. */
function drawnBars() {
  return [...document.querySelectorAll('figure[data-diagram="layer-stack"]')].map((figure) => {
    const style = getComputedStyle(figure);
    const content = figure.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return {
      content,
      rem,
      sideBySide: new Set([...figure.querySelectorAll('.dg-shape')].map((shape) => Math.round(shape.getBoundingClientRect().top))).size === 1,
      shapes: figure.querySelectorAll('.dg-shape').length,
      bars: [...figure.querySelectorAll('.dg-shape')].flatMap((shape) => [...shape.querySelectorAll('.dg-layers > li')].map((bar) => {
        const after = getComputedStyle(bar, '::after');
        const thin = after.content !== 'none' && after.content !== 'normal';
        return {
          name: `${(shape.querySelector('.dg-shape-name')?.textContent ?? '').trim()} ${(bar.querySelector('span')?.textContent ?? '').trim()}`,
          data: Number(bar.getAttribute('data-width')),
          drawn: thin ? parseFloat(after.width) : bar.getBoundingClientRect().width,
          thin,
        };
      })),
    };
  });
}
type Figures = Awaited<ReturnType<typeof drawnBars>>;
const tenth = (value: number) => Math.round(value * 10) / 10;

/** Pairs drawn against the data's order: a smaller width drawing as wide or wider. A tie in the data may tie. */
const outOfOrder = (figures: Figures) => figures.flatMap(({ bars }) => bars.flatMap((a) => bars
  .filter((b) => a.data < b.data && a.drawn >= b.drawn)
  .map((b) => `${a.name} (width ${a.data}) draws ${tenth(a.drawn)}px, not narrower than ${b.name} (width ${b.data}) at ${tenth(b.drawn)}px`)));

/** Groups of bars with the same width whose drawn widths differ by more than `gap`, compared to 0.1px. */
const unequal = (figures: Figures, gap: number) => figures.flatMap(({ bars }) => [...new Set(bars.map(({ data }) => data))].flatMap((data) => {
  const same = bars.filter((bar) => bar.data === data);
  const spread = tenth(tenth(Math.max(...same.map(({ drawn }) => drawn))) - tenth(Math.min(...same.map(({ drawn }) => drawn))));
  return spread > gap ? [`width ${data} draws ${spread}px apart: ${same.map(({ name, drawn }) => `${name} ${tenth(drawn)}`).join(', ')}`] : [];
}));

/**
 * Kinds whose parts may use the card padding with the text-spacing overrides: a bar grows to its longest
 * word, a matrix may scroll, and the other system of a levels figure takes 6px at 360px (spec, Test levels).
 */
const roomy = new Set(['layer-stack', 'matrix', 'levels']);

/** The figures whose box scrolls sideways. */
const scrolled = () => [...document.querySelectorAll('figure[data-diagram] .dg-scroll')].filter((box) => box.scrollWidth > box.clientWidth)
  .map((box) => box.closest('figure')!.querySelector('figcaption')!.id.replace('dg-', ''));

/** A matrix may scroll in its own box with enlarged text on a phone, and a risk matrix at 320px with the overrides (spec, narrow layouts). */
const mayScroll = (figure: FigureData, { width, text, spacing }: FitState) => figure.type === 'matrix' && width <= 360
  && (text > 100 || Boolean(spacing) && width === 320 && (figure as MatrixData).kind === 'levels');

/**
 * Words of a matrix that a reader cannot get to: out of their own cell, cut off, or not enlarged with the
 * reader's text size. figureOverflow leaves what sits inside a scrolling box to that box, so this checks the
 * inside in every state. A word past the end of a box that scrolls sideways is in reach. Runs in the page, so
 * it uses nothing from this module.
 */
function lostWords() {
  const root = getComputedStyle(document.documentElement);
  const smallest = parseFloat(root.fontSize) * parseFloat(root.getPropertyValue('--type-13'));
  return [...document.querySelectorAll('figure[data-diagram="matrix"]')].flatMap((figure) => {
    const id = figure.querySelector('figcaption')!.id.replace('dg-', '');
    const found: string[] = [];
    const add = (problem: string) => found.push(`${id}: ${problem}`);
    const boxes = [...figure.querySelectorAll('.dg-scroll')].filter((box) => box.getClientRects().length);
    if (boxes.length !== 1) add(`${boxes.length} tables show`);
    for (const part of [figure, ...figure.querySelectorAll('*')]) {
      if (part.closest('.visually-hidden') || part.matches('.dg-scroll') || !part.clientWidth) continue;
      const { overflowX, overflowY } = getComputedStyle(part);
      const [across, down] = [part.scrollWidth - part.clientWidth, part.scrollHeight - part.clientHeight];
      if (overflowX !== 'visible' && across > 1 || overflowY !== 'visible' && down > 1) add(`"${part.textContent!.trim().slice(0, 30)}" is cut off`);
    }
    for (const box of boxes) {
      const wider = box.scrollWidth - box.clientWidth;
      if (wider > 0 && !['auto', 'scroll'].includes(getComputedStyle(box).overflowX)) add(`its table is ${wider}px wider than a box that does not scroll`);
      if (box.scrollHeight - box.clientHeight > 1) add(`its table is ${box.scrollHeight - box.clientHeight}px taller than its box`);
      const start = box.getBoundingClientRect().left - box.scrollLeft;
      const words = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      let count = 0;
      while (words.nextNode()) {
        const word = words.currentNode.textContent!.trim();
        const cell = words.currentNode.parentElement!.closest('th, td');
        // The side name of a risk matrix is turned and out of flow, and its drawing check holds it in its rows.
        if (!word || !cell || cell.matches('.dg-axis-side')) continue;
        count += 1;
        const style = getComputedStyle(words.currentNode.parentElement!);
        if (parseFloat(style.fontSize) < smallest - 0.01) add(`"${word}" is ${style.fontSize}, under the smallest text of ${smallest}px`);
        const range = document.createRange();
        range.selectNode(words.currentNode);
        const { left, right } = range.getBoundingClientRect();
        // Letter spacing adds a blank after the last letter.
        const end = right - (parseFloat(style.letterSpacing) || 0);
        if (left < start - 0.5) add(`"${word}" starts ${(start - left).toFixed(1)}px before its box`);
        for (let holder: Element = words.currentNode.parentElement!; box.contains(holder); holder = holder.parentElement!) {
          const rect = holder.getBoundingClientRect();
          const over = Math.max(rect.left - left, end - rect.right);
          if (getComputedStyle(holder).display !== 'inline' && over > 0.5) {
            add(`"${word}" runs ${over.toFixed(1)}px out of its ${holder === cell ? 'cell' : 'place in the cell'}`);
            break;
          }
          if (holder === cell) break;
        }
      }
      if (!count) add('its table holds no words');
    }
    return found;
  });
}

/** Figures that scroll where they may not, and words of a matrix that a reader cannot get to. */
async function matrixProblems(page: Page, listed: FigureData[], state: FitState) {
  const allowed = listed.filter((figure) => mayScroll(figure, state)).map(({ id }) => id);
  const scrolls = await page.evaluate(scrolled);
  return [...scrolls.filter((id) => !allowed.includes(id)).map((id) => `${id}: scrolls`), ...await page.evaluate(lostWords)];
}

/** A box that scrolls takes focus and scrolls by keyboard. */
async function expectKeyboardScroll(page: Page, id: string, label = '') {
  const box = page.locator(`figure[data-diagram]:has(> #dg-${id})`).getByRole('group');
  await expect(box, `${label}${id} is one box`).toHaveCount(1);
  await box.focus();
  await expect(box, `${label}${id} takes focus`).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => box.evaluate((element) => element.scrollLeft), `${label}a keyboard scrolls ${id}`).toBeGreaterThan(0);
}

for (const study of withDiagrams) {
  const listed = study.frontmatter.diagrams as FigureData[];
  for (const { name, states } of stateGroups(fitStates)) {
    test(`/${study.path} figures fit and are drawn as their data says ${name}`, async ({ page }) => {
      await eachState(page, states, async (state, label) => {
        await openAt(page, study.path, state);
        const soft = (value: unknown, what: string) => expect.soft(value, `${label}: ${what}`);
        // At the default text size nothing may even use the card padding; larger text may, up to the edge.
        const strict = state.text === 100 && !(state.spacing && listed.some(({ type }) => roomy.has(type)));
        if (state.text === 100) soft(await page.evaluate(sidewaysScroll), 'no sideways page scroll').toBe(0);
        soft(await page.evaluate(figureOverflow, strict), 'nothing crosses the card edge').toEqual([]);
        soft(await page.evaluate(overlappingHeads), 'no table heads overlap').toEqual([]);
        for (const figure of listed) soft(await drawingProblems(page, figure), figure.id).toEqual([]);
        soft(await matrixProblems(page, listed, state), 'a matrix shows every word, and scrolls only where it may').toEqual([]);
        // Axe where a figure changes most: on the narrowest phone, at both ends of the text sizes.
        if (state.width === 320 && state.text !== 150 && !state.spacing) await expectNoViolations(page, 'figure[data-diagram]', label, expect.soft);
        for (const id of await page.evaluate(scrolled)) await expectKeyboardScroll(page, id, `${label}: `);
        const figures = await page.evaluate(drawnBars);
        const gap = sameWidthGap(state);
        soft(outOfOrder(figures), 'bars draw in the order of their widths').toEqual([]);
        if (gap !== null) soft(unequal(figures, gap), 'bars with the same width draw the same').toEqual([]);
        for (const { content, rem, sideBySide, shapes, bars } of figures) {
          // The spec's two container widths: shapes side by side from 34rem, labels above thin bars below 12rem.
          if (shapes > 1) soft(sideBySide, `shapes side by side only from 34rem (content ${tenth(content)}px)`).toBe(content >= 34 * rem);
          soft(bars.every(({ thin }) => thin === content < 12 * rem), `labels above thin bars only below 12rem (content ${tenth(content)}px)`).toBe(true);
        }
      });
    });
  }
}

test('the fit checks report a bar past the edge, an inverted order, unequal same-width bars and overflowing content', async ({ page }) => {
  const study = layerStackPages[0];
  expect(study, 'a page with a layer stack').toBeDefined();
  await openAt(page, study.path, { width: 320, text: 100 });
  expect(await page.evaluate(figureOverflow, true)).toEqual([]);
  expect(unequal(await page.evaluate(drawnBars), 0)).toEqual([]);
  // One width 1 bar a little wider than the others: the order still holds, the equality does not.
  await page.addStyleTag({ content: 'figure[data-diagram] .dg-shape:first-child li[data-width="1"] { --dg-width: .45; }' });
  expect(outOfOrder(await page.evaluate(drawnBars))).toEqual([]);
  expect(unequal(await page.evaluate(drawnBars), 0).join('\n')).toMatch(/^width 1 draws [\d.]+px apart/);
  // Width 2 wider than width 3.
  await page.addStyleTag({ content: 'figure[data-diagram] li[data-width="2"] { --dg-width: .7; }' });
  expect(outOfOrder(await page.evaluate(drawnBars)).join('\n')).toMatch(/\(width 2\) draws [\d.]+px, not narrower than .* \(width 3\)/);
  // Labels squeezed into boxes too small for them.
  await page.addStyleTag({ content: 'figure[data-diagram] li { min-inline-size: 0; inline-size: 1.5rem; overflow: hidden; }' });
  expect((await page.evaluate(figureOverflow, true)).join('\n')).toMatch(/holds content \d+px wider than its box/);
});

test('with 200% text, a bar drawn past the card edge is reported', async ({ page }) => {
  const study = layerStackPages[0];
  expect(study, 'a page with a layer stack').toBeDefined();
  await openAt(page, study.path, { width: 320, text: 200 });
  expect(await page.evaluate(figureOverflow, false)).toEqual([]);
  // Content in the padding alone is allowed; this plant widens the stacks until their bars pass the edge.
  await page.addStyleTag({ content: 'figure[data-diagram] .dg-layers { max-inline-size: none; inline-size: calc(100% + 4rem); margin-inline: 0; }' });
  expect((await page.evaluate(figureOverflow, false)).join('\n')).toMatch(/the card edge by [\d.]+px/);
});

/** Adds a planted fault and takes it away again after its check, so one page load carries every plant. */
async function withPlant(page: Page, css: string, check: () => Promise<void>) {
  const plant = await page.addStyleTag({ content: css });
  await check();
  await plant.evaluate((style) => (style as Element).remove());
}

// Wider than the card at every width, so the table has to scroll.
const wideTable = '.dg-matrix { min-inline-size: 60rem !important; }';

for (const kind of ['levels', 'answers', 'examples']) {
  const isKind = (figure: FigureData) => figure.type === 'matrix' && (figure as MatrixData).kind === kind;
  const study = withDiagrams.find(({ frontmatter }) => (frontmatter.diagrams as FigureData[]).some(isKind));
  const listed = (study?.frontmatter.diagrams ?? []) as FigureData[];
  const matrix = listed.find(isKind);
  const open = async (page: Page, state: FitState) => {
    expect(study, `a page with a matrix of ${kind}`).toBeDefined();
    await openAt(page, study!.path, state);
    expect(await matrixProblems(page, listed, state), 'before the plant').toEqual([]);
  };

  test(`a matrix of ${kind} may scroll with enlarged text on a phone, and a keyboard scrolls it`, async ({ page }) => {
    const state: FitState = { width: 360, text: 150 };
    await open(page, state);
    await page.addStyleTag({ content: wideTable });
    expect(await page.evaluate(scrolled)).toContain(matrix!.id);
    expect(await page.evaluate(figureOverflow, false)).toEqual([]);
    expect(await matrixProblems(page, listed, state)).toEqual([]);
    await expectKeyboardScroll(page, matrix!.id);
  });

  test(`a matrix of ${kind} that scrolls where it may not is reported`, async ({ page }) => {
    // Every width at the default text size, then enlarged text off a phone, and a phone with the overrides.
    const plain = fitStates.filter(({ text, spacing }) => text === 100 && !spacing);
    await open(page, plain[0]);
    for (const state of plain) {
      await page.setViewportSize({ width: state.width, height: 900 });
      await withPlant(page, wideTable, async () => {
        expect(await matrixProblems(page, listed, state), stateLabel(state)).toContain(`${matrix!.id}: scrolls`);
      });
    }
    for (const state of [{ width: 1280, text: 200 }, { width: 360, text: 100, spacing: true }] satisfies FitState[]) {
      await open(page, state);
      await page.addStyleTag({ content: wideTable });
      expect(await matrixProblems(page, listed, state), stateLabel(state)).toContain(`${matrix!.id}: scrolls`);
    }
  });

  test(`a matrix of ${kind} that passes its card, loses words or does not enlarge is reported`, async ({ page }) => {
    // A state where it may scroll, so a scroll by itself is no fault.
    const state: FitState = { width: 320, text: 200 };
    await open(page, state);
    expect(await page.evaluate(figureOverflow, false)).toEqual([]);
    await withPlant(page, '.dg-scroll { inline-size: calc(100% + 6rem) !important; }', async () => {
      expect((await page.evaluate(figureOverflow, false)).join('\n')).toMatch(/^div\.dg-scroll .* passes the card edge by [\d.]+px$/m);
    });
    for (const [name, css, message] of [
      ['spills out of its box', `${wideTable} .dg-scroll { overflow: visible !important; }`, /its table is \d+px wider than a box that does not scroll/],
      ['cut off at the end', `${wideTable} .dg-scroll { overflow: hidden !important; }`, /its table is \d+px wider than a box that does not scroll/],
      ['cut off at the start', '.dg-matrix { margin-inline-start: -4rem !important; }', /starts [\d.]+px before its box/],
      ['cut off at the bottom', '.dg-scroll { block-size: 4rem !important; }', /its table is \d+px taller than its box/],
      ['words out of their cells', '.dg-matrix { table-layout: fixed !important; inline-size: 6rem !important; }', /runs [\d.]+px out of its cell/],
      ['words shortened', '.dg-matrix :is(th, td) { max-inline-size: 1.5rem !important; overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important; }', /is cut off/],
      ['text that does not enlarge', '.dg-matrix :is(th, td, span) { font-size: 13px !important; }', /is 13px, under the smallest text of 26px/],
      ['no table', '.dg-scroll { display: none !important; }', /0 tables show/],
    ] as const) {
      await withPlant(page, css, async () => {
        expect((await matrixProblems(page, listed, state)).filter((problem) => problem.startsWith(`${matrix!.id}: `)).join('\n'), name).toMatch(message);
      });
    }
    expect(await matrixProblems(page, listed, state), 'with every plant taken away').toEqual([]);
  });
}

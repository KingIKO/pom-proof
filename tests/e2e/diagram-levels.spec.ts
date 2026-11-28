import { expect, test, type Page } from '@playwright/test';
import { drawingProblems, type LevelsData } from '../support/diagram-drawing';
import { openAt, withScrollbars } from '../support/diagrams';
import { discoverStudyPages } from '../support/study';

// The levels kind on its Study page (diagram spec, Test levels, growing pictures): what a screen reader
// gets, and that the drawing check reports planted faults. study.spec.ts checks placement and caption for
// every kind, and study-diagrams.spec.ts checks fit and drawing.

test.use(withScrollbars);

const pages = discoverStudyPages().flatMap(({ path, frontmatter }) =>
  (Array.isArray(frontmatter.diagrams) ? frontmatter.diagrams as LevelsData[] : []).filter(({ type }) => type === 'levels').map((levels) => ({ path, levels })));
const [{ path, levels }] = pages;
const open = (page: Page, width: number) => openAt(page, path, { width, text: 100 });
const figureOf = (page: Page) => page.locator('figure[data-diagram="levels"]');

test('a Study page has a levels figure', () => {
  expect(pages.map((each) => each.path)).toEqual(['study/testing-foundations/test-levels-and-types/']);
});

for (const width of [1280, 360, 320]) {
  test(`the levels say their names, what they test and what is drawn, once each, at ${width}px`, async ({ page }) => {
    await open(page, width);
    const figure = figureOf(page);
    const list = figure.getByRole('list', { name: 'What each test level tests', exact: true });
    await expect(figure.getByRole('list')).toHaveCount(1);
    await expect(list.getByRole('listitem')).toHaveCount(5);
    // What a screen reader reads: the items without the drawings.
    const read = await list.getByRole('listitem').evaluateAll((items) => items.map((item) => {
      const copy = item.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove());
      return [...copy.children].map((part) => part.textContent!.trim()).filter(Boolean);
    }));
    expect(read).toEqual([
      ['Component, one part on its own. The price field.'],
      ['Component integration, how two parts connect. The date field joined to the price field.'],
      ['System, the whole app. The Book a visit form, with the date field, the price field and the Book button.'],
      ['System integration, how two systems connect. The Book a visit form joined to an email that says Visit booked.'],
      ['Acceptance, whether it meets user needs', 'Reception staff“Can I manage a full day’s schedule?”'],
    ]);
  });
}

test('the drawings are no controls, no images and no stops for the keyboard', async ({ page }) => {
  await open(page, 1280);
  const figure = figureOf(page);
  await expect(figure.locator('svg, img, [role="img"]')).toHaveCount(0);
  for (const role of ['button', 'textbox', 'link', 'group'] as const) await expect(figure.getByRole(role)).toHaveCount(0);
  const before = page.locator('.study-body').getByRole('link').first();
  expect(await figure.locator('a, button, input, select, textarea, [tabindex], [contenteditable]').count()).toBe(0);
  await expect(before.or(figure).first()).toBeVisible();
});

for (const [name, width, css, message] of [
  ['a step that draws no more than the one before', 1280, '[data-step="3"] .dg-form-body { display: none; }', /a step does not draw more than the one before/],
  ['a form at a scale of its own', 1280, '[data-step="4"] .dg-form { inline-size: 9.5rem; }', /the app is not drawn at one scale/],
  ['a field at a scale of its own', 360, '[data-step="1"] .dg-field { min-block-size: 2rem; }', /the app is not drawn at one scale/],
  ['a drawing off the base line', 1280, '.dg-step[data-step="2"] { translate: 0 -12px; }', /step 2 does not stand on its row's base line/],
  ['words away from their drawing', 1280, '.dg-step-label { translate: 0 -12px; }', /the words of step 1 are not by its drawing/],
  ['a gap in a connection', 1280, '.dg-joined-parts > .dg-join { translate: 0 6px; }', /the connection of "Component integration" does not touch both ends/],
  ['a connection off its form', 360, '.dg-joined-systems { gap: 6px; }', /the connection of "System integration" does not touch both ends/],
  ['a pale connection', 1280, '.dg-join { background: var(--dg-part) !important; }', /the connection of "Component integration" is not solid/],
  ['an arrow across that points down', 1280, '.dg-joined-systems > .dg-join > :first-child { display: none; } .dg-joined-systems > .dg-join > :last-child { display: inline; }', /the connection of "System integration" points the wrong way/],
  ['the last level among the others', 1280, '.dg-step[data-apart] { order: -1; }', /"Acceptance" does not stand apart under the others/],
  ['no line over the last level', 1280, '.dg-step[data-apart] { border-block-start-color: transparent; }', /"Acceptance" has no line over it/],
  ['a question away from its person', 1280, '.dg-asks { margin-inline-start: 12px; }', /the question is not by its person/],
  ['four steps in a row on a phone', 360, '.dg-step[data-step] { flex: 1 1 10% !important; inline-size: 10%; }', /the steps stand in rows 00\d\d, not 0022/],
  ['words past their box', 360, '.dg-form-button { inline-size: 1rem; }', /"Book" runs \d+px out of its box/],
] as const) {
  test(`the drawing check reports ${name}`, async ({ page }) => {
    await open(page, width);
    expect(await drawingProblems(page, levels)).toEqual([]);
    await page.addStyleTag({ content: css });
    expect((await drawingProblems(page, levels)).join('\n')).toMatch(message);
  });
}

test('the drawing check reports words the page does not draw, and a drawing a screen reader would meet', async ({ page }) => {
  await open(page, 1280);
  const changed = structuredClone(levels);
  changed.app.second.value = '$45';
  changed.other.message = 'Visit moved';
  changed.entries[0].words = 'two parts';
  expect((await drawingProblems(page, changed)).join('\n')).toMatch(/level 1 is not "Component, two parts"[\s\S]*step 1 draws Price \$40[\s\S]*step 4 draws .*Visit booked/);
  await figureOf(page).locator('[data-step="1"] .dg-step-picture').evaluate((picture) => picture.removeAttribute('aria-hidden'));
  await figureOf(page).locator('[data-apart] .dg-step-picture').evaluate((picture) => picture.setAttribute('aria-hidden', 'true'));
  await figureOf(page).locator('[data-step="3"] .dg-form-button').evaluate((button) => button.setAttribute('tabindex', '0'));
  expect((await drawingProblems(page, levels)).join('\n')).toMatch(/the drawing of "Component" is read aloud[\s\S]*the drawing of "Acceptance" is hidden from a screen reader[\s\S]*a drawing holds a control/);
});

test('with 200% text on a phone, the form and the email stack and their arrow points down', async ({ page }) => {
  await openAt(page, path, { width: 320, text: 200 });
  expect(await drawingProblems(page, levels)).toEqual([]);
  await expect(figureOf(page).getByText(/[→↓]/).filter({ visible: true })).toHaveText(['↓', '↓']);
  await page.addStyleTag({ content: '.dg-joined-systems { flex-direction: row !important; }' });
  expect((await drawingProblems(page, levels)).join('\n')).toContain('the connection of "System integration" does not touch both ends');
});

test('the drawings keep their edges in a high-contrast theme', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(path);
  for (const part of ['.dg-field', '.dg-form', '.dg-other', '.dg-person', '.dg-step[data-apart]']) {
    const edge = await figureOf(page).locator(part).first().evaluate((element) => {
      const style = getComputedStyle(element);
      return { style: style.borderTopStyle, width: parseFloat(style.borderTopWidth), same: style.borderTopColor === getComputedStyle(element.closest('figure')!).backgroundColor };
    });
    expect(edge, part).toEqual({ style: 'solid', width: 1, same: false });
  }
  // The connections lose their fill there, and their arrows still show.
  await expect(figureOf(page).getByText(/[→↓]/).filter({ visible: true })).toHaveText(['↓', '→']);
});

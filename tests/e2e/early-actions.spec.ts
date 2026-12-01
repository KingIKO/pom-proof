import { expect, test, type Page } from '@playwright/test';
import { uiProblemPerKind } from '../support/answers';
import { holdScripts } from '../support/hold-scripts';
import { onePerKind } from '../support/problems';
import { discoverQuestions } from '../support/questions';
import { discoverStudyModules, discoverStudyPages } from '../support/study';
import { discoverTracks } from '../support/tracks';

// On a slow connection a page is on screen before its scripts run. What a reader does then must not be lost or
// leave a control showing something the page does not know. Every test holds the scripts back, so the early
// action happens every time.
const picks = uiProblemPerKind();
const mutation = 'practice/test-design/delivery-fee-mutants/';
const locator = 'practice/locator/find-backup-status/';
const code = 'practice/code/balanced-log-brackets/';
const scenario = 'practice/scenario/accessible-form-deadline/';
const question = discoverQuestions()[0];
const lesson = discoverStudyPages()[0];

const workspace = (page: Page) => page.getByRole('region', { name: 'Workspace' });
const controls = (page: Page) => workspace(page).locator(':is(input, select, textarea, button)');
// A scenario's notes are not graded and need no script.
const live = ':is(input, select, textarea, button):not(.structured-scratch textarea):enabled:visible';
const loading = (page: Page) => workspace(page).getByText('Loading… Reload if stuck.', { exact: true });
const table = (page: Page) => workspace(page).getByRole('table', { name: 'Test rows' });
const editor = (page: Page) => workspace(page).locator('.cm-content');
const headingRow = (page: Page) => workspace(page).locator('.workspace-head').evaluate((row) => row.getBoundingClientRect().height);
const radio = (page: Page, name: string) => workspace(page).getByRole('radio', { name, exact: true });

/** Opens a page whose scripts are held. The whole page is there and nothing has run. */
async function openHeld(page: Page, path: string) {
  const scripts = await holdScripts(page);
  await page.goto(path, { waitUntil: 'commit' });
  await page.waitForFunction(() => document.readyState === 'interactive');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  return scripts;
}

const ready = (page: Page) => expect(page.locator('astro-island[ssr]')).toHaveCount(0);

for (const problem of picks) {
  test(`${problem.kind}: no control takes an action before the script runs, and the page says so beside the heading`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    const scripts = await openHeld(page, problem.path);
    expect(await controls(page).count(), 'controls in the built page').toBeGreaterThan(0);
    await expect(page.locator(live)).toHaveCount(0);
    await expect(loading(page)).toBeVisible();
    await expect(loading(page)).toHaveCSS('animation-delay', '1s');
    await page.evaluate(() => document.fonts.ready);
    const held = await headingRow(page);

    scripts.release();
    await ready(page);
    await expect(workspace(page).locator(live).first()).toBeVisible();
    await expect(loading(page)).toBeHidden();
    expect(await headingRow(page), 'the line moved nothing').toBe(held);
  });
}

test('an early click on Code leaves the table shown and Table checked, and a later click opens the editor', async ({ page }) => {
  const scripts = await openHeld(page, mutation);
  await radio(page, 'Code').click({ force: true });
  scripts.release();
  await ready(page);
  await expect(radio(page, 'Table')).toBeChecked();
  await expect(table(page)).toBeVisible();

  await radio(page, 'Code').check();
  await expect(editor(page)).toBeEditable();
  await expect(table(page)).toHaveCount(0);
});

test('early typing and Submit in the test table do not reload the page, and a field shows only what is graded', async ({ page }) => {
  const scripts = await openHeld(page, mutation);
  const url = page.url();
  const field = table(page).getByRole('spinbutton').first();
  await field.click({ force: true });
  await page.keyboard.type('12');
  await page.keyboard.press('Enter');
  await workspace(page).getByRole('button', { name: 'Submit', exact: true }).click({ force: true });
  scripts.release();
  await ready(page);
  expect(page.url()).toBe(url);
  await expect(field).toHaveValue('');

  await field.fill('12');
  await workspace(page).getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(workspace(page).getByRole('status').filter({ hasText: 'Not graded:' })).toContainText('Delivery zone');
});

test('early typing and Enter in the locator field do not reload the page, and a field shows only what is graded', async ({ page }) => {
  const scripts = await openHeld(page, locator);
  const url = page.url();
  const field = workspace(page).getByRole('textbox', { name: 'Locator expression' });
  await field.click({ force: true });
  await page.keyboard.type('//li');
  await page.keyboard.press('Enter');
  await workspace(page).getByRole('button', { name: 'Submit', exact: true }).click({ force: true });
  scripts.release();
  await ready(page);
  expect(page.url()).toBe(url);
  await expect(field).toHaveValue('');

  await field.fill('//li');
  await expect(workspace(page).locator('.locator-reading')).toContainText('2 matches');
});

test('an early language choice and Run leave the first language, its hint and its code together', async ({ page }) => {
  const scripts = await openHeld(page, code);
  const language = workspace(page).getByRole('combobox', { name: 'Language' });
  await language.press('ArrowDown');
  await workspace(page).getByRole('button', { name: 'Run', exact: true }).click({ force: true });
  scripts.release();
  await ready(page);
  await expect(editor(page)).toContainText('export function balancedLogBrackets');
  await expect(language).toHaveValue('js');
  await expect(workspace(page).locator('.engine-hint')).toContainText('Export the function');

  await language.selectOption('python');
  await expect(workspace(page).locator('.engine-hint')).toContainText('Define the function');
});

test('notes typed early are kept', async ({ page }) => {
  const scripts = await openHeld(page, scenario);
  const notes = workspace(page).getByRole('textbox', { name: 'Write your own ideas first' });
  await notes.fill('Ask about the deadline first.');
  scripts.release();
  await ready(page);
  await workspace(page).getByRole('radio').first().check();
  await expect(notes).toHaveValue('Ask about the deadline first.');
});

/**
 * Leaves the page and goes back to it. The browser puts old values in the controls once the page has its own scripts,
 * so those wait until the workspace runs. Otherwise the workspace sometimes came last and hid the fault.
 */
async function leaveAndGoBack(page: Page) {
  const own = new Set(await page.locator('script[type="module"][src]').evaluateAll((scripts) => scripts.map((script) => (script as HTMLScriptElement).src)));
  expect(own.size, 'scripts the page names').toBeGreaterThan(0);
  await page.goto('tracks/');
  const scripts = await holdScripts(page, ({ href }) => own.has(href));
  await page.goBack({ waitUntil: 'commit' });
  await expect(page.locator('astro-island:not([ssr])')).toHaveCount(1);
  scripts.release();
  await page.waitForFunction(() => document.readyState === 'complete');
  await page.unrouteAll();
}

test.describe('going back to a workspace', () => {
  test('the answer format shown is the one checked', async ({ page }) => {
    await page.goto(mutation);
    await ready(page);
    await radio(page, 'Code').check();
    await expect(editor(page)).toBeEditable();
    await leaveAndGoBack(page);
    await expect(radio(page, 'Table')).toBeChecked();
    await expect(table(page)).toBeVisible();
  });

  test('the language shown is the one its hint and code are for', async ({ page }) => {
    await page.goto(code);
    await ready(page);
    const language = workspace(page).getByRole('combobox', { name: 'Language' });
    await language.selectOption('python');
    await leaveAndGoBack(page);
    await expect(workspace(page).locator('.engine-hint')).toContainText('Export the function');
    await expect(language).toHaveValue('js');
  });

  test('a test table field holds only what will be graded', async ({ page }) => {
    const field = table(page).getByRole('spinbutton').first();
    await page.goto(mutation);
    await ready(page);
    await field.fill('12');
    await leaveAndGoBack(page);
    await expect(field).toHaveValue('');
  });

  test('no option is picked that will not be graded, and the notes stay through a click', async ({ page }) => {
    const notes = workspace(page).getByRole('textbox', { name: 'Write your own ideas first' });
    const options = [workspace(page).getByRole('radio').first(), workspace(page).getByRole('checkbox').first()];
    await page.goto(scenario);
    await ready(page);
    await notes.fill('Ask about the deadline first.');
    for (const option of options) await option.check();
    await leaveAndGoBack(page);
    await expect(notes).toHaveValue('Ask about the deadline first.');
    for (const option of options) await expect(option).not.toBeChecked();

    for (const option of options) await option.check();
    await workspace(page).getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(workspace(page).getByRole('status').filter({ hasText: /^(Pass|Fail|Not graded):/ })).toBeVisible();
    await expect(notes).toHaveValue('Ask about the deadline first.');
  });

  test('notes put back before the workspace runs stay when it runs', async ({ page }) => {
    await page.goto(scenario);
    await ready(page);
    const notes = workspace(page).getByRole('textbox', { name: 'Write your own ideas first' });
    await notes.fill('Ask about the deadline first.');
    const island = page.locator('astro-island');
    const own = [await island.getAttribute('component-url'), await island.getAttribute('renderer-url')];
    await page.goto('tracks/');
    const scripts = await holdScripts(page, ({ pathname }) => own.includes(pathname));
    await page.goBack({ waitUntil: 'commit' });
    await expect(notes).toHaveValue('Ask about the deadline first.');
    scripts.release();
    await expect(workspace(page).locator(live).first()).toBeVisible();
    await expect(notes).toHaveValue('Ask about the deadline first.');
  });
});

// Outside the workspaces the controls that need a script are hidden or disabled until it runs. What works
// without one is a link or a disclosure.
const pages = [
  '', 'progress/', 'tracks/', `tracks/${discoverTracks()[0].role}/`, 'questions/', question.path,
  'study/', `study/${discoverStudyModules()[0].id}/`, lesson.path, `editorials/${onePerKind()[0].slug}/`,
];
for (const path of pages) {
  test(`/${path}: no control takes an action before the scripts run`, async ({ page }) => {
    await openHeld(page, path);
    await expect(page.locator(live)).toHaveCount(0);
  });
}

test('a question opened early gets its answer and its rating buttons', async ({ page }) => {
  const scripts = await openHeld(page, 'questions/');
  const card = page.locator('details.question-card').first();
  await card.locator('summary').click();
  await expect(card).toHaveAttribute('open');
  scripts.release();
  const rate = card.getByRole('button', { name: 'Solid' });
  await expect(rate).toBeEnabled();
  await rate.click();
  await expect(card.locator('[data-question-feedback]')).toContainText('Rated Solid.');
});

test('an answer shown early on a question page stays open and gets its rating buttons', async ({ page }) => {
  const scripts = await openHeld(page, question.path);
  const answer = page.locator('[data-answer]');
  await answer.locator('summary').first().click();
  await expect(answer).toHaveAttribute('open');
  await expect(answer.getByRole('group', { name: 'Rate your answer' })).toBeHidden();
  scripts.release();
  await expect(answer.getByRole('group', { name: 'Rate your answer' })).toBeVisible();
  await expect(answer).toHaveAttribute('open');
});

test('study stages opened and closed early stay that way', async ({ page }) => {
  const scripts = await openHeld(page, lesson.path);
  const open = page.locator('details[data-study-stage][open]');
  const closed = page.locator('details[data-study-stage]:not([open])').last();
  const opened = await closed.getAttribute('data-study-stage');
  const shut = await open.getAttribute('data-study-stage');
  await closed.locator('summary').click();
  await page.locator(`details[data-study-stage="${shut}"] > summary`).click();
  scripts.release();
  await expect(page.locator('[data-study-read-control]')).toBeVisible();
  await expect(open).toHaveCount(1);
  await expect(open).toHaveAttribute('data-study-stage', opened!);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('a workspace says what it needs instead of that it is loading', async ({ page }) => {
    await page.goto(mutation);
    await expect(workspace(page).getByText('The workspace needs JavaScript.', { exact: true })).toBeVisible();
    // Hidden for good. The line is out of sight for its first second in any case.
    await expect(loading(page)).toHaveCSS('display', 'none');
    await expect(workspace(page).locator(live)).toHaveCount(0);
  });
});

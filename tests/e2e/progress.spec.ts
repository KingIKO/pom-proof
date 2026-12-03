import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { encodeStudy, studyKey } from '../../src/lib/read-state';
import { progressStorageKey } from '../../src/lib/contracts';
import { kindLabel } from '../../src/lib/labels';
import { showStudyInNav } from '../../src/lib/site-nav';
import { discoverProblems, type DiscoveredProblem } from '../support/problems';
import { discoverQuestions } from '../support/questions';
import { openQuestion, rateByKeyboard, reviewState, reviewStorageKey, storedCards } from '../support/review';
import { discoverStudyModules, discoverStudyPages } from '../support/study';
import { openWorkspace, submitStructured } from '../support/workspace';

type Structured = Parameters<typeof submitStructured>[1];
const problems = discoverProblems();
const questions = discoverQuestions();
const bugReport = problems.find((problem): problem is Structured & DiscoveredProblem => problem.kind === 'bug-report')!;
const bugReports = problems.filter(({ kind }) => kind === 'bug-report').length;
const question = questions[0];
const start = new Date('2026-11-26T09:00:00.000Z');
const minute = 60_000;
const day = 24 * 60 * minute;
// The page's own format for shares; the expected values are worked out from 2G's definition.
const percent = (share: number) => new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 2 }).format(share);

/** The readiness table's cells for one round: [progress, readiness]. */
const readiness = (page: Page, round: string) => page.getByRole('table', { name: 'Readiness by round' }).getByRole('row')
  .filter({ has: page.getByRole('rowheader', { name: round, exact: true }) }).getByRole('cell');
const queue = (page: Page) => page.getByRole('region', { name: 'Review queue' }).getByText(/due for review/);

async function openProgress(page: Page) {
  await page.goto('progress/');
  await expect(page.getByRole('heading', { level: 2, name: 'Round readiness' })).toBeVisible();
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
}

const prefix = '/pom-proof/';
const studyModules = discoverStudyModules().toSorted((a, b) => Number(a.data.order) - Number(b.data.order));
const studyPages = discoverStudyPages();
/** Written Study pages in reading order: module order, then page order. */
const reading = studyModules.flatMap(({ id }) => studyPages.filter(({ folder }) => folder === id)
  .sort((a, b) => Number(a.frontmatter.order) - Number(b.frontmatter.order)));
/** Core lessons in reading order: the path every Study count and link follows (Study redesign plan, D1). */
const core = reading.filter(({ frontmatter }) => frontmatter.level === 'core');
const titleOf = (lesson: (typeof reading)[number]) => String(lesson.frontmatter.title);
const gone = 'gone-module/gone-page';
const total = `${core.length} core lessons`;
const studyRegion = (page: Page) => page.getByRole('region', { name: 'Study' });
const studyText = (page: Page) => studyRegion(page).locator('p');
const studyLink = (page: Page) => studyRegion(page).getByRole('link');
const marked = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, '2026-11-30']));
const storeMarks = (page: Page, ids: string[]) => page.evaluate(([key, value]) => localStorage.setItem(key, value), [studyKey, encodeStudy(marked(ids))]);
const storedMarks = (page: Page) => page.evaluate((key) => localStorage.getItem(key), studyKey);

async function importFile(page: Page, data: unknown) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import' }).click();
  await (await chooser).setFiles({ name: 'pom-proof-progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
}

test('there is a bug-report problem and a question to practice', () => {
  expect(bugReport, 'a bug-report problem').toBeDefined();
  expect(question, 'a question').toBeDefined();
});

test('round readiness changes after a solve and survives a reload', async ({ page }) => {
  const round = kindLabel['bug-report'];
  await openProgress(page);
  await expect(readiness(page, round)).toHaveText([`0 of ${bugReports} solved`, percent(0)]);

  await openWorkspace(page, bugReport);
  await submitStructured(page, bugReport, 'reference');

  await openProgress(page);
  await expect(readiness(page, round)).toHaveText([`1 of ${bugReports} solved`, percent(1 / bugReports)]);
  await page.reload();
  await expect(readiness(page, round)).toHaveText([`1 of ${bugReports} solved`, percent(1 / bugReports)]);
});

test('question readiness counts a card only once it reaches box 2, and the review queue follows due cards', async ({ page }) => {
  await page.clock.install({ time: start });
  const round = 'Interview questions';
  const total = questions.length;
  await openProgress(page);
  await expect(readiness(page, round)).toHaveText([`0 of ${total} at box 2+`, percent(0)]);
  await expect(queue(page)).toHaveText(`0 due for review, ${total} new`);

  await openQuestion(page, question);
  await rateByKeyboard(page, question, 'solid');
  await openProgress(page);
  // Box 1 is not enough.
  await expect(readiness(page, round)).toHaveText([`0 of ${total} at box 2+`, percent(0)]);
  await expect(queue(page)).toHaveText(`0 due for review, ${total - 1} new`);

  await page.clock.fastForward(day + minute);
  await page.reload();
  await expect(queue(page)).toHaveText(`1 due for review, ${total - 1} new`);

  await openQuestion(page, question);
  await rateByKeyboard(page, question, 'solid');
  await openProgress(page);
  await expect(readiness(page, round)).toHaveText([`1 of ${total} at box 2+`, percent(1 / total)]);
  await expect(queue(page)).toHaveText(`0 due for review, ${total - 1} new`);
});

test('export carries review state and import restores it', async ({ page }) => {
  await openQuestion(page, question);
  await rateByKeyboard(page, question, 'solid');
  await openWorkspace(page, bugReport);
  await submitStructured(page, bugReport, 'reference');

  await openProgress(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('pom-proof-progress.json');
  const exported = readFileSync(await file.path(), 'utf8');
  const data = JSON.parse(exported);
  expect(data).toMatchObject({ version: 1, attempts: [{ problemId: bugReport.id, score: 1 }] });
  expect(data.review, 'the export has the rated card').toEqual({ [question.id]: expect.objectContaining({ box: 1, seen: 1, last: 'solid' }) });

  await page.evaluate((keys) => keys.forEach((key) => localStorage.removeItem(key)), [progressStorageKey, reviewStorageKey]);
  await page.reload();
  await expect(readiness(page, kindLabel['bug-report'])).toHaveText([`0 of ${bugReports} solved`, percent(0)]);

  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import' }).click();
  await (await chooser).setFiles({ name: 'pom-proof-progress.json', mimeType: 'application/json', buffer: Buffer.from(exported) });
  await expect(page.getByRole('status').filter({ hasText: /^Imported/ })).toHaveText('Imported 1 attempt.');
  await expect(readiness(page, kindLabel['bug-report'])).toHaveText([`1 of ${bugReports} solved`, percent(1 / bugReports)]);
  expect(await storedCards(page)).toEqual(data.review);

  await page.goto('questions/');
  await expect(reviewState(page, question)).toHaveText('Box 1');
});

test('the message shows under the buttons, in view after Export and after Reset at 1280 by 800', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const message = page.locator('[aria-label="Progress data"] + [role="status"]');
  const note = page.getByText(/^This browser saves your progress/);
  const seen = async (text: string | RegExp, focused: string) => {
    await expect(message).toHaveText(text);
    await expect(button(focused)).toBeFocused();
    for (const element of [page.getByRole('heading', { name: 'Saved progress' }), button(focused), message]) {
      await expect(element).toBeInViewport({ ratio: 1 });
      // The header stays over the top of the window, which counts as in view.
      const [top, header] = await Promise.all([element.boundingBox(), page.locator('.site-header').boundingBox()]);
      expect(top!.y, 'clear of the header').toBeGreaterThanOrEqual(header!.y + header!.height);
    }
  };
  await openProgress(page);
  await expect(queue(page)).toBeVisible();
  await expect(message, 'the live region is there, and empty, before any message').toBeEmpty();

  // A message of one line moves nothing under it.
  const before = await note.boundingBox();
  await button('Export').click();
  await seen('Progress exported.', 'Export');
  expect(await note.boundingBox()).toEqual(before);

  // The longest message.
  await page.evaluate((key) => localStorage.setItem(key, '{"version":2,"read":{}}'), studyKey);
  await page.evaluate(() => scrollTo(0, 0));
  await button('Export').click();
  await seen(/^Progress exported without read marks\. A newer/, 'Export');

  // Weak topics push the buttons down the page, here to the bottom edge of the window.
  const attempts = problems.map(({ id }) => ({ problemId: id, completedAt: start.toISOString(), score: 0.4 }));
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [progressStorageKey, JSON.stringify({ version: 1, attempts })]);
  await page.reload();
  await expect(page.locator('.progress-tile', { has: page.getByText('Attempts', { exact: true }) }).locator('strong')).toHaveText(String(attempts.length));
  const toTheEdge = () => button('Export').evaluate((element) => element.scrollIntoView({ block: 'end' }));
  for (let time = 0; time < 2; time += 1) {
    await toTheEdge();
    await expect(message).not.toBeInViewport();
    await button('Export').click();
    await seen(/^Progress exported without read marks\. A newer/, 'Export');
  }

  // Reset takes the topics away, so the page gets shorter and the buttons move up it.
  await button('Reset').click();
  await page.getByRole('dialog', { name: 'Reset progress?' }).getByRole('button', { name: 'Reset progress' }).click();
  await seen('Attempts and question ratings deleted.', 'Reset');
});

test('a message said again is announced again', async ({ page }) => {
  await openProgress(page);
  const region = page.locator('[aria-label="Progress data"] + [role="status"]');
  const exportButton = page.getByRole('button', { name: 'Export', exact: true });
  await exportButton.click();
  await expect(region).toHaveText('Progress exported.');
  // A screen reader announces text that is added to the region or changes in it.
  await region.evaluate((element) => {
    let changes = 0;
    new MutationObserver((records) => {
      changes += records.filter(({ type, addedNodes }) => type === 'characterData' || [...addedNodes].some(({ textContent }) => textContent)).length;
      element.setAttribute('data-changes', String(changes));
    }).observe(element, { childList: true, characterData: true, subtree: true });
  });
  await exportButton.click();
  await expect(region).toHaveAttribute('data-changes', '1');
  await expect(region).toHaveText('Progress exported.');
});

test('Reset clears attempts and review state only after a confirm, and keeps the read marks', async ({ page }) => {
  await openQuestion(page, question);
  await rateByKeyboard(page, question, 'solid');
  await openWorkspace(page, bugReport);
  await submitStructured(page, bugReport, 'reference');
  await storeMarks(page, [core[0].id, gone]);
  const marks = await storedMarks(page);
  await openProgress(page);
  const line = async (when: string) => {
    expect(await storedMarks(page), `the read marks ${when}`).toBe(marks);
    if (showStudyInNav) await expect(studyText(page), `the Study line ${when}`).toHaveText(`1 of ${total} read`);
  };
  await line('before Reset');

  const dialog = page.getByRole('dialog', { name: 'Reset progress?' });
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await dialog.getByRole('button', { name: 'Keep progress' }).click();
  await expect(dialog).toBeHidden();
  await expect(readiness(page, kindLabel['bug-report'])).toHaveText([`1 of ${bugReports} solved`, percent(1 / bugReports)]);
  expect(Object.keys(await storedCards(page))).toEqual([question.id]);

  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await dialog.getByRole('button', { name: 'Reset progress' }).click();
  await expect(page.getByRole('status').filter({ hasText: /deleted/ })).toHaveText('Attempts and question ratings deleted.');
  await line('after Reset');
  await page.reload();
  await expect(readiness(page, kindLabel['bug-report'])).toHaveText([`0 of ${bugReports} solved`, percent(0)]);
  expect(await storedCards(page), 'review cards after Reset').toEqual({});
  await line('after a reload');

  await page.goto('questions/');
  await expect(reviewState(page, question)).toHaveText('New');
});

// The Study line from the practice and study plan, section 5, PR 4, with the core path of the Study
// redesign plan (D1, D4): core lessons read of the total and the lesson Continue opens, with the read
// marks carried in export and import.
test.describe('the Study line', () => {
  test.skip(!showStudyInNav, 'Study is out of the header, so the Progress page leaves it out');

  test('there are at least three core lessons and an extended one to read', () => {
    expect(core.length).toBeGreaterThanOrEqual(3);
    expect(reading.length).toBeGreaterThan(core.length);
  });

  test('counts core lessons read and links to the lesson to continue with, by keyboard too', async ({ page }) => {
    await openProgress(page);
    await expect(studyText(page)).toHaveText(`0 of ${total} read`);
    await expect(studyLink(page)).toHaveText(`Start: ${titleOf(core[0])}`);
    await expect(studyLink(page)).toHaveAttribute('href', `${prefix}${core[0].path}`);

    // Tab goes from the review queue to the Study link, and Enter opens the lesson.
    await page.getByRole('link', { name: 'Start review' }).focus();
    await page.keyboard.press('Tab');
    await expect(studyLink(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(`${prefix}${core[0].path}`);
    await page.getByRole('button', { name: 'Mark as read' }).click();
    await expect(page.locator('[data-study-day]')).toHaveText(/^Read on /);

    await openProgress(page);
    await expect(studyText(page)).toHaveText(`1 of ${total} read`);
    await expect(studyLink(page)).toHaveText(`Continue: ${titleOf(core[1])}`);
    await expect(studyLink(page)).toHaveAttribute('href', `${prefix}${core[1].path}`);

    // A mark for a lesson that no longer exists counts for nothing, and Continue goes on from the
    // latest mark, past the unread first lesson.
    await storeMarks(page, [core[1].id, gone]);
    await page.reload();
    await expect(studyText(page)).toHaveText(`1 of ${total} read`);
    await expect(studyLink(page)).toHaveAttribute('href', `${prefix}${core[2].path}`);

    // Extended marks never count; with every core lesson read, Continue offers the first extended lesson.
    const extended = reading.find(({ frontmatter }) => frontmatter.level === 'extended')!;
    await storeMarks(page, [...core.map(({ id }) => id), gone]);
    await page.reload();
    await expect(studyText(page)).toHaveText(`${core.length} of ${total} read`);
    await expect(studyLink(page)).toHaveText(`Continue: ${titleOf(extended)} (extended)`);
    await expect(studyLink(page)).toHaveAttribute('href', `${prefix}${extended.path}`);

    await storeMarks(page, [extended.id]);
    await page.reload();
    await expect(studyText(page)).toHaveText(`0 of ${total} read`);

    await storeMarks(page, [...reading.map(({ id }) => id), gone]);
    await page.reload();
    await expect(studyText(page)).toHaveText(`${core.length} of ${total} read`);
    await expect(studyLink(page)).toHaveText('Open Study');
    await expect(studyLink(page)).toHaveAttribute('href', `${prefix}study/`);
  });

  test('export carries the read marks, import brings them back, and a file without them keeps them', async ({ page }) => {
    await openProgress(page);
    await storeMarks(page, [core[0].id, gone]);
    await page.reload();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export' }).click();
    const data = JSON.parse(readFileSync(await (await download).path(), 'utf8'));
    await expect(page.locator('.progress-message')).toHaveText('Progress exported.');
    expect(data.study).toEqual({ version: 1, read: marked([core[0].id, gone]) });

    await page.evaluate((key) => localStorage.removeItem(key), studyKey);
    await page.reload();
    await expect(studyText(page)).toHaveText(`0 of ${total} read`);
    await importFile(page, data);
    await expect(page.getByRole('status').filter({ hasText: /^Imported/ })).toHaveText('Imported 0 attempts and 2 read marks.');
    await expect(studyText(page)).toHaveText(`1 of ${total} read`);
    const restored = await storedMarks(page);
    expect(JSON.parse(restored!)).toEqual(data.study);

    // A file from before read marks were exported leaves them as they are.
    await importFile(page, { version: 1, attempts: [] });
    await expect(page.getByRole('status').filter({ hasText: /^Imported/ })).toHaveText('Imported 0 attempts.');
    expect(await storedMarks(page)).toBe(restored);

    // So does a file whose marks are not in the right shape: nothing is imported.
    await importFile(page, { version: 1, attempts: [], study: { version: 1, read: { [core[1].id]: 'yesterday' } } });
    await expect(page.getByRole('status').filter({ hasText: /^The Study/ })).toHaveText('The Study read marks are invalid. Choose a POM Proof export.');
    await expect(studyText(page)).toHaveText(`1 of ${total} read`);
    expect(await storedMarks(page)).toBe(restored);
  });

  test('gives the page count and links to Study when a newer version of the site saved the marks', async ({ page }) => {
    const newer = JSON.stringify({ version: 2, read: {} });
    await openProgress(page);
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [studyKey, newer]);
    await page.reload();
    // The built page shows the same words, so first wait until the saved progress is on screen.
    await expect(queue(page)).toHaveText(`0 due for review, ${questions.length} new`);
    await expect(studyText(page)).toHaveText(total);
    await expect(studyLink(page)).toHaveText('Open Study');
    await expect(studyLink(page)).toHaveAttribute('href', `${prefix}study/`);

    // This page cannot read those marks, so it neither exports nor replaces them, and says so.
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export' }).click();
    expect(JSON.parse(readFileSync(await (await download).path(), 'utf8'))).not.toHaveProperty('study');
    await expect(page.locator('.progress-message')).toHaveText('Progress exported without read marks. A newer version of this site saved them. Reload the page, then export again.');
    await importFile(page, { version: 1, attempts: [], study: { version: 1, read: marked([core[0].id]) } });
    await expect(page.locator('.progress-message')).toHaveText('A newer version of this site saved your read marks. Reload the page, then import the file again.');
    expect(await storedMarks(page)).toBe(newer);
  });

  test('export says so when the saved read marks are damaged', async ({ page }) => {
    await openProgress(page);
    await page.evaluate((key) => localStorage.setItem(key, 'not json'), studyKey);
    await page.getByRole('button', { name: 'Export' }).click();
    await expect(page.locator('.progress-message')).toHaveText('Progress exported without read marks. The saved marks are damaged. Mark the pages as read again.');
  });

  test('follows marks made and imported in another tab', async ({ page }) => {
    await openProgress(page);
    const other = await page.context().newPage();
    await other.goto(core[0].path);
    await other.getByRole('button', { name: 'Mark as read' }).click();
    await expect(studyText(page)).toHaveText(`1 of ${total} read`);
    await expect(studyLink(page)).toHaveAttribute('href', `${prefix}${core[1].path}`);

    await other.goto('progress/');
    await importFile(other, { version: 1, attempts: [], study: { version: 1, read: marked([core[0].id, core[1].id]) } });
    await expect(other.getByRole('status').filter({ hasText: /^Imported/ })).toHaveText('Imported 0 attempts and 2 read marks.');
    await expect(studyText(page)).toHaveText(`2 of ${total} read`);
    await expect(studyLink(page)).toHaveAttribute('href', `${prefix}${core[2].path}`);
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('the line gives the page count and links to Study', async ({ page }) => {
      await page.goto('progress/');
      await expect(studyText(page)).toHaveText(total);
      await expect(studyLink(page)).toHaveText('Open Study');
      await expect(studyLink(page)).toHaveAttribute('href', `${prefix}study/`);
    });
  });
});

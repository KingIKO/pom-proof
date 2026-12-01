import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { progressStorageKey } from '../../src/lib/contracts';
import { difficultyLabel, kindLabel } from '../../src/lib/labels';
import { discoverProblems, root, type DiscoveredProblem } from '../support/problems';
import { openWorkspace, replaceEditor, resultPanel, submitStructured } from '../support/workspace';

const problems = discoverProblems();
const find = <K extends DiscoveredProblem['kind']>(kind: K) => {
  const problem = problems.find((candidate) => candidate.kind === kind);
  if (!problem) throw new Error(`No ${kind} problem under content/problems`);
  return problem as DiscoveredProblem & { data: Extract<DiscoveredProblem['data'], { kind: K }> };
};
const bugReport = find('bug-report');
const code = find('code');

const rows = (page: Page) => page.getByRole('table', { name: 'Practice problems' }).locator('tbody tr');
const rowFor = (page: Page, title: string) => rows(page).filter({ has: page.getByRole('link', { name: title, exact: true }) });
const result = resultPanel;

async function solveBugReport(page: Page) {
  await openWorkspace(page, bugReport);
  await submitStructured(page, bugReport, 'reference');
}

const filters = (page: Page) => page.getByRole('search', { name: 'Practice filters' });
const box = (page: Page, group: string, label: string) =>
  filters(page).getByRole('group', { name: group }).getByRole('checkbox', { name: label, exact: true });
const param = (page: Page, key: string) => new URL(page.url()).searchParams.get(key);
const shown = (page: Page) => page.getByRole('status').filter({ hasText: /^\d+ problems? shown$/ });

test('list filters are checkbox groups reflected in the URL, comma-joined, and survive a reload', async ({ page }) => {
  await page.goto('');
  await expect(rows(page)).toHaveCount(problems.length);
  await expect(shown(page)).toHaveText(`${problems.length} problems shown`);

  const sql = problems.filter((problem) => problem.kind === 'sql');
  const codeOnes = problems.filter((problem) => problem.kind === 'code');
  await box(page, 'Kind', 'SQL').check();
  await expect.poll(() => param(page, 'kind')).toBe('sql');
  await expect(rows(page)).toHaveCount(sql.length);
  await expect(rows(page).locator('.catalog-kind')).toHaveText(sql.map(() => 'SQL'));

  // A second value in one group widens the match and joins the URL value with a comma.
  await box(page, 'Kind', 'Code').check();
  await expect.poll(() => param(page, 'kind')).toBe('sql,code');
  await expect(rows(page)).toHaveCount(sql.length + codeOnes.length);
  await expect(shown(page)).toHaveText(`${sql.length + codeOnes.length} problems shown`);
  await box(page, 'Kind', 'Code').uncheck();
  await expect.poll(() => param(page, 'kind')).toBe('sql');

  // A value in another group narrows it.
  const level = sql[0].data.difficulty;
  await box(page, 'Difficulty', difficultyLabel[level]).check();
  await expect.poll(() => param(page, 'difficulty')).toBe(level);
  const both = sql.filter((problem) => problem.data.difficulty === level);
  await expect(rows(page)).toHaveCount(both.length);

  await page.reload();
  await expect(box(page, 'Kind', 'SQL')).toBeChecked();
  await expect(box(page, 'Difficulty', difficultyLabel[level])).toBeChecked();
  await expect(box(page, 'Kind', 'Code')).not.toBeChecked();
  await expect(rows(page)).toHaveCount(both.length);
  await expect(rowFor(page, sql[0].data.title)).toHaveCount(1);

  await box(page, 'Kind', 'SQL').uncheck();
  await box(page, 'Difficulty', difficultyLabel[level]).uncheck();
  await expect.poll(() => new URL(page.url()).search).not.toMatch(/[?&](?:kind|difficulty)=/);
  await expect(rows(page)).toHaveCount(problems.length);

  const search = page.getByRole('searchbox', { name: 'Search' });
  await search.fill(code.data.title);
  await expect(page).toHaveURL(/[?&]q=/);
  await expect(rows(page)).toHaveCount(1);
  await page.reload();
  await expect(search).toHaveValue(code.data.title);
  await expect(rows(page)).toHaveCount(1);
  await expect(rowFor(page, code.data.title)).toHaveCount(1);
});

test('single-value and comma-joined filter links filter the list on load', async ({ page }) => {
  const sql = problems.filter((problem) => problem.kind === 'sql');
  const easySql = sql.filter((problem) => problem.data.difficulty === 'easy');
  const sqlOrCode = problems.filter((problem) => problem.kind === 'sql' || problem.kind === 'code');
  expect(easySql.length, 'an easy SQL problem').toBeGreaterThan(0);

  // Links shared before the checkbox groups carry one value per key.
  await page.goto('?kind=sql&difficulty=easy');
  await expect(box(page, 'Kind', kindLabel.sql)).toBeChecked();
  await expect(box(page, 'Difficulty', difficultyLabel.easy)).toBeChecked();
  await expect(rows(page)).toHaveCount(easySql.length);
  await expect(rows(page).locator('.catalog-kind')).toHaveText(easySql.map(() => kindLabel.sql));

  await page.goto('?kind=sql,code');
  await expect(box(page, 'Kind', kindLabel.sql)).toBeChecked();
  await expect(box(page, 'Kind', kindLabel.code)).toBeChecked();
  await expect(rows(page)).toHaveCount(sqlOrCode.length);

  const topic = sql[0].data.topic;
  await page.goto(`?topic=${topic}`);
  await expect(rows(page)).toHaveCount(problems.filter((problem) => problem.data.topic === topic).length);
});

test('a solve marks the problem Solved in the list and a miss marks it Attempted', async ({ page }) => {
  const diagnosis = find('diagnosis');
  await page.goto('');
  await expect(rowFor(page, bugReport.data.title)).toHaveCount(1);
  await expect(rowFor(page, bugReport.data.title).locator('.catalog-status')).toHaveText('');
  await expect(rowFor(page, diagnosis.data.title).locator('.catalog-status')).toHaveText('');

  await solveBugReport(page);

  await openWorkspace(page, diagnosis);
  await submitStructured(page, diagnosis, 'decoy');

  await page.getByRole('link', { name: 'Back to practice' }).click();
  await expect(rowFor(page, bugReport.data.title).locator('.catalog-status')).toHaveText('Solved');
  await expect(rowFor(page, diagnosis.data.title).locator('.catalog-status')).toHaveText('Attempted');
  await page.reload();
  await expect(rowFor(page, bugReport.data.title).locator('.catalog-status')).toHaveText('Solved');
});

// The plan: the Editorial tab opens after the first submission or an explicit "Show editorial".
test.describe('editorial access', () => {
  // The first sentence under "What the interviewer listens for", with its Markdown markup removed.
  const editorial = readFileSync(join(root, 'content', 'editorials', `${bugReport.slug}.md`), 'utf8');
  const listensFor = /^## What the interviewer listens for[ \t]*\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(editorial)?.[1] ?? '';
  const sentence = (listensFor.trim().split(/\r?\n[ \t]*\r?\n/)[0] ?? '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/`|\*\*/g, '').replace(/\s+/g, ' ')
    .split('. ')[0].trim();
  // Astro's Markdown renders straight quotes as curly ones.
  const sentencePattern = new RegExp(sentence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/'/g, "['‘’]").replace(/"/g, '["“”]'));
  const hasSentence = () => expect(sentence.length, `${bugReport.slug}.md has a sentence under "## What the interviewer listens for"`)
    .toBeGreaterThan(20);
  const pane = (page: Page) => page.getByRole('group', { name: 'Reading pane' });
  const showEditorial = (page: Page) => pane(page).getByRole('button', { name: 'Show editorial', exact: true });
  const editorialTab = (page: Page) => pane(page).getByRole('button', { name: 'Editorial', exact: true });
  const problemHeading = (page: Page) => page.getByRole('heading', { level: 2, name: 'Problem' });

  test('a fresh page hides the editorial content and Show editorial reveals it on demand', async ({ page }) => {
    hasSentence();
    const editorialText = page.getByText(sentencePattern);
    await openWorkspace(page, bugReport);
    await expect(problemHeading(page)).toBeVisible();
    await expect(editorialText).toBeHidden();
    await expect(showEditorial(page)).toHaveAttribute('aria-pressed', 'false');

    await showEditorial(page).click();
    await expect(editorialText).toBeVisible();
    await expect(problemHeading(page)).toBeHidden();
    await expect(editorialTab(page)).toHaveAttribute('aria-pressed', 'true');

    await pane(page).getByRole('button', { name: 'Problem', exact: true }).click();
    await expect(problemHeading(page)).toBeVisible();
    await expect(editorialText).toBeHidden();
  });

  test('after a submission the editorial is offered directly and still is after a reload', async ({ page }) => {
    hasSentence();
    const editorialText = page.getByText(sentencePattern);
    await solveBugReport(page);
    await expect(editorialTab(page)).toBeVisible();
    await expect(showEditorial(page)).toHaveCount(0);
    await expect(editorialText).toBeHidden();
    await editorialTab(page).click();
    await expect(editorialText).toBeVisible();

    await page.reload();
    await expect(problemHeading(page)).toBeVisible();
    await expect(editorialTab(page)).toBeVisible();
    await expect(showEditorial(page)).toHaveCount(0);
    await editorialTab(page).click();
    await expect(editorialText).toBeVisible();
  });
});

test('progress exports, resets after a confirm, and imports', async ({ page }) => {
  await solveBugReport(page);
  await page.goto('progress/');
  const solved = page.getByText(new RegExp(`^\\d+ of ${problems.length} solved$`));
  await expect(solved).toHaveText(`1 of ${problems.length} solved`);
  const attempts = page.getByRole('table', { name: 'Recent attempts' });
  await expect(attempts.getByRole('link', { name: bugReport.data.title })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('pom-proof-progress.json');
  const exported = readFileSync(await file.path(), 'utf8');
  expect(JSON.parse(exported)).toMatchObject({ version: 1, attempts: [{ problemId: bugReport.id, score: 1 }] });
  await expect(page.getByRole('status')).toHaveText('Progress exported.');

  const dialog = page.getByRole('dialog', { name: 'Reset progress?' });
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep progress' }).click();
  await expect(dialog).toBeHidden();
  await expect(solved).toHaveText(`1 of ${problems.length} solved`);

  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await dialog.getByRole('button', { name: 'Reset progress' }).click();
  await expect(page.getByRole('status')).toHaveText('Attempts and question ratings deleted.');
  await page.reload();
  await expect(solved).toHaveText(`0 of ${problems.length} solved`);
  await expect(page.getByText('No attempts yet')).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), progressStorageKey)).toBeNull();

  const chooseFile = async (name: string, contents: string) => {
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import' }).click();
    await (await chooser).setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(contents) });
  };
  await chooseFile('pom-proof-progress.json', exported);
  await expect(page.getByRole('status')).toHaveText('Imported 1 attempt.');
  await expect(solved).toHaveText(`1 of ${problems.length} solved`);
  await page.reload();
  await expect(solved).toHaveText(`1 of ${problems.length} solved`);

  await chooseFile('other.json', JSON.stringify({ version: 2, attempts: [] }));
  await expect(page.getByRole('status')).toHaveText(/unsupported/);
  await expect(solved).toHaveText(`1 of ${problems.length} solved`);
});

test('a runaway loop stops at the time limit while the page stays responsive', async ({ page }) => {
  await openWorkspace(page, code);
  const editor = page.getByRole('textbox', { name: 'Solution code' });
  await replaceEditor(editor, `export function ${code.data.exportName}(attempts) {\n  while (true) {}\n}`);
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  const running = page.getByRole('status').filter({ hasText: /^Running/ });
  await expect(running).toBeVisible();

  // The loop runs in a worker: while it spins, typing still reaches the editor on the main thread.
  await editor.press('ControlOrMeta+End');
  await page.keyboard.insertText('\n// typed during the run');
  await expect(editor).toContainText('// typed during the run');
  await expect(running).toBeVisible();

  await expect(result(page, 'Not graded')).toHaveText(/Stopped after 2 seconds\. Look for a loop that never ends\./);
  await expect(running).toBeHidden();

  await replaceEditor(editor, code.data.reference.source);
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: /^(\d+) of \1 visible checks passed$/ })).toBeVisible();
});

test('Ctrl+Enter in the code editor runs the code without editing it', async ({ page }) => {
  await openWorkspace(page, code);
  const editor = page.getByRole('textbox', { name: 'Solution code' });
  await replaceEditor(editor, code.data.reference.source.trimEnd());
  const lines = await editor.locator('.cm-line').count();
  const passed = page.getByRole('status').filter({ hasText: /^(\d+) of \1 visible checks passed$/ });
  await expect(passed).toHaveCount(0);

  await editor.press('Control+Enter');
  await expect(passed).toBeVisible();
  await expect(editor.locator('.cm-line')).toHaveCount(lines);
});

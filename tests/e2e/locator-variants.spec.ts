import { expect, test, type Page } from '@playwright/test';
import type { Answer, GradeResult } from '../../src/lib/contracts';
import { locatorSource, type ProblemOf } from '../support/answers';
import { discoverProblems } from '../support/problems';
import { openWorkspace, resultPanel } from '../support/workspace';

type LocatorProblem = ProblemOf<'locator'>;
type Outcome = { name: string; matches: number; matchedTarget: boolean };

const problems = discoverProblems().filter((candidate): candidate is LocatorProblem => candidate.kind === 'locator');
const named = (id: string) => {
  const problem = problems.find((candidate) => candidate.id === id);
  if (!problem) throw new Error(`no problem ${id}`);
  return problem;
};
const backup = named('locator/find-backup-status');
const positional = '//ul/li[1]/span';

const input = (page: Page) => page.getByRole('textbox', { name: 'Locator expression' });
const submitButton = (page: Page) => page.getByRole('region', { name: 'Workspace' }).getByRole('button', { name: 'Submit', exact: true });
const tabs = (page: Page) => page.getByRole('tablist', { name: 'Fixtures' }).getByRole('tab');
const preview = (page: Page) => page.locator('iframe.locator-fixture:not(.locator-measurement)');
const code = (page: Page) => page.getByRole('region', { name: /^HTML, / });
const reading = (page: Page) => page.locator('.locator-reading > p').first();
const label = (name: string) => name[0].toUpperCase() + name.slice(1).replaceAll('-', ' ');
const count = (matches: number) => `${matches} ${matches === 1 ? 'match' : 'matches'}`;
const fixturesOf = ({ data }: LocatorProblem) => [data.fixture, ...data.variants.map(({ fixture }) => fixture)];
const labelsOf = ({ data }: LocatorProblem) => ['Original', ...data.variants.map(({ name }) => label(name))];

async function submit(page: Page, source: string) {
  await input(page).fill(source);
  await submitButton(page).click();
}

/** The grade the page's own hook gives, so the viewer is compared with the grader and not with itself. */
async function grade(page: Page, value: Answer<'locator'>['value']): Promise<Outcome[]> {
  const result = await page.evaluate((json) => window.__pomproof!.grade(JSON.parse(json) as Answer), JSON.stringify({ kind: 'locator', value })) as GradeResult<'locator'>;
  expect(result).toMatchObject({ status: 'graded' });
  return (result as { details: { fixtures: Outcome[] } }).details.fixtures;
}

/**
 * Whether the HTML on show, without its marks and without lines only the original has, parses to the
 * same document as the fixture. Whitespace beside a tag compares as one space, as does a run with a
 * line break in it; spaces inside text compare exactly.
 */
function shownHtmlDiffers(page: Page, fixture: string) {
  return code(page).evaluate((region, html) => {
    const copy = region.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('.locator-mark, del').forEach((part) => part.remove());
    const read = (markup: string) => {
      const { body } = new DOMParser().parseFromString(`<!doctype html><body>${markup.trim()}`, 'text/html');
      body.querySelectorAll('[data-fixture-target]').forEach((element) => element.removeAttribute('data-fixture-target'));
      const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        if (node.parentElement?.closest('pre, textarea')) continue;
        node.data = node.data.replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, ' ').replace(/[\t\f\r ]*\n[\t\n\f\r ]*/g, ' ');
      }
      return body;
    };
    const [actual, expected] = [read(copy.textContent!), read(html)];
    return actual.isEqualNode(expected) ? null : `${actual.innerHTML}\n--- fixture\n${expected.innerHTML}`;
  }, fixture);
}

/** Lines taller than one row of text, and code or page content that does not fit where it should. */
function layoutProblems(page: Page) {
  return page.evaluate(() => {
    const region = document.querySelector<HTMLElement>('.locator-code')!;
    const row = parseFloat(getComputedStyle(region).lineHeight);
    const frame = document.querySelector<HTMLIFrameElement>('iframe.locator-fixture:not(.locator-measurement)')!;
    const inside = frame.contentDocument!.documentElement;
    return [
      ...[...region.querySelectorAll<HTMLElement>('.locator-line')].filter((line) => line.getBoundingClientRect().height > row * 1.6).map((line) => `wrapped: ${line.textContent}`),
      ...(region.scrollWidth > region.clientWidth && getComputedStyle(region).overflowX !== 'auto' ? ['the HTML is cut off'] : []),
      ...(document.documentElement.scrollWidth > innerWidth ? [`the page is ${document.documentElement.scrollWidth - innerWidth}px too wide`] : []),
      ...(inside.scrollHeight > inside.clientHeight ? [`the preview is ${inside.scrollHeight - inside.clientHeight}px too short`] : []),
    ];
  });
}

test('locator problems exist', () => {
  expect(problems.length).toBeGreaterThan(0);
});

// Content decides how long the markup is and how it nests, so every problem is opened.
for (const problem of problems) {
  test(`${problem.id}: a failed submit opens what failed, and each tab shows its own fixture and grade`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openWorkspace(page, problem);
    await expect(code(page)).toHaveAccessibleName('HTML, original fixture');
    await expect(tabs(page)).toHaveCount(0);

    const source = locatorSource(problem.data.decoy);
    const outcomes = await grade(page, problem.data.decoy);
    await submit(page, source);
    await expect(resultPanel(page, 'Fail')).toBeVisible();
    await expect(tabs(page)).toHaveText(labelsOf(problem).map((name, index) =>
      `${name} ${outcomes[index].matchedTarget ? 'Pass' : 'Fail'}, ${count(outcomes[index].matches)}`));
    await expect(tabs(page).nth(outcomes.findIndex(({ matchedTarget }) => !matchedTarget))).toHaveAttribute('aria-selected', 'true');

    for (const [index, fixture] of fixturesOf(problem).entries()) {
      await test.step(labelsOf(problem)[index], async () => {
        await tabs(page).nth(index).click();
        await expect(code(page)).toHaveAccessibleName(`HTML, ${index ? labelsOf(problem)[index] : 'original fixture'}`);
        await expect(reading(page)).toHaveText(count(outcomes[index].matches));
        await expect(preview(page)).toHaveCount(1);
        await expect(preview(page)).toHaveAttribute('sandbox', 'allow-same-origin');

        expect(await shownHtmlDiffers(page, fixture), 'the shown HTML is the fixture').toBeNull();
        const region = await code(page).evaluate((element) => ({
          marks: [...element.querySelectorAll<HTMLElement>('.locator-mark')].map(({ dataset }) => dataset.mark!),
          tags: [...new Set([...element.querySelectorAll('*')].map(({ tagName }) => tagName))].sort(),
        }));
        const matched = region.marks.filter((mark) => mark === 'hit' || mark === 'wrong');
        expect(matched.length, 'marked matches').toBe(outcomes[index].matches);
        expect(region.marks.length > 0 && region.marks.every((mark) => mark === 'hit'), 'only matched targets marked').toBe(outcomes[index].matchedTarget);
        expect(region.tags.filter((tag) => !['CODE', 'DEL', 'INS', 'SPAN'].includes(tag)), 'fixture HTML shows as text').toEqual([]);
        await expect.poll(() => layoutProblems(page)).toEqual([]);

        await page.setViewportSize({ width: 320, height: 640 });
        await expect.poll(() => layoutProblems(page), { message: 'at 320px' }).toEqual([]);
        await page.setViewportSize({ width: 1280, height: 720 });
      });
    }
    expect(await page.locator('[data-fixture-target]').count(), 'fixture elements outside their frames').toBe(0);
    expect(errors, 'page errors').toEqual([]);
  });
}

test('the layout check sees a wrapped line and a preview that is too short', async ({ page }) => {
  await openWorkspace(page, backup);
  await submit(page, positional);
  await expect(tabs(page)).toHaveCount(3);
  await page.setViewportSize({ width: 320, height: 640 });
  await expect.poll(() => layoutProblems(page)).toEqual([]);
  const wrapping = await page.addStyleTag({ content: '.locator-code > code { inline-size: auto !important; } .locator-line { white-space: pre-wrap !important; overflow-wrap: anywhere; }' });
  await expect.poll(async () => (await layoutProblems(page)).join('\n')).toMatch(/wrapped: .*<span class="css-j831a"/);
  await wrapping.evaluate((node) => (node as Element).remove());
  await page.addStyleTag({ content: 'iframe.locator-fixture { block-size: 60px !important; }' });
  await expect.poll(async () => (await layoutProblems(page)).join('\n')).toMatch(/the preview is \d+px too short/);
});

test('the HTML check sees changed text and a space that the fixture does not have', async ({ page }) => {
  await openWorkspace(page, backup);
  await expect(code(page)).toBeVisible();
  const { fixture } = backup.data;
  expect(await shownHtmlDiffers(page, fixture)).toBeNull();
  expect(await shownHtmlDiffers(page, fixture.replace('Waiting for storage', 'Waiting  for storage'))).not.toBeNull();
  expect(await shownHtmlDiffers(page, fixture.replace('</strong> <span', '</strong><span'))).not.toBeNull();
});

test('before a submit only the original shows, with live matches in the preview and the HTML', async ({ page }) => {
  await openWorkspace(page, backup);
  await expect(page.getByRole('heading', { name: 'Original fixture' })).toBeVisible();
  await expect(reading(page)).toHaveText('Enter a locator to see matches.');
  await expect(code(page), 'page translation leaves the markup alone').toHaveAttribute('translate', 'no');
  await input(page).fill('//li/span');
  await expect(page.getByRole('status').filter({ hasText: '2 matches' })).toBeVisible();
  await expect(code(page).locator('.locator-mark')).toHaveText(['Match', 'Match']);
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(preview(page)).toHaveCount(1);
  expect(await page.locator('main').innerText(), 'the variants stay out of view until a submit').not.toContain('Sauvegardes');
  await input(page).fill('//li[');
  await expect(code(page).locator('.locator-mark')).toHaveCount(0);
});

test('each variant marks the target, what matched and the lines that differ, and compares with the original', async ({ page }) => {
  await openWorkspace(page, backup);
  await submit(page, positional);
  const variant = tabs(page).nth(2);
  await variant.click();
  await expect(page.getByRole('tabpanel', { name: /^Nested status caption/ })).toBeVisible();
  const line = (words: string) => code(page).locator('.locator-line').filter({ hasText: words });
  await expect(line('Waiting for storage approval').locator('.locator-mark')).toHaveText('Wrong match');
  await expect(line('Waiting for <strong>storage</strong>').locator('.locator-mark')).toHaveText('Missed target');
  await expect(page.locator('.locator-legend .locator-mark')).toHaveText(['Missed target', 'Wrong match']);
  await expect(code(page).locator('ins').filter({ hasText: 'css-v824x' })).toHaveCount(1);
  await expect(code(page).locator('del')).toHaveCount(0);

  const compare = page.getByRole('button', { name: 'Compare with original' });
  await compare.click();
  await expect(compare).toHaveAttribute('aria-pressed', 'true');
  await expect(code(page).locator('del').filter({ hasText: 'css-y417b' })).toHaveCount(1);
  expect(await shownHtmlDiffers(page, backup.data.variants[1].fixture), 'the variant is whole beside the original lines').toBeNull();
  // The choice carries to the next variant; the original has nothing to compare with.
  await tabs(page).nth(1).click();
  await expect(compare).toHaveAttribute('aria-pressed', 'true');
  await tabs(page).nth(0).click();
  await expect(compare).toHaveCount(0);
  await expect(code(page).locator('ins, del')).toHaveCount(0);
});

test('a resubmit keeps a fixture that still fails open, then moves to the next failure, and a pass stays put', async ({ page }) => {
  await openWorkspace(page, backup);
  await submit(page, positional);
  await expect(tabs(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  await tabs(page).nth(2).click();
  await submit(page, '//ul/li[2]/span');
  await expect(tabs(page)).toHaveText([/Original Fail/, /Changed sort and spacing Pass/, /Nested status caption Pass/]);
  await expect(tabs(page).nth(0)).toHaveAttribute('aria-selected', 'true');
  await submit(page, "//li[strong='Billing']/span");
  await expect(tabs(page).nth(2)).toContainText('Fail, 0 matches');
  await expect(tabs(page).nth(0)).toHaveAttribute('aria-selected', 'true');
  await tabs(page).nth(2).click();

  // Marks on a variant belong to the submitted locator while the next one is being typed.
  await input(page).fill('//li/span');
  await expect(reading(page)).toHaveText('Last submit: 0 matches');
  await expect(code(page).locator('.locator-mark')).toHaveText(['Missed target']);
  await submit(page, locatorSource(backup.data.reference));
  await expect(resultPanel(page, 'Pass')).toBeVisible();
  await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
  await expect(code(page).locator('.locator-mark')).toHaveText(['Matched target']);
});

test('a locator that cannot be graded shows no grade on any fixture', async ({ page }) => {
  await openWorkspace(page, backup);
  await submit(page, '//li[');
  await expect(resultPanel(page, 'Not graded')).toBeVisible();
  await expect(tabs(page)).toHaveText([/Not graded/, /Not graded/, /Not graded/]);
  await tabs(page).nth(1).click();
  await expect(code(page).locator('ins').first()).toBeVisible();
  await expect(page.locator('.locator-mark')).toHaveCount(0);
});

test('keyboard: the arrow keys, Home and End move through the fixtures, and Tab goes on to the HTML', async ({ page }) => {
  await openWorkspace(page, backup);
  await submit(page, positional);
  await expect(tabs(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  await submitButton(page).focus();
  await page.keyboard.press('Tab');
  await expect(tabs(page).nth(1)).toBeFocused();
  for (const [key, at] of [['ArrowRight', 2], ['ArrowRight', 0], ['ArrowLeft', 2], ['ArrowUp', 1], ['ArrowDown', 2], ['Home', 0], ['End', 2]] as const) {
    await page.keyboard.press(key);
    await expect(tabs(page).nth(at), key).toBeFocused();
    await expect(tabs(page).nth(at), key).toHaveAttribute('aria-selected', 'true');
  }
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Compare with original' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(code(page).locator('del').first()).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(code(page)).toBeFocused();
});

for (const key of ['Enter', 'Space'] as const) {
  test(`focus stays on Submit after ${key} runs the locator, and in the field after Enter there`, async ({ page }) => {
    await openWorkspace(page, backup);
    await input(page).fill(positional);
    await submitButton(page).focus();
    await page.keyboard.press(key);
    await expect(resultPanel(page, 'Fail')).toBeVisible();
    await expect(submitButton(page)).toBeFocused();
    await input(page).fill(locatorSource(backup.data.reference));
    await input(page).press('Enter');
    await expect(resultPanel(page, 'Pass')).toBeVisible();
    await expect(input(page)).toBeFocused();
  });
}

test('forced colors: the open tab is told apart by its border, and each graded mark by its border style', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await openWorkspace(page, backup);
  await submit(page, positional);
  await expect(page.locator('.locator-legend .locator-mark')).toHaveCount(2);
  // The bar is under the tab beside its neighbours, and at its start once the tabs stack.
  for (const [width, side] of [[1280, 'borderBlockEndColor'], [360, 'borderInlineStartColor']] as const) {
    await page.setViewportSize({ width, height: 800 });
    const bars = await tabs(page).evaluateAll((list, edge) => list.map((tab) => getComputedStyle(tab)[edge]), side);
    expect(bars[1], `the open tab at ${width}px`).not.toBe(bars[0]);
    expect(bars[2], `the closed tabs at ${width}px`).toBe(bars[0]);
  }
  expect(await page.locator('.locator-legend .locator-mark').evaluateAll((marks) => marks.map((mark) => getComputedStyle(mark).borderTopStyle))).toEqual(['dashed', 'double']);
});

// On a slow device a preview mounts while its frame is still parsing and reads a null document body.
// Measured 2026-11-26 on the Phase 2 live site and the Phase 3 tree, 16 runs each at 8 workers:
// 16 of 16 at a 4x CPU slowdown, 5 of 16 at none. Opening every tab mounts every frame.
test('on a slow CPU every fixture preview reads its frame after a submit, without page errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await openWorkspace(page, backup);
  await submit(page, locatorSource(backup.data.reference));
  await expect(resultPanel(page, 'Pass')).toBeVisible();
  for (const index of [1, 2, 0]) {
    await tabs(page).nth(index).click();
    await expect(code(page).locator('.locator-mark'), `tab ${index}`).toHaveText(['Matched target']);
    await expect(reading(page)).toHaveText('1 match');
  }
  expect(errors, 'page errors').toEqual([]);
});

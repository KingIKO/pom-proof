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
const hiddenNote = (hidden: number) => (hidden ? `. ${hidden} ${hidden === 1 ? 'is' : 'are'} hidden in the preview.` : '');
const jump = (page: Page) => page.getByRole('link', { name: 'See what failed' });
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
    copy.querySelectorAll('.locator-mark, .locator-indent, del').forEach((part) => part.remove());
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

/**
 * Where the marks are, as [element's place in the document, mark]. In the HTML that is the start tag
 * the mark sits on, read back by parsing the HTML on show; in the preview it is the outlined element.
 */
async function markedElements(page: Page) {
  const html = await code(page).evaluate((region) => {
    const copy = region.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('.locator-indent, del').forEach((part) => part.remove());
    copy.querySelectorAll<HTMLElement>('.locator-mark').forEach((mark) => {
      const tag = mark.nextElementSibling;
      if (/^<\w/.test(tag?.textContent ?? '')) tag!.textContent += ` data-marked="${mark.dataset.mark}"`;
      mark.remove();
    });
    const { body } = new DOMParser().parseFromString(`<!doctype html><body>${copy.textContent!.trim()}`, 'text/html');
    return [...body.querySelectorAll('*')].flatMap((element, index) => (element.hasAttribute('data-marked') ? [[index, element.getAttribute('data-marked')]] : []));
  });
  const outlined = await preview(page).evaluate((frame) => {
    const doc = (frame as HTMLIFrameElement).contentDocument!;
    const all = [...doc.body.querySelectorAll('*')];
    const targets = doc.getAnimations().map((animation) => (animation.effect as KeyframeEffect).target!);
    return {
      places: targets.map((target) => all.indexOf(target)).sort((a, b) => a - b),
      hidden: targets.filter((target) => !target.checkVisibility()).length,
    };
  });
  return { html, ...outlined };
}

/** The places of the elements the problem asks for, read from the fixture's own source. */
const targetPlaces = (page: Page, fixture: string, target: string) => page.evaluate(([html, selector]) => {
  const { body } = new DOMParser().parseFromString(`<!doctype html><body>${html}`, 'text/html');
  return [...body.querySelectorAll('*')].flatMap((element, index) => (element.matches(selector) ? [index] : []));
}, [fixture, target] as const);

/** Opens a problem with another original fixture, for markup no problem has yet: in the page's data and in the preview the server drew. */
async function openWithFixture(page: Page, problem: LocatorProblem, fixture: string) {
  const escaped = (text: string, characters: RegExp) => text.replace(characters, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
  const copies = [
    (text: string) => escaped(JSON.stringify(text).slice(1, -1), /[&<>"']/g),
    (text: string) => escaped(text, /[&<"]/g),
  ];
  let found: boolean[] = [];
  await page.route(`**/${problem.path}`, async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    found = copies.map((copy) => body.includes(copy(problem.data.fixture)));
    for (const copy of copies) body = body.replaceAll(copy(problem.data.fixture), () => copy(fixture));
    await route.fulfill({ response, body });
  });
  await openWorkspace(page, problem);
  expect(found, 'both copies of the fixture were in the page').toEqual([true, true]);
}

/** Lines taller than one row of text, and code or page content that does not fit where it should. */
function layoutProblems(page: Page) {
  return page.evaluate(() => {
    const region = document.querySelector<HTMLElement>('.locator-code')!;
    const row = parseFloat(getComputedStyle(region).lineHeight);
    const frame = document.querySelector<HTMLIFrameElement>('iframe.locator-fixture:not(.locator-measurement)')!;
    // A tab that opens puts in a new preview, whose document has no root element until it loads. Reading it
    // then would throw, and `expect.poll` does not try again after that.
    const { URL: source, readyState, documentElement: inside } = frame.contentDocument!;
    if (source !== 'about:srcdoc' || readyState !== 'complete') return ['the preview is loading'];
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
        await expect(reading(page)).toHaveText(/^\d+ match/);
        const marked = await markedElements(page);
        await expect(reading(page)).toHaveText(count(outcomes[index].matches) + hiddenNote(marked.hidden));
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
        expect(marked.html.map(([place]) => place), 'each mark sits on the tag of an outlined element').toEqual(marked.places);
        expect(marked.html.filter(([, mark]) => mark !== 'wrong').map(([place]) => place), 'the targets are marked')
          .toEqual(await targetPlaces(page, fixture, problem.data.target));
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

test('markup that formatting could change is shown as it is, and its marks sit on the right tags', async ({ page }) => {
  const fixture = [
    '<section aria-label="Notes">',
    '  <pre>\n\n  one <b>two\n    three</b>  four\n</pre>',
    '  <template><p>Draft <b>copy</b></p></template>',
    '  <svg viewBox="0 0 4 4"><linearGradient id="g"></linearGradient></svg>',
    '  <textarea>\n\n note</textarea>',
    '  <p>Waiting <i>for</i> storage</p>',
    '</section>',
  ].join('\n');
  await openWithFixture(page, backup, fixture);
  await expect(code(page)).toContainText('<p>Draft <b>copy</b></p>');
  expect(await shownHtmlDiffers(page, fixture)).toBeNull();
  for (const [source, tag] of [['//b', '<b'], ['//i', '<i'], ['//textarea', '<textarea']]) {
    await input(page).fill(source);
    await expect(code(page).locator('.locator-mark + span'), source).toHaveText([tag]);
    const marked = await markedElements(page);
    expect(marked.html.map(([place]) => place), source).toEqual(marked.places);
  }
});

test('copied HTML keeps its indentation and leaves the marks out', async ({ page }) => {
  await openWorkspace(page, backup);
  await input(page).fill('//li/span');
  await expect(code(page).locator('.locator-mark')).toHaveCount(2);
  // The selection's text is what a copy takes; the clipboard itself belongs to whoever is using the machine.
  const copied = await code(page).evaluate((region) => {
    getSelection()!.selectAllChildren(region);
    return getSelection()!.toString().replaceAll('\r\n', '\n').trimEnd().split('\n');
  });
  expect(copied).toEqual([
    '<section aria-label="Backup jobs">',
    '  <h2>Daily backups</h2>',
    '  <ul class="css-y417b">',
    '    <li>',
    '      <strong>Warehouse</strong>',
    '      <span class="css-j831a">Waiting for storage</span>',
    '    </li>',
    '    <li>',
    '      <strong>Billing</strong>',
    '      <span class="css-j831a">Complete</span>',
    '    </li>',
    '  </ul>',
    '</section>',
  ]);
});

test('a match the preview does not draw is said beside the count', async ({ page }) => {
  await openWorkspace(page, named('locator/open-live-branch-calendar'));
  await submit(page, "page.locator('button')");
  await expect(tabs(page)).toHaveCount(3);
  await tabs(page).nth(1).click();
  await expect(reading(page)).toHaveText(/^\d+ matches\. 1 is hidden in the preview\.$/);
  await expect(code(page).locator('.locator-mark').first()).toBeVisible();
  await openWithFixture(page, backup, '<ul><li hidden>a</li><li style="display:none">b</li><li>c</li></ul>');
  await input(page).fill('//li');
  await expect(reading(page)).toHaveText('3 matches. 2 are hidden in the preview.');
});

test('the original says when its count is for a locator that has not been submitted', async ({ page }) => {
  await openWorkspace(page, backup);
  await submit(page, positional);
  await tabs(page).nth(0).click();
  await expect(reading(page)).toHaveText('1 match');
  await input(page).fill('//li/span');
  await expect(reading(page)).toHaveText('Not submitted: 2 matches');
  await expect(tabs(page).nth(0)).toContainText('Pass, 1 match');
  await input(page).fill(positional);
  await expect(reading(page)).toHaveText('1 match');
});

test('on a phone a fail offers a way to the fixtures, and nothing moves by itself', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await openWorkspace(page, backup);
  await input(page).fill(positional);
  await input(page).press('Enter');
  await expect(resultPanel(page, 'Fail')).toBeVisible();
  await expect(tabs(page)).toHaveCount(3);
  await expect(input(page)).toBeFocused();
  await expect(input(page)).toBeInViewport();
  await expect(preview(page)).not.toBeInViewport();

  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(jump(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tabs(page).nth(1)).toBeFocused();
  await expect(tabs(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  for (const part of [tabs(page).nth(0), tabs(page).nth(2), preview(page)]) await expect(part).toBeInViewport({ ratio: 1 });
  expect(new URL(page.url()).hash, 'the address stays the same').toBe('');

  // The link goes to the fixture that is open, also after another one was chosen.
  await tabs(page).nth(2).click();
  await jump(page).click();
  await expect(tabs(page).nth(2)).toBeFocused();
  await submit(page, locatorSource(backup.data.reference));
  await expect(resultPanel(page, 'Pass')).toBeVisible();
  await expect(jump(page)).toHaveCount(0);
  await submit(page, '//li[');
  await expect(resultPanel(page, 'Not graded')).toBeVisible();
  await expect(jump(page)).toHaveCount(0);

  await submit(page, positional);
  await expect(jump(page)).toBeVisible();
  for (const [width, shown] of [[767, true], [768, false], [1280, false]] as const) {
    await page.setViewportSize({ width, height: 760 });
    await expect(jump(page), `at ${width}px`).toBeVisible({ visible: shown });
  }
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
  // Two locators that fail every variant, with different counts, so each reading is known to be the new one.
  for (const [source, matches] of [['//li/span', 2], [positional, 1]] as const) {
    await submit(page, source);
    await expect(tabs(page).nth(1)).toContainText(`Fail, ${count(matches)}`);
    await expect(reading(page)).toHaveText(count(matches));
    await expect(tabs(page).nth(2), source).toHaveAttribute('aria-selected', 'true');
  }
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

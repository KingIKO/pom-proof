import { expect, test, type Page } from '@playwright/test';
import { drawingProblems, type BlocksData, type TimelineData } from '../support/diagram-drawing';
import { openAt, tightestWide, withScrollbars } from '../support/diagrams';
import { discoverStudyPages } from '../support/study';

// The timeline and blocks kinds on their Study pages (diagram spec, Timeline and Blocks): what a screen
// reader gets, and that the drawing checks report planted faults. study.spec.ts checks placement and
// caption for every kind, and study-diagrams.spec.ts checks fit and drawing.

test.use(withScrollbars);

const figures = discoverStudyPages().flatMap(({ path, frontmatter }) =>
  (Array.isArray(frontmatter.diagrams) ? frontmatter.diagrams as Array<TimelineData | BlocksData> : []).map((figure) => ({ path, figure })));
const drawn = figures.filter(({ figure }) => figure.type === 'timeline' || figure.type === 'blocks');
const waiting = 'study/automation-fundamentals/waiting-and-synchronisation/';
const retrying = 'study/automation-fundamentals/assertions-that-retry/';
const fixtures = 'study/framework-design/fixtures-and-setup/';
const pageObjects = 'study/framework-design/page-object-model/';
const independence = 'study/automation-fundamentals/test-independence/';
const why = 'study/testing-foundations/why-we-test/';
const data = 'study/framework-design/test-data/';
const rows = 'study/framework-design/parameterised-tests/';

const tidy = (texts: string[]) => texts.map((text) => text.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim());

const open = (page: Page, path: string, width: number) => openAt(page, path, { width, text: 100 });

test('a Study page has a timeline and a Study page has blocks', () => {
  expect(new Set(drawn.map(({ figure }) => figure.type))).toEqual(new Set(['timeline', 'blocks']));
});

for (const width of [1280, 320]) {
  test(`the waiting page timeline says each bar's start, end and outcome at ${width}px`, async ({ page }) => {
    await open(page, waiting, width);
    const figure = page.locator('figure[data-diagram="timeline"]');
    await expect(figure.getByRole('list')).toHaveCount(2);
    const rows = async (name: string) => tidy(await figure.getByRole('list', { name, exact: true }).getByRole('listitem').allTextContents());
    expect(await rows('Fast run')).toEqual(['Fixed pause, from the start, ends after App ready, Wastes time', 'Condition wait, from the start, ends at App ready']);
    expect(await rows('Slow run')).toEqual(['Fixed pause, from the start, ends before App ready, Too short', 'Condition wait, from the start, ends at App ready']);
    // No image and no second copy: what is drawn without words is hidden.
    await expect(figure.locator('svg, img, [role="img"]')).toHaveCount(0);
    await expect(figure.getByText('Time →')).toHaveAttribute('aria-hidden', 'true');
    expect(await figure.textContent(), 'no duration').not.toMatch(/\d\s*(?:ms|s|seconds?)\b/);
  });

  test(`the retry page timeline says its states in order and what each assertion reads at ${width}px`, async ({ page }) => {
    for (const text of [100, 200] as const) {
      await openAt(page, retrying, { width, text });
      const figure = page.locator('figure[data-diagram="timeline"]');
      await expect(figure.getByRole('list')).toHaveCount(2);
      const items = (name: string) => figure.getByRole('list', { name, exact: true }).getByRole('listitem');
      const read = async (name: string) => items(name).evaluateAll((parts) => parts.map((part) => (part as HTMLElement).innerText.replace(/\s+/g, ' ').trim()));
      expect(await read('Status text')).toEqual(['Draft', 'Saving', 'Order saved']);
      // Read once at each size. Only where the rows stack do the words of the short bar show.
      const stop = width === 320 && text === 200 ? '' : '.';
      expect(await read('Reading again sees the change')).toEqual([
        `One-time assertion One read, during Saving${stop} No match, fails`,
        'Retrying assertion Reads again and again Match, passes',
      ]);
      await expect(figure.locator('svg, img, [role="img"], [tabindex], a, button')).toHaveCount(0);
      await expect(figure.getByText('Time →')).toHaveAttribute('aria-hidden', 'true');
      expect(await figure.textContent(), 'no duration').not.toMatch(/\d/);
    }
  });

  test(`the fixtures page timeline says the worker and tests of every bar at ${width}px`, async ({ page }) => {
    await open(page, fixtures, width);
    const figure = page.locator('figure[data-diagram="timeline"]');
    await expect(figure.getByRole('list')).toHaveCount(1);
    // The lane has no name of its own, so the figure's title names its list.
    const rows = figure.getByRole('list', { name: 'Scope sets how long a fixture lives', exact: true }).getByRole('listitem');
    expect(tidy(await rows.allTextContents())).toEqual([
      'Test or function, Worker 1, Test 1 only, Worker 1, Test 2 only, Worker 2, Test 3 only, Worker 2, Test 4 only',
      'Worker Playwright, Worker 1, from Test 1 to Test 2, Worker 2, from Test 3 to Test 4',
      'Session pytest-xdist, Worker 1, from Test 1 to Test 2, Worker 2, from Test 3 to Test 4',
    ]);
    // The heads are drawn for the eye: every bar already says its worker and tests.
    await expect(figure.locator('.dg-time-heads')).toHaveAttribute('aria-hidden', 'true');
    await expect(figure.getByText('Time →')).toHaveCount(0);
    await expect(figure.locator('svg, img, [role="img"], [tabindex], a, button')).toHaveCount(0);
  });

  test(`the shared database blocks say each box, its parts and its link at ${width}px`, async ({ page }) => {
    await open(page, independence, width);
    const figure = page.locator('figure[data-diagram="blocks"]');
    expect(tidy(await figure.locator('.dg-box-title').allTextContents())).toEqual(['Test A, uses Server database', 'Test B, uses Server database', 'Server database']);
    expect(tidy(await figure.locator('.dg-part > span').allTextContents())).toEqual(['Browser context', 'Browser context', 'Order for Test A', 'Order for Test B']);
    expect(tidy(await figure.locator('.dg-part-items > li').allTextContents())).toEqual(['Cookies', 'Storage', 'Cookies', 'Storage']);
    // Containment is in the markup: each box is a list item that holds the list of its parts.
    const boxes = await figure.locator('.dg-box').evaluateAll((elements) => elements.map((element) => ({
      role: element.tagName, parts: [...element.querySelectorAll('.dg-part')].every((part) => part.closest('ul')!.closest('li') === element),
    })));
    expect(boxes).toEqual(Array(3).fill({ role: 'LI', parts: true }));
    await expect(figure.locator('svg, img, [role="img"]')).toHaveCount(0);
  });

  test(`the page object blocks say each panel, box and link at ${width}px`, async ({ page }) => {
    await open(page, pageObjects, width);
    const figure = page.locator('figure[data-diagram="blocks"]');
    const before = figure.getByRole('group', { name: 'Each test holds the locator', exact: true });
    const after = figure.getByRole('group', { name: 'Tests call one page object', exact: true });
    const boxes = async (panel: typeof before) => tidy(await panel.locator('.dg-box-title').allTextContents());
    expect(await boxes(before)).toEqual(['Test 1', 'Test 2', 'Test 3']);
    expect(await boxes(after)).toEqual(['Test 1, calls Sign-in page object', 'Test 2, calls Sign-in page object', 'Test 3, calls Sign-in page object', 'Sign-in page object']);
    for (const [panel, result] of [[before, '3 edits'], [after, '1 edit']] as const) {
      await expect(panel.locator('.dg-result')).toHaveText(result);
      // The result is the number of copies of the locator the panel draws.
      await expect(panel.getByRole('listitem').filter({ hasText: /^\s*Button locator\s*$/ })).toHaveCount(Number(result[0]));
    }
    await expect(figure.getByText(/[→↓]/).and(page.locator(':not([aria-hidden="true"] *, [aria-hidden="true"])'))).toHaveCount(0);
    await expect(figure.locator('svg, img, [role="img"]')).toHaveCount(0);
  });

  for (const [path, title, steps] of [
    [why, 'From root cause to failure', [
      'Root cause, Rules “Slots until 12:00” Unclear cutoff',
      'Error, Developer “12:00 is too late” Misread rule',
      'Defect, Code slot < 12:00 Wrong comparison',
      'Failure, User “12:00 unavailable” Turned away',
    ]],
    [data, 'One ID from setup to cleanup', [
      'Create, API POST /api/reports Returns ID 42',
      'Check, Browser Open /reports/42 Shows Archived',
      'Delete, API DELETE /api/reports/42 Even if the check fails',
    ]],
  ] as const) {
    test(`the steps of "${title}" are one ordered list, read once at ${width}px`, async ({ page }) => {
      await open(page, path, width);
      const figure = page.locator('figure[data-diagram="blocks"]');
      await expect(figure.getByRole('list')).toHaveCount(1);
      const list = figure.getByRole('list', { name: title, exact: true });
      expect(await list.evaluate((element) => element.tagName)).toBe('OL');
      // The arrows are list items only for the eye.
      expect(tidy(await list.getByRole('listitem').evaluateAll((items) => items.map((item) => {
        const texts = [...item.querySelectorAll('.dg-chain-head, .dg-chain-body > div')].map((part) => part.textContent!);
        return texts.join(' ');
      })))).toEqual(steps);
      await expect(figure.getByText(/[→↓]/).and(page.locator(':not([aria-hidden="true"] *, [aria-hidden="true"])'))).toHaveCount(0);
      await expect(figure.locator('svg, img, [role="img"], [tabindex], a, button')).toHaveCount(0);
    });
  }

  test(`the two reports say each test and its result at ${width}px`, async ({ page }) => {
    await open(page, rows, width);
    const figure = page.locator('figure[data-diagram="blocks"]');
    for (const [name, lines, result] of [
      ['A loop inside one test', ['delivery fee, Failed'], '1 row ran'],
      ['One test per row', ['delivery fee: just under the free limit, Failed', 'delivery fee: exactly at the free limit, Passed'], '2 rows ran'],
    ] as const) {
      const panel = figure.getByRole('group', { name, exact: true });
      expect(tidy(await panel.getByRole('list').getByRole('listitem').allTextContents())).toEqual(lines);
      await expect(panel.locator('.dg-result')).toHaveText(result);
      // The result line counts the lines of the report, because each line is one row that ran.
      expect(Number(result[0])).toBe(lines.length);
    }
    await expect(figure.locator('svg, img, [role="img"], [tabindex], a, button')).toHaveCount(0);
  });
}

test.describe('the drawing checks', () => {
  for (const [name, path, width, css, message] of [
    ['a bar that stops short of its moment', waiting, 1280, '[data-strong] > .dg-span { margin-inline-end: 24px !important; }', /a bar of "Condition wait" ends -\d+px off the scale/],
    ['a lane on its own scale', waiting, 1280, '.dg-lane + .dg-lane { --dg-scale: repeat(12, minmax(0, 1fr)); }', /off the scale/],
    ['a scale 2px into the card padding', waiting, 1280, '.dg-timeline { margin-inline-end: -2px; }', /the scale runs past the card padding/],
    ['a moment off its place', waiting, 1280, '.dg-moment-line { translate: 8px; }', /"App ready" stands 8px off its place/],
    ['a moment that stops after one row', waiting, 1280, '.dg-moment-line { block-size: 60px; }', /"App ready" does not run through its rows/],
    ['a moment label on the wrong side', waiting, 1280, '.dg-moment { translate: -90px; }', /the label "App ready" is on the wrong side/],
    ['an outcome away from its bar', waiting, 1280, '.dg-outcome { translate: -200px; }', /"Wastes time" is not right after its bar/],
    ['an outcome across the moment', waiting, 320, '.dg-outcome { white-space: nowrap; }', /"Too short" runs into the moment/],
    ['a row name across its bars', waiting, 320, '.dg-row-name { white-space: nowrap; }', /"Condition wait" runs into its bars/],
    ['a strong row told apart by nothing but its fill', waiting, 1280, '.dg-row-name > span { font-weight: 400 !important; }', /"Condition wait" has the wrong weight/],
    ['bars under 32px', waiting, 1280, '.dg-span { min-block-size: 12px !important; block-size: 12px; align-self: center !important; }', /a bar of "Fixed pause" is 12px tall/],
    ['a state line off its place', retrying, 1280, '.dg-state-lines > span { translate: 6px; }', /the line before Saving stands 6px off its place/],
    ['a state line that stops after one row', retrying, 1280, '.dg-state-lines { block-size: 90px; }', /the line before Order saved does not run through the strip and its rows/],
    ['a 1px state line', retrying, 360, '.dg-state-lines > span { border-inline-start-width: 1px !important; }', /the line before Saving is not a 2px line/],
    ['states that do not meet', retrying, 1280, '.dg-state-strip { column-gap: 4px; }', /the states are not one strip/],
    ['a short bar that starts too late', retrying, 1280, '.dg-read[data-length="short"] { margin-inline-start: 12% !important; }', /the bar of "One-time assertion" starts \d+px off its place/],
    ['a long bar that stops before the change', retrying, 360, '.dg-read[data-length="long"] { margin-inline-end: 52% !important; }', /the bar of "Retrying assertion" ends -\d+px off its place/],
    ['words across a state line', retrying, 320, '.dg-read[data-length="long"] { padding-inline-end: 0 !important; } .dg-read-words { white-space: nowrap; }', /the words of "Retrying assertion" leave the second state[\s\S]*a line runs through "Reads again and again"/],
    ['words drawn in the short bar', retrying, 1280, '.dg-read-words { display: inline !important; }', /the words of "One-time assertion" are drawn in a short bar/],
    ['an outcome past its state', retrying, 320, '.dg-read-outcome { white-space: nowrap; } .dg-read-outcome > b { display: inline !important; }', /"No match" runs \d+px past its state/],
    ['an outcome under its bar on a time scale', retrying, 1280, '.dg-read-outcome { translate: 0 60px; }', /"No match" is not right after its bar/],
    ['a name under a state line', retrying, 360, '.dg-state-name { background: none !important; }', /a line runs through "One-time assertion"/],
    ['a name that runs into its bar', retrying, 360, '.dg-state-row > .dg-state-name { translate: 0 24px; }', /"One-time assertion" runs into its bar/],
    ['bars under 40px', retrying, 1280, '.dg-read { min-block-size: 1rem !important; align-self: center; }', /the bar of "One-time assertion" is \d+px tall/],
    ['a strong assertion told apart by nothing but its fill', retrying, 1280, '.dg-state-row > .dg-state-name { font-weight: 500 !important; }', /"Retrying assertion" has the wrong weight/],
    ['a result told apart by nothing', retrying, 1280, '.dg-read-outcome > b { font-weight: 400 !important; }', /"fails" is not bold/],
    ['a group head off its columns', fixtures, 1280, '.dg-time-group { translate: 40px; }', /"Worker 1" is not over its columns/],
    ['a tick off its column', fixtures, 1280, '.dg-time-head:not(.dg-time-group) { translate: 10px; }', /tick 1 is not over its column/],
    ['groups with no gap between them', fixtures, 320, '.dg-timeline { --dg-scale: repeat(4, minmax(0, 1fr)) !important; }', /a bar of "\w+" (?:starts|ends) -?\d+px off the scale/],
    ['a part that does not stand out in its strong box', independence, 1280, '.dg-box[data-strong] .dg-part { background: none !important; }', /"Order for Test A" in "Server database" has the wrong emphasis/],
    ['a box wider than its neighbours', pageObjects, 1280, '.dg-box:first-child { margin-inline-end: 12px !important; }', /row 1 has uneven boxes/],
    ['a part outside its box', pageObjects, 1280, '.dg-part { translate: 0 60px; }', /"Button locator" is not inside "Test 1"/],
    ['a word past its part, with the wide paddings in the tightest wide layout', pageObjects, tightestWide.width, '.dg-box { padding: 12px !important; } .dg-part { padding: 8px 12px !important; }', /"Button locator" runs out of its part in "Test 1"/],
    ['a word in the padding of its part, with the wide paddings at 1024px', pageObjects, 1024, '.dg-box { padding: 12px !important; } .dg-part { padding: 8px 12px !important; }', /"Button locator" runs out of its part in "Test 1"/],
    ['a title past its box', pageObjects, 1280, '.dg-box-title { white-space: nowrap; text-indent: 6rem; }', /"Test 1" runs out of its box/],
    ['an arrow off its box', pageObjects, 1280, '.dg-arrows-down { translate: 30px; }', /no arrow runs from "Test 1" to "Sign-in page object"/],
    ['result lines that are not level', pageObjects, 1280, '.dg-panel { align-content: start; grid-template-rows: auto auto auto !important; }', /the result lines are not level/],
    ['panels side by side on a phone', pageObjects, 360, '.dg-panels { grid-template-columns: 1fr 1fr !important; }', /the panels are not stacked/],
    ['a strong part told apart by nothing but its fill', pageObjects, 1280, '.dg-part, .dg-part * { font-weight: 400 !important; }', /"Button locator" in "Test 1" has the wrong emphasis/],
    ['steps of different widths', why, 1280, '.dg-chain-step:first-child { margin-inline-end: 12px !important; }', /"Error" does not stand beside "Root cause"/],
    ['steps side by side on a phone', why, 360, '.dg-chain { grid-template-columns: var(--dg-tracks) !important; }', /"Error" does not stand under "Root cause"/],
    ['an arrow that touches a step', why, 1280, '.dg-chain > .dg-arrow-across { translate: 12px; }', /the arrow after "Root cause" does not stand between its steps/],
    ['an arrow across on a phone', why, 360, '.dg-chain > .dg-arrow-across > :first-child { display: inline !important; } .dg-chain > .dg-arrow-across > :last-child { display: none !important; }', /the arrow after "Root cause" points the wrong way/],
    ['a missing arrow', why, 1280, '.dg-chain > .dg-arrow-across:nth-child(4) { visibility: hidden; }', /2 arrows between 4 steps/],
    ['a body under its head on a phone', why, 360, '.dg-chain-step { grid-template: auto auto / minmax(0, 1fr) !important; }', /the body of "Root cause" is in the wrong place/],
    ['a step with no edge', why, 1280, '.dg-chain-step { border-color: transparent !important; }', /"Root cause" has no 1px edge/],
    ['a step name that does not stand out', why, 1280, '.dg-chain-head { font-weight: 400 !important; }', /"Root cause" has the wrong weight/],
    ['a step body with no fill', why, 1280, '.dg-chain-body { background: none !important; }', /"Root cause" has the wrong fill/],
    ['words past their step in the tightest wide layout', why, tightestWide.width, '.dg-chain-body { white-space: nowrap; padding-inline: 24px !important; }', /"“Slots until 12:00”" runs out of its part in "Root cause"/],
    ['a body past its step', why, 1280, '.dg-chain-body { inline-size: 10rem; }', /the body of "Root cause" is in the wrong place/],
    ['words past their step on a phone', data, 320, '.dg-chain-shows { white-space: nowrap; padding-inline-start: 3rem; }', /"Open \/reports\/42" runs out of its part in "Check"/],
    ['a mark that is only bold', data, 1280, '.dg-chain-mark { background: none !important; color: inherit !important; }', /the mark of "Create" is not a filled box/],
    ['a mark that breaks', data, 1280, '.dg-chain-mark { word-break: break-all; display: inline; letter-spacing: 12rem; }', /the mark of "Create" breaks over two lines/],
    ['a failed line that does not stand out', rows, 1280, '.dg-report > li { background: none !important; }', /"delivery fee" has the wrong fill/],
    ['a failure told apart by nothing but its fill', rows, 1280, '.dg-report-result { font-weight: 400 !important; }', /"delivery fee" has the wrong emphasis/],
    ['a result beside its title', rows, 1280, '.dg-report > li { grid-template-columns: auto 1fr !important; }', /Failed is not at the end of "delivery fee"/],
    ['report lines under 44px', rows, 1280, '.dg-report > li { min-block-size: 0 !important; padding-block: 2px !important; }', /"delivery fee" is \d+px tall/],
    ['report lines that touch', rows, 1280, '.dg-report { gap: 0 !important; }', /"delivery fee: exactly at the free limit" is not 2px under the line before/],
    ['a title past its line', rows, 320, '.dg-report > li > span { white-space: nowrap; }', /"delivery fee: just under the free limit" runs out of its line|Failed is not at the end of "delivery fee: just under the free limit"/],
    ['a report with no edge', rows, 1280, '.dg-report { border-color: transparent !important; }', /the report of "A loop inside one test" has no 1px edge/],
  ] as const) {
    test(`report ${name}`, async ({ page }) => {
      const type = ([pageObjects, independence, why, data, rows] as string[]).includes(path) ? 'blocks' : 'timeline';
      const { figure } = drawn.find((entry) => entry.path === path && entry.figure.type === type)!;
      await open(page, path, width);
      expect(await drawingProblems(page, figure)).toEqual([]);
      await page.addStyleTag({ content: css });
      expect((await drawingProblems(page, figure)).join('\n')).toMatch(message);
    });
  }

  for (const [name, width, text, css, message] of [
    ['heads that overlap', 320, 200, '.dg-time-grid > .dg-time-group { grid-area: 1 / 1 !important; justify-self: start !important; }', /the group heads share one line only from 8.5rem[\s\S]*"Worker 1" overlaps "Worker 2"/],
    ['a last head over its own columns below 8.5rem', 320, 200, '.dg-time-group:last-child { justify-self: start !important; }', /"Worker 2" does not end where the scale does/],
    ['a first head that breaks below 8.5rem', 320, 200, '.dg-time-group:first-child { white-space: normal !important; inline-size: min-content; }', /"Worker 1" breaks over two lines/],
    ['a last head that breaks below 8.5rem', 320, 200, '.dg-time-group:last-child { white-space: normal !important; inline-size: min-content; }', /"Worker 2" breaks over two lines/],
    ['a last head on a line of its own from 8.5rem', 360, 150, '.dg-time-grid > .dg-time-group:last-child { grid-column: 1 / -1 !important; }', /"Worker 2" is not over its columns[\s\S]*the group heads share one line only from 8.5rem/],
    ['a name that touches its bars', 320, 200, '.dg-lane-rows > li { row-gap: 0 !important; }', /"Worker" stands 0px over its bars/],
    ['rows as close as their own lines', 320, 200, '.dg-lane-rows { gap: 4px !important; }', /"Worker" stands 4px over the next row/],
  ] as const) {
    test(`report ${name} in the stacked layout`, async ({ page }) => {
      const { figure } = drawn.find((entry) => entry.path === fixtures)!;
      await openAt(page, fixtures, { width, text });
      expect(await drawingProblems(page, figure)).toEqual([]);
      await page.addStyleTag({ content: css });
      expect((await drawingProblems(page, figure)).join('\n')).toMatch(message);
    });
  }

  test('report a path that cannot break, with 200% text on a phone', async ({ page }) => {
    const { figure } = drawn.find((entry) => entry.path === data)!;
    await openAt(page, data, { width: 320, text: 200 });
    expect(await drawingProblems(page, figure)).toEqual([]);
    await page.addStyleTag({ content: '.dg-chain wbr { display: none; }' });
    expect((await drawingProblems(page, figure)).join('\n')).toContain('"DELETE /api/reports/42" runs out of its part in "Delete"');
  });

  test('report data the page does not draw', async ({ page }) => {
    await open(page, waiting, 1280);
    const timeline = structuredClone(drawn.find(({ path }) => path === waiting)!.figure) as TimelineData;
    timeline.lanes[0].mark!.at = 4;
    timeline.lanes[1].entries[0].spans[0].to = 6;
    expect((await drawingProblems(page, timeline)).join('\n')).toMatch(/a bar of "Fixed pause" ends -\d+px off the scale[\s\S]*"App ready" stands -\d+px off its place/);
    await open(page, retrying, 1280);
    const reads = structuredClone(drawn.find(({ path }) => path === retrying)!.figure) as TimelineData;
    reads.lanes[0].entries[0].spans[0].to = 3;
    reads.lanes[0].entries[1].result = 'fails';
    expect((await drawingProblems(page, reads)).join('\n')).toMatch(/the bar of "One-time assertion" ends -\d+px off its place[\s\S]*"Retrying assertion" ends with "Match, passes"/);
    await open(page, pageObjects, 1280);
    const blocks = structuredClone(drawn.find(({ path }) => path === pageObjects)!.figure) as BlocksData;
    blocks.panels![0].tiers![0][0].linkTo = { label: 'calls', target: 'none' };
    expect((await drawingProblems(page, blocks)).join('\n')).toContain('0 arrows for 1 links');
    await open(page, data, 1280);
    const steps = structuredClone(drawn.find(({ path }) => path === data)!.figure) as BlocksData;
    steps.mark = '4';
    steps.steps![1].words = 'Shows Draft';
    expect((await drawingProblems(page, steps)).join('\n')).toMatch(/the mark of "Create" reads "42"[\s\S]*step 2 reads Check, Browser, Open \/reports\/42, Shows Archived/);
    await open(page, rows, 1280);
    const reports = structuredClone(drawn.find(({ path }) => path === rows)!.figure) as BlocksData;
    reports.panels![1].report![0].result = 'Passed';
    reports.panels![0].report!.push({ name: 'delivery fee: exactly at the free limit', result: 'Passed' });
    expect((await drawingProblems(page, reports)).join('\n')).toMatch(/the report of "A loop inside one test" has 1 lines for 2[\s\S]*line 1 of "One test per row" reads delivery fee: just under the free limit, Failed/);
  });

  test('report words said twice and a time scale left in the stacked layout', async ({ page }) => {
    const { figure } = drawn.find(({ path }) => path === retrying)!;
    await openAt(page, retrying, { width: 320, text: 200 });
    expect(await drawingProblems(page, figure)).toEqual([]);
    await page.addStyleTag({ content: '.dg-read > .dg-read-said { display: inline !important; } .dg-state-axis { display: block !important; } .dg-read[data-length="short"] { inline-size: 50% !important; }' });
    expect((await drawingProblems(page, figure)).join('\n'))
      .toMatch(/the stacked layout draws a time scale[\s\S]*"One-time assertion" says its words twice[\s\S]*the bar of "One-time assertion" is not as wide as the drawing/);
  });
});

test('the figures keep their edges, bars and lines in a high-contrast theme', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  for (const [path, part] of [[waiting, '.dg-span'], [waiting, '.dg-moment-line'], [retrying, '.dg-read'], [retrying, '.dg-state-lines > span'], [pageObjects, '.dg-box'], [why, '.dg-chain-step'], [rows, '.dg-report']] as const) {
    await page.goto(path);
    const edge = await page.locator(part).first().evaluate((element) => {
      const style = getComputedStyle(element);
      return { style: style.borderLeftStyle, width: parseFloat(style.borderLeftWidth), same: style.borderLeftColor === getComputedStyle(element.closest('figure')!).backgroundColor };
    });
    expect(edge.style, part).toBe('solid');
    expect(edge.width, part).toBeGreaterThan(0);
    expect(edge.same, `${part} stands out from the card`).toBe(false);
  }
});
test('a mark stays a filled box in a high-contrast theme', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(data);
  const marks = await page.locator('.dg-chain-mark').evaluateAll((elements) => elements.map((element) => {
    const { backgroundColor, color, forcedColorAdjust } = getComputedStyle(element);
    const card = getComputedStyle(element.closest('figure')!).backgroundColor;
    return { filled: backgroundColor !== card && backgroundColor !== color, adjust: forcedColorAdjust };
  }));
  expect(marks).toEqual(Array(3).fill({ filled: true, adjust: 'none' }));
});

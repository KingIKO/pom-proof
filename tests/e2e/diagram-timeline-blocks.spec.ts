import { expect, test, type Page } from '@playwright/test';
import { drawingProblems, type BlocksData, type TimelineData } from '../support/diagram-drawing';
import { duration } from '../support/diagram-rules';
import { blocksTree, expectEveryTextMissed, figureTree, list, type Tree } from '../support/diagram-spoken';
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
const ci = 'study/ci-and-scale/tests-in-ci/';
const calls = 'study/coding-and-algorithms/sync-and-async/';
const why = 'study/testing-foundations/why-we-test/';
const data = 'study/framework-design/test-data/';
const rows = 'study/framework-design/parameterised-tests/';
const shards = 'study/ci-and-scale/parallelism-and-sharding/';
const contract = 'study/api-and-data/contract-testing/';
const grid = 'study/selenium/grid-and-clean-sessions/';

const open = (page: Page, path: string, width: number) => openAt(page, path, { width, text: 100 });

/** What a screen reader gets from a timeline, under its caption: a bar's words come from its place, so they are written out here. */
const spoken: Record<string, (stop: string) => Tree> = {
  [waiting]: () => [
    { text: 'Fast run App ready' },
    list(['Fixed pause , from the start, ends after App ready , Wastes time', 'Condition wait , from the start, ends at App ready'], 'Fast run'),
    { text: 'Slow run App ready' },
    list(['Fixed pause , from the start, ends before App ready , Too short', 'Condition wait , from the start, ends at App ready'], 'Slow run'),
  ],
  // Only where the rows stack do the words of the short bar show, without their full stop.
  [retrying]: (stop) => [
    { text: 'Status text' },
    list(['Draft', 'Saving', 'Order saved'], 'Status text'),
    list([`One-time assertion One read, during Saving${stop} No match, fails`, 'Retrying assertion Reads again and again Match, passes'], 'Reading again sees the change'),
  ],
  // The lane has no name of its own, so the figure's title names its list. Every bar says its worker and tests, and the heads are drawn for the eye.
  [fixtures]: () => [list([
    'Test or function , Worker 1, Test 1 only , Worker 1, Test 2 only , Worker 2, Test 3 only , Worker 2, Test 4 only',
    'Worker Playwright , Worker 1, from Test 1 to Test 2 , Worker 2, from Test 3 to Test 4',
    'Session pytest-xdist , Worker 1, from Test 1 to Test 2 , Worker 2, from Test 3 to Test 4',
  ], 'Scope sets how long a fixture lives')],
  [ci]: () => [list(['Checkout smoke , Stage PR only', 'Checkout smoke , Stage Main only', 'Wider suite , Stage Main only', 'Live smoke , Stage Live only'], 'When each check runs')],
  [calls]: () => [
    { text: 'Synchronous call Result' },
    list(['Call , from the start, ends at Result', 'Other work , starts at Result, ends after Result'], 'Synchronous call'),
    { text: 'Awaited call Result' },
    list(['Call , from the start, ends at Result', 'Other work , starts and ends before Result'], 'Awaited call'),
  ],
  // A moment at the end of the scale is said as the end of the bar that reaches it.
  [shards]: () => [
    { text: 'One job Final report' },
    list(['Whole suite , from the start, ends at Final report'], 'One job'),
    { text: 'Two shards Final report' },
    list(['Shard 1 , from the start, ends before Final report', 'Shard 2 , from the start, ends before Final report', 'Merge reports , starts before Final report, ends at Final report'], 'Two shards'),
  ],
};
const treeOf = (path: string, figure: TimelineData | BlocksData, stop = '.') =>
  ('lanes' in figure ? figureTree(figure, spoken[path](stop)) : blocksTree(figure));
const figureOn = (page: Page, { id }: { id: string }) => page.locator(`figure[data-diagram]:has(> #dg-${id})`);

test('a Study page has a timeline and a Study page has blocks', () => {
  expect(new Set(drawn.map(({ figure }) => figure.type))).toEqual(new Set(['timeline', 'blocks']));
});

for (const { path, figure: data } of drawn) {
  for (const [width, text] of [[1280, 100], [320, 100], [320, 200]] as const) {
    test(`a screen reader gets all of "${data.title}" once at ${width}px with ${text}% text`, async ({ page }) => {
      await openAt(page, path, { width, text });
      const figure = figureOn(page, data);
      await expect(figure).toMatchAriaSnapshot(treeOf(path, data, width === 320 && text === 200 ? '' : '.'));
      // No image and no second copy, and nothing to operate.
      await expect(figure.locator('svg, img, [role="img"], [tabindex], a, button')).toHaveCount(0);
      if ('lanes' in data && !('ticks' in data)) expect(await figure.textContent(), 'no duration').not.toMatch(duration);
      if ('steps' in data && !('lanes' in data)) await expect(figure.locator('ol')).toHaveCount(1);
    });
  }

  test(`the screen reader check misses every text of "${data.title}" that is hidden from it`, async ({ page }) => {
    await open(page, path, 1280);
    await expectEveryTextMissed(figureOn(page, data), treeOf(path, data));
  });
}

test('the result of a panel counts what the panel draws', async ({ page }) => {
  for (const [path, counted] of [[pageObjects, 'Button locator'], [rows, /, (?:Passed|Failed)$/]] as const) {
    const { figure } = drawn.find((entry) => entry.path === path)!;
    await open(page, path, 1280);
    for (const { name, result } of (figure as BlocksData).panels!) {
      const items = figureOn(page, figure).getByRole('group', { name, exact: true }).locator('li:not(:has(li))');
      expect((await items.evaluateAll((list) => list.map((item) => item.textContent!.replace(/\s+/g, ' ').trim()))).filter((text) => text.match(counted)).length, name).toBe(Number(result[0]));
    }
  }
});

// The description says it, and a phone with enlarged text stacks the slots instead.
test('each slot of the Grid figure stands under the test that asks for its browser', async ({ page }) => {
  const { figure } = drawn.find((entry) => entry.path === grid)!;
  const gaps = () => figureOn(page, figure).evaluate((element) => {
    const centre = (part: Element) => { const { left, right } = part.getBoundingClientRect(); return (left + right) / 2; };
    const tests = [...element.querySelectorAll('.dg-tier:first-child .dg-box')];
    return [...element.querySelectorAll('.dg-part')].map((slot) => {
      const asks = tests.find((test) => test.textContent!.includes(`in ${slot.textContent!.trim().split(' ')[0]}`))!;
      return Math.abs(centre(slot) - centre(asks)) < asks.getBoundingClientRect().width / 4;
    });
  });
  for (const width of [1280, 1024]) {
    await open(page, grid, width);
    expect(await gaps(), `${width}px`).toEqual([true, true]);
  }
  await page.addStyleTag({ content: '.dg-parts { direction: rtl; }' });
  expect(await gaps()).toEqual([false, false]);
});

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
    ['a moment off the end of the scale', shards, 1280, '.dg-lane:first-child .dg-moment-line { translate: -12px; }', /"Final report" stands -12px off its place/],
    ['a moment that stops before the last row', shards, 1280, '.dg-lane + .dg-lane .dg-moment-line { block-size: 90px; }', /"Final report" does not run through its rows/],
    ['a bar that starts before its place', shards, 1024, '[data-strong] > .dg-span { margin-inline-start: -40px !important; }', /a bar of "Merge reports" starts -\d+px off the scale/],
    ['a last row told apart by nothing but its fill', shards, 1280, '.dg-row-name > span { font-weight: 400 !important; }', /"Merge reports" has the wrong weight/],
    ['a mark with no fill beside quotes', contract, 1280, '.dg-chain-mark { background: none !important; color: inherit !important; }', /the mark of "Consumer test" is not a filled box/],
    ['two fields past their step', contract, 1024, '.dg-chain-shows { white-space: nowrap; padding-inline-start: 2rem; }', /"id": 7" runs out of its part in "Provider check"/],
    ['an arrow that touches the contract', contract, 1280, '.dg-chain > .dg-arrow-across { translate: 12px; }', /the arrow after "Consumer test" does not stand between its steps/],
    ['an arrow off the hub', grid, 1280, '.dg-arrows-down { translate: 60px; }', /no arrow runs from "Cart in Chrome" to "Hub"/],
    ['a slot outside the nodes', grid, 1024, '.dg-part { translate: 0 60px; }', /"Chrome slot" is not inside "Nodes"/],
    ['two tests with uneven boxes', grid, 1280, '.dg-tier:first-child > .dg-box:first-child { margin-inline-end: 12px !important; }', /row 1 has uneven boxes/],
  ] as const) {
    test(`report ${name}`, async ({ page }) => {
      const { figure } = drawn.find((entry) => entry.path === path)!;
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
    expect((await drawingProblems(page, figure)).join('\n')).toContain('"42" breaks over two lines in "Check"');
  });

  test('report a long word that leaves its step, with 200% text and the text-spacing overrides on a phone', async ({ page }) => {
    const { figure } = drawn.find((entry) => entry.path === why)!;
    await openAt(page, why, { width: 320, text: 200, spacing: true });
    expect(await drawingProblems(page, figure)).toEqual([]);
    await page.addStyleTag({ content: '.dg-chain-body { overflow-wrap: normal !important; }' });
    expect((await drawingProblems(page, figure)).join('\n')).toContain('"“12:00 unavailable”" runs out of its part in "Failure"');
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
    await open(page, shards, 1280);
    const jobs = structuredClone(drawn.find(({ path }) => path === shards)!.figure) as TimelineData;
    jobs.lanes[1].mark!.at = 7;
    jobs.lanes[1].entries[2].spans[0].from = 4;
    expect((await drawingProblems(page, jobs)).join('\n')).toMatch(/a bar of "Merge reports" starts \d+px off the scale[\s\S]*"Final report" stands -\d+px off its place/);
    await open(page, contract, 1280);
    const field = structuredClone(drawn.find(({ path }) => path === contract)!.figure) as BlocksData;
    field.mark = 'id';
    field.steps![1].words = 'Checkout ignores this field';
    expect((await drawingProblems(page, field)).join('\n')).toMatch(/the mark of "Consumer test" reads "label"[\s\S]*step 2 reads Contract, File, A text label, Checkout uses this field/);
    await open(page, grid, 1280);
    const hub = structuredClone(drawn.find(({ path }) => path === grid)!.figure) as BlocksData;
    hub.tiers![1][0].linkTo = undefined;
    hub.tiers![2][0].parts![1].name = 'Chrome slot';
    expect((await drawingProblems(page, hub)).join('\n')).toMatch(/3 arrows for 2 links/);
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
  for (const [path, part] of [[waiting, '.dg-span'], [waiting, '.dg-moment-line'], [retrying, '.dg-read'], [retrying, '.dg-state-lines > span'], [pageObjects, '.dg-box'], [why, '.dg-chain-step'], [rows, '.dg-report'], [shards, '.dg-span'], [shards, '.dg-moment-line'], [contract, '.dg-chain-step'], [grid, '.dg-box']] as const) {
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
  for (const path of [data, contract]) {
    await page.goto(path);
    const marks = await page.locator('.dg-chain-mark').evaluateAll((elements) => elements.map((element) => {
      const { backgroundColor, color, forcedColorAdjust } = getComputedStyle(element);
      const card = getComputedStyle(element.closest('figure')!).backgroundColor;
      return { filled: backgroundColor !== card && backgroundColor !== color, adjust: forcedColorAdjust };
    }));
    expect(marks, path).toEqual(Array(3).fill({ filled: true, adjust: 'none' }));
  }
});

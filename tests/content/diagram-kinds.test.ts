import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { chain, pipeline, runs, stages, states } from '../fixtures/timeline-blocks/figures';
import { kindProblems } from '../support/diagram-rules';
import { scanProse } from '../support/plain-language';
import { discoverStudyPages, studyFigure } from '../support/study';

// The authoring rules and the plain-language scan for each diagram kind that has its own rules. The
// rules run on every Study page in study.test.ts; here each one is shown to fail on a planted mistake.

type Data = Record<string, unknown>;
const pages = discoverStudyPages();
const page = pages.find(({ id }) => id === 'test-design/equivalence-and-boundaries');
const line = studyFigure('boundary-values');
const risk = studyFigure('risk');
const doubles = studyFigure('double-roles');
const waits = studyFigure('pause-and-condition');
const retry = studyFigure('retry');
const scope = studyFigure('fixture-lifetimes');
const levels = studyFigure('levels');
const locators = studyFigure('locator-change');
const database = studyFigure('shared-database');
const cause = studyFigure('cause-to-failure');
const oneId = studyFigure('one-id');
const reports = studyFigure('row-reports');
const severity = studyFigure('severity-priority');
const shards = studyFigure('shard-time');
const field = studyFigure('one-field');
const hub = studyFigure('hub-and-nodes');
const problems = (figure: Data, body = page?.body ?? '') => kindProblems(figure, body).join('\n');

describe('the number line authoring rules', () => {
  it('accept the figure on the equivalence and boundaries page', () => {
    expect(problems(line)).toBe('');
  });

  it.each([
    ['a band label of two words', { bands: [{ from: 5, to: 9, label: 'Not accepted', kind: 'reject' }] }, 'band label "Not accepted" has 2 words; write at most 1'],
    ['a band label the page does not use', { bands: [{ from: 5, to: 9, label: 'Refuse', kind: 'reject' }] }, 'band label "Refuse" is not a word in the body'],
    ['a checked value the page does not give', { bands: [{ from: 5, to: 9, label: 'Reject', kind: 'reject' }, { from: 10, to: 23, label: 'Accept', kind: 'accept' }, { from: 24, to: 25, label: 'Reject', kind: 'reject' }] }, 'checked value 24 is not in the body'],
    ['a four-word segment title', { segments: [{ title: 'Around the lower edge', from: 7, to: 12 }] }, 'segment title "Around the lower edge" has 4 words; write at most 3'],
  ])('report %s', (_name, changes, message) => {
    expect(problems({ ...line, ...changes })).toContain(message);
  });

  it('report values the page stops giving', () => {
    const body = page!.body.replace('That adds 8, 11, 19 and 22.', '');
    expect(body, 'the sentence was cut').not.toBe(page!.body);
    expect(problems(line, body)).toContain('checked value 8 is not in the body');
  });
});

describe('the matrix authoring rules', () => {
  it('accept the figures on the Risk-based testing, Test doubles and Defect reports pages', () => {
    for (const figure of [risk, doubles, severity]) expect(problems(figure)).toBe('');
  });

  it.each([
    ['a six-word question', doubles, { columns: ['Returns the answers you prepared earlier'] }, 'question "Returns the answers you prepared earlier" has 6 words; write at most 5'],
    ['a four-word level column', risk, { columns: ['Low to medium impact'] }, 'column "Low to medium impact" has 4 words; write at most 3'],
    ['a four-word row', risk, { entries: [{ head: 'Very high likelihood indeed', cells: [] }] }, 'row "Very high likelihood indeed" has 4 words; write at most 3'],
    ['a four-word axis name', risk, { rowAxis: 'How likely it is' }, 'axis name "How likely it is" has 4 words; write at most 3'],
    ['an example of six words', severity, { entries: [{ head: 'High', cells: [{ name: 'Annual export fails for every account', words: 'Year-end' }] }] }, 'example "Annual export fails for every account" has 6 words; write at most 5'],
    ['ten words after an example', severity, { entries: [{ head: 'High', cells: [{ name: 'Annual export fails', words: 'It fails for every account but nobody needs it yet' }] }] }, 'words of an example "It fails for every account but nobody needs it yet" has 10 words; write at most 9'],
    ['a four-word placed item', risk, { placed: [{ label: 'Customer is charged twice', row: 'Medium', column: 'High' }] }, 'placed item "Customer is charged twice" has 4 words; write at most 3'],
  ])('report %s', (_name, figure, changes, message) => {
    expect(problems({ ...figure, ...changes })).toContain(message);
  });
});

describe('the timeline authoring rules', () => {
  const lane = { name: 'Fast run', mark: { label: 'App ready', at: 3 }, entries: [{ name: 'Fixed pause', spans: [{ from: 0, to: 5 }], outcome: 'Wastes time' }] };
  const lanes = (changes: Data) => ({ lanes: [{ ...lane, ...changes }] });
  const row = (changes: Data) => lanes({ entries: [{ ...lane.entries[0], ...changes }] });
  const readRow = (changes: Data) => ({ lanes: [{ entries: [{ name: 'One-time assertion', spans: [{ from: 1, to: 2 }], words: 'One read, during Saving', outcome: 'No match', result: 'fails', ...changes }] }] });

  it('accept the figures on the waiting, retry, fixtures and sharding pages and every fixture', () => {
    for (const figure of [waits, retry, scope, shards, states, stages]) expect(problems(figure)).toBe('');
  });

  it.each([
    ['a four-word row name', row({ name: 'Pause of fixed length' }), 'row "Pause of fixed length" has 4 words; write at most 3'],
    ['a four-word outcome', row({ outcome: 'Wastes a little time' }), 'outcome "Wastes a little time" has 4 words'],
    ['a four-word mark', lanes({ mark: { label: 'App is now ready', at: 3 } }), 'mark "App is now ready" has 4 words'],
    ['a four-word lane', lanes({ name: 'A very fast run' }), 'lane "A very fast run" has 4 words'],
    ['a four-word group', { groups: [{ label: 'The page shows draft', from: 0, to: 10 }] }, 'group "The page shows draft" has 4 words'],
    ['a four-word tick', { ticks: { name: 'Test', labels: ['1', '2', '3', 'The last one here'] } }, 'tick "The last one here" has 4 words'],
    ['a four-word tick name', { ticks: { name: 'Number of each test', labels: ['1', '2'] } }, 'tick name "Number of each test" has 4 words'],
    ['a duration in milliseconds', row({ outcome: '500 ms' }), '"500 ms" gives a duration'],
    ['a duration in a lane name', lanes({ name: '2s run' }), '"2s run" gives a duration'],
    ['a duration in the description', { description: 'The fixed pause lasts 30 seconds.' }, 'gives a duration'],
    ['a hyphened duration in the note', { note: 'Both runs use a 5-second pause.' }, 'gives a duration'],
  ])('report %s', (_name, changes, message) => {
    expect(problems(waits)).toBe('');
    expect(problems({ ...waits, ...changes })).toContain(message);
  });

  it.each([
    ['a four-word state', { states: { name: 'Status text', labels: ['The page shows draft', 'Saving', 'Order saved'] } }, 'state "The page shows draft" has 4 words; write at most 3'],
    ['a four-word name for its states', { states: { name: 'Text of the status', labels: ['Draft', 'Saving', 'Order saved'] } }, 'name of the states "Text of the status" has 4 words; write at most 3'],
    ['five words in a bar', readRow({ words: 'Reads the text once only' }), 'words "Reads the text once only" has 5 words; write at most 4'],
    ['a result of two words', readRow({ result: 'fails early' }), 'result "fails early" has 2 words; write at most 1'],
    ['a four-word outcome', readRow({ outcome: 'No match was found' }), 'outcome "No match was found" has 4 words; write at most 3'],
    ['a duration in a bar', readRow({ words: 'Reads for 5 s' }), '"Reads for 5 s" gives a duration'],
    ['a duration in a state', { states: { name: 'Status text', labels: ['Draft', 'Saving 150 ms', 'Order saved'] } }, '"Saving 150 ms" gives a duration'],
    ['a duration in the note', { note: 'The status text changes after 150 ms.' }, 'gives a duration'],
  ])('report %s of a timeline with states', (_name, changes, message) => {
    expect(problems(retry)).toBe('');
    expect(problems({ ...retry, ...changes })).toContain(message);
  });

  it('allow numbers that are not durations', () => {
    expect(problems({ ...waits, note: 'Both 2 runs use the same pause. Step 5 states nothing.' })).toBe('');
    expect(problems({ ...shards, note: 'Shard 1 starts first.' })).toBe('');
    expect(problems({ ...shards, note: 'Shard 1 runs for 5 minutes.' })).toContain('gives a duration');
  });
});

describe('the blocks authoring rules', () => {
  const box = (changes: Data) => ({ tiers: [[{ title: 'Test A', ...changes }]] });

  it('accept the figures on the page object, test independence and Grid pages and the fixture', () => {
    for (const figure of [locators, database, hub, pipeline]) expect(problems(figure)).toBe('');
  });

  it('accept the chains and reports on the Why we test, Test data, Contract testing and Parameterised tests pages and the fixtures', () => {
    for (const figure of [cause, oneId, field, reports, chain, runs]) expect(problems(figure)).toBe('');
  });

  it.each([
    ['a four-word box', box({ title: 'The first browser test' }), 'box "The first browser test" has 4 words; write at most 3'],
    ['a four-word part', box({ parts: [{ name: 'Its own browser context' }] }), 'part "Its own browser context" has 4 words'],
    ['a four-word item', box({ parts: [{ name: 'Context', items: ['Cookies from the server'] }] }), 'item "Cookies from the server" has 4 words'],
    ['a four-word link', box({ linkTo: { label: 'saves its orders to', target: 'log' } }), 'link "saves its orders to" has 4 words'],
    ['a four-word box in a panel', { panels: [{ name: 'Before', tiers: [[{ title: 'The first browser test' }]], result: '3 edits' }] }, 'box "The first browser test" has 4 words'],
    ['a four-word result', { panels: [{ name: 'Before', tiers: [], result: 'Only one edit needed' }] }, 'result "Only one edit needed" has 4 words'],
  ])('report %s', (_name, changes, message) => {
    expect(problems(database)).toBe('');
    expect(problems({ ...database, ...changes })).toContain(message);
  });

  const [first] = (oneId.steps ?? []) as Data[];
  const [panel] = (reports.panels ?? []) as Data[];
  it.each([
    ['a four-word step', { steps: [{ ...first, name: 'Create the new report' }] }, 'step "Create the new report" has 4 words; write at most 3'],
    ['two words for where a step is', { steps: [{ ...first, where: 'Reports API' }] }, 'where of a step "Reports API" has 2 words; write at most 1'],
    ['five words for what a step shows', { steps: [{ ...first, shows: 'POST to the reports API' }] }, 'shows of a step "POST to the reports API" has 5 words; write at most 4'],
    ['six words after it', { steps: [{ ...first, words: 'Returns the ID of the report' }] }, 'words of a step "Returns the ID of the report" has 6 words; write at most 5'],
    ['a report line of eight words', { panels: [{ ...panel, report: [{ name: 'delivery fee: one cent under the free limit', result: 'Failed' }] }] }, 'report line "delivery fee: one cent under the free limit" has 8 words; write at most 7'],
  ])('report %s', (_name, changes, message) => {
    expect(problems({ ...oneId, ...changes })).toContain(message);
  });

  it('leave a closing letter or number out of the count', () => {
    for (const title of ['Order for Test A', 'Order for Test 12']) expect(problems({ ...database, ...box({ title }) })).toBe('');
    expect(problems({ ...database, ...box({ title: 'Order for this Test A' }) })).toContain('box "Order for this Test A" has 4 words');
    const [, , last] = (field.steps ?? []) as Data[];
    expect(problems({ ...field, steps: [{ ...last, shows: '"label": "Next day", "id": seven' }] })).toContain('shows of a step ""label": "Next day", "id": seven" has 5 words; write at most 4');
  });
});

describe('the levels authoring rules', () => {
  const { body } = pages.find(({ id }) => id === 'testing-foundations/test-levels-and-types') ?? { body: '' };
  const [first, ...others] = (levels.entries ?? []) as Data[];
  const level = (changes: Data) => ({ entries: [{ ...first, ...changes }, ...others] });

  it('accept the figure on the test levels page', () => {
    expect(problems(levels, body)).toBe('');
  });

  it.each([
    ['a four-word level', level({ name: 'Component or unit level' }), 'level "Component or unit level" has 4 words; write at most 3'],
    ['a level the page does not name', level({ name: 'Module' }), 'level "Module" is not in the body'],
    ['six words for what a level tests', level({ words: 'one part all on its own' }), 'what a level tests "one part all on its own" has 6 words; write at most 5'],
    ['six words for the level apart', { apart: { ...levels.apart as Data, words: 'whether it meets all user needs' } }, 'what a level tests "whether it meets all user needs" has 6 words; write at most 5'],
    ['a four-word part', { app: { ...levels.app as Data, button: 'Book this visit now' } }, 'part "Book this visit now" has 4 words; write at most 3'],
    ['a four-word field label', { app: { ...levels.app as Data, second: { label: 'Price of the visit', value: '$40' } } }, 'part "Price of the visit" has 4 words; write at most 3'],
    ['a four-word message', { other: { ...levels.other as Data, message: 'Your visit is booked' } }, 'part "Your visit is booked" has 4 words; write at most 3'],
  ])('report %s', (_name, changes, message) => {
    expect(problems(levels, body)).toBe('');
    expect(problems({ ...levels, ...changes }, body)).toContain(message);
  });

  it('report a level the list on the page drops', () => {
    const cut = body.replace(/^5\. Acceptance: .*$/m, '');
    expect(cut, 'the item was cut').not.toBe(body);
    expect(problems(levels, cut)).toContain('level "Acceptance" is not in the body');
  });
});

describe('the plain-language scan', () => {
  /** Where each text of a figure sits; ids, link targets and the type and kind switches are not text. */
  const textPaths = (value: unknown, path: Array<string | number> = []): Array<Array<string | number>> => {
    if (typeof value === 'string') return [path];
    if (Array.isArray(value)) return value.flatMap((item, index) => textPaths(item, [...path, index]));
    if (value && typeof value === 'object') {
      return Object.entries(value).filter(([key]) => !['id', 'type', 'kind', 'target'].includes(key)).flatMap(([key, item]) => textPaths(item, [...path, key]));
    }
    return [];
  };
  const withText = (figure: Data, path: Array<string | number>, text: string) => {
    const copy = structuredClone(figure);
    const last = path.at(-1)!;
    const holder = path.slice(0, -1).reduce<unknown>((at, key) => (at as Record<string | number, unknown>)[key], copy) as Record<string | number, unknown>;
    holder[last] = text;
    return copy;
  };
  const scan = (figure: Data) => scanProse('content/study/test-design/planted.md', `---\n${stringify({ diagrams: [figure] })}---\n## What it is\n`)
    .findings.map(({ rule }) => rule);

  it.each([
    ['number line', line], ['levels matrix', risk], ['answers matrix', doubles], ['examples matrix', severity],
    ['timeline', waits], ['timeline with ticks and groups', scope], ['timeline with states', states], ['levels figure', levels],
    ['before and after pair of blocks', locators], ['blocks drawing', database], ['row of linked blocks', pipeline], ['chain of steps', cause], ['chain with a mark', oneId], ['pair of reports', reports],
  ] as Array<[string, Data]>)('reads every text of a %s', (_name, figure) => {
    const paths = textPaths(figure);
    expect(paths.length, 'texts in the figure').toBeGreaterThan(5);
    expect(scan(figure)).toEqual([]);
    const skipped = paths.filter((path) => !scan(withText(figure, path, 'One part; another part.')).includes('semicolon'));
    expect(skipped.map((path) => path.join('.')), 'texts the scan skips').toEqual([]);
  });

  it('would skip a matrix whose rows were keyed rows, so the key is entries', () => {
    const { entries, ...rest } = risk;
    expect(scan({ ...rest, rows: [{ head: 'One part; another part.' }, ...entries as Data[]] })).toEqual([]);
  });
});

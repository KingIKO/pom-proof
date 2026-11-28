import { describe, expect, it } from 'vitest';
import { diagramSchema } from '../../src/lib/diagram-schema';
import { gridColumn, markPlace, outcomeSpan, scaleTracks, spanText, timeline } from '../../src/lib/diagram-timeline';
import { match, scope, states } from '../fixtures/timeline-blocks/figures';
import { discoverStudyPages } from '../support/study';

// A timeline whose data does not hold together fails the build: the collection schema rejects it. The
// rest is the grid maths and the words a screen reader hears for each bar.

type Data = Record<string, unknown>;
const published = discoverStudyPages().flatMap(({ frontmatter }) => (Array.isArray(frontmatter.diagrams) ? frontmatter.diagrams as Data[] : []));
const [waits, retry] = ['pause-and-condition', 'retry'].map((name) => published.find(({ id }) => id === name) ?? {});
const problems = (figure: Data) => {
  const result = diagramSchema.safeParse(figure);
  return result.success ? '' : result.error.issues.map(({ path, message }) => `${path.join('.')} ${message}`.trim()).join('\n');
};
const mark = { label: 'App ready', at: 3 };
const entry = { name: 'Fixed pause', spans: [{ from: 0, to: 5 }], outcome: 'Wastes time' };
const lane = { name: 'Fast run', mark, entries: [entry] };
const row = (changes: Data) => ({ lanes: [{ ...lane, entries: [{ ...entry, ...changes }] }] });
const read = { name: 'One-time assertion', spans: [{ from: 1, to: 2 }], words: 'Reads once, during Saving', outcome: 'No match', result: 'fails' };
const readRow = (changes: Data) => ({ lanes: [{ entries: [{ ...read, ...changes }] }] });

describe('the timeline schema', () => {
  it('accepts the figures on the waiting and retry pages and every fixture', () => {
    expect(waits.type, 'the timeline on the waiting page').toBe('timeline');
    expect(retry.type, 'the timeline on the retry page').toBe('timeline');
    for (const figure of [waits, retry, scope, match, states]) expect(problems(figure)).toBe('');
  });

  it('rejects a span or a mark past the last labelled tick', () => {
    expect(problems({ ...scope, ticks: { name: 'Test', labels: ['1', '2', '3'] } })).toContain('a span of "Test" ends at 4, past the last tick at 3');
    expect(problems({ ...scope, lanes: [{ mark: { label: 'Stop', at: 5 }, entries: scope.lanes[0].entries }] })).toContain('the mark "Stop" is at 5, past the last tick at 4');
  });

  it('accepts a bar across both groups, for a run on one worker', () => {
    expect(problems({ ...scope, lanes: [{ entries: [{ name: 'Session', spans: [{ from: 0, to: 4 }] }] }] })).toBe('');
  });

  it('accepts groups whether or not the data says they are parallel, because they always are', () => {
    expect(problems({ ...scope, parallel: undefined })).toBe('');
  });

  it.each([
    ['a span that ends before it starts', row({ spans: [{ from: 5, to: 2 }] }), 'lanes.0.entries.0.spans.0 a span of "Fixed pause" ends at 2, which is not after its start at 5'],
    ['a span of no length', row({ spans: [{ from: 2, to: 2 }] }), 'ends at 2, which is not after its start at 2'],
    ['a span past the end of the scale', row({ spans: [{ from: 0, to: 11 }], outcome: undefined }), 'a span of "Fixed pause" ends at 11, past the end of the scale at 10'],
    ['a span before the start of the scale', row({ spans: [{ from: -1, to: 2 }] }), 'lanes.0.entries.0.spans.0.from'],
    ['a position between two steps', row({ spans: [{ from: 0, to: 2.5 }] }), 'lanes.0.entries.0.spans.0.to'],
    ['spans that overlap', row({ spans: [{ from: 0, to: 3 }, { from: 2, to: 5 }] }), 'the spans of "Fixed pause" overlap or are out of order'],
    ['spans out of order', row({ spans: [{ from: 4, to: 5 }, { from: 0, to: 2 }] }), 'the spans of "Fixed pause" overlap or are out of order'],
    ['a row with no span', row({ spans: [] }), 'lanes.0.entries.0.spans'],
    ['a mark past the end of the scale', { lanes: [{ ...lane, mark: { ...mark, at: 11 } }] }, 'the mark "App ready" is at 11, past the end of the scale at 10'],
    ['a mark before the start of the scale', { lanes: [{ ...lane, mark: { ...mark, at: -1 } }] }, 'lanes.0.mark.at'],
    ['a mark without a label', { lanes: [{ ...lane, mark: { at: 3 } }] }, 'lanes.0.mark.label'],
    ['an outcome with no room after the bar', row({ spans: [{ from: 0, to: 10 }] }), '"Wastes time" stands after the last bar of "Fixed pause", which ends where the scale does'],
    ['two lanes, one without a name', { lanes: [lane, { ...lane, name: undefined }] }, 'lanes.1 name each lane when there is more than one'],
    ['a lane with nothing to say where its bars start and end', { lanes: [{ ...lane, mark: undefined }] }, 'give ticks or a mark'],
    ['two strong rows in a lane', { lanes: [{ ...lane, entries: [{ ...entry, strong: true }, { ...entry, strong: true }] }] }, 'make at most one row of a lane strong'],
    ['a lane with no rows', { lanes: [{ ...lane, entries: [] }] }, 'lanes.0.entries'],
    ['no lanes', { lanes: [] }, 'lanes'],
    ['no scale', { steps: undefined }, 'give steps for a time scale, ticks for a labelled one or states for what a page shows'],
    ['steps and ticks', { ticks: scope.ticks }, 'give one of steps, ticks and states'],
    ['steps and states', { states: states.states }, 'give one of steps, ticks and states'],
    ['one step', { steps: 1 }, 'steps'],
    ['groups that follow one another in time', { groups: [{ label: 'Draft', from: 0, to: 4 }, { label: 'Saved', from: 4, to: 10 }] }, 'groups groups on a time scale would follow one another in time, which has no drawing. Give states, or ticks under the groups'],
    ['words for a bar with no states', row({ words: 'Waits too long' }), '"Fixed pause" has words or a result, which only a timeline with states draws'],
    ['a result with no states', row({ result: 'fails' }), '"Fixed pause" has words or a result, which only a timeline with states draws'],
    ['a parallel scale with no groups', { parallel: true }, 'only groups run in parallel, and this timeline has none'],
    ['no description', { description: undefined }, 'description'],
    ['an unknown field', { marks: [] }, 'marks'],
    ['rows in place of entries', { lanes: [{ name: 'Fast run', mark, rows: [entry] }] }, 'lanes.0'],
  ])('rejects %s', (_name, changes, message) => {
    expect(problems(waits)).toBe('');
    expect(problems({ ...waits, ...changes })).toContain(message);
  });

  it.each([
    ['one group', [{ label: 'Worker 1', from: 0, to: 4 }], 'groups'],
    ['groups that leave a gap', [{ label: 'Worker 1', from: 0, to: 2 }, { label: 'Worker 2', from: 3, to: 4 }], 'group "Worker 2" starts at 3. The groups cover the scale in order, so start it at 2'],
    ['groups that overlap', [{ label: 'Worker 1', from: 0, to: 2 }, { label: 'Worker 2', from: 1, to: 4 }], 'group "Worker 2" starts at 1'],
    ['groups that stop early', [{ label: 'Worker 1', from: 0, to: 2 }, { label: 'Worker 2', from: 2, to: 3 }], 'the groups stop at 3. They cover the scale, so end the last one at 4'],
    ['a group past the last tick', [{ label: 'Worker 1', from: 0, to: 2 }, { label: 'Worker 2', from: 2, to: 5 }], 'group "Worker 2" ends at 5, past the last tick at 4'],
    ['a group that ends before it starts', [{ label: 'Worker 1', from: 0, to: 2 }, { label: 'Worker 2', from: 2, to: 1 }], 'group "Worker 2" ends at 1, which is not after its start at 2'],
  ])('rejects %s', (_name, groups, message) => {
    expect(problems(scope)).toBe('');
    expect(problems({ ...scope, groups })).toContain(message);
  });

  it.each([
    ['two states', { states: { name: 'Status text', labels: ['Saving', 'Order saved'] } }, 'states.labels'],
    ['four states', { states: { name: 'Status text', labels: ['Draft', 'Saving', 'Order saved', 'Order sent'] } }, 'states.labels'],
    ['no name for its states', { states: { labels: ['Draft', 'Saving', 'Order saved'] } }, 'states.name'],
    ['groups over its states', { groups: [{ label: 'Before', from: 0, to: 2 }, { label: 'After', from: 2, to: 3 }] }, 'a timeline with states has no groups'],
    ['a second lane', { lanes: [{ name: 'Fast', entries: [read] }, { name: 'Slow', entries: [read] }] }, 'a timeline with states has one lane'],
    ['a lane name', { lanes: [{ name: 'Fast', entries: [read] }] }, 'lanes.0 a lane under states has no name and no mark'],
    ['a mark', { lanes: [{ mark: { label: 'Match', at: 2 }, entries: [read] }] }, 'lanes.0 a lane under states has no name and no mark'],
    ['a second line under a name', readRow({ detail: 'Playwright' }), '"One-time assertion" has a second line, which a timeline with states does not draw'],
    ['a row with no words', readRow({ words: undefined }), 'give "One-time assertion" words, an outcome and a result'],
    ['a row with no outcome', readRow({ outcome: undefined }), 'give "One-time assertion" words, an outcome and a result'],
    ['a row with no result', readRow({ result: undefined }), 'give "One-time assertion" words, an outcome and a result'],
    ['a row with two spans', readRow({ spans: [{ from: 1, to: 2 }, { from: 2, to: 3 }] }), '"One-time assertion" has 2 spans. Draw one bar per row under states'],
    ['a bar that starts in the first state', readRow({ spans: [{ from: 0, to: 2 }] }), 'the bar of "One-time assertion" starts at 0. Start it in the second state, "Saving", at 1'],
    ['a bar that starts in the last state', readRow({ spans: [{ from: 2, to: 3 }] }), 'the bar of "One-time assertion" starts at 2. Start it in the second state, "Saving", at 1'],
    ['a bar past the last state', readRow({ spans: [{ from: 1, to: 4 }] }), 'a span of "One-time assertion" ends at 4, past the last state at 3'],
    ['a bar that ends where it starts', readRow({ spans: [{ from: 1, to: 1 }] }), 'ends at 1, which is not after its start at 1'],
    ['two strong rows', { lanes: [{ entries: [{ ...read, strong: true }, { ...read, strong: true }] }] }, 'make at most one row of a lane strong'],
  ])('rejects a timeline with states that has %s', (_name, changes, message) => {
    expect(problems(retry)).toBe('');
    expect(problems({ ...retry, ...changes })).toContain(message);
  });
});

describe('the timeline grid', () => {
  // Parsed inside each test, so data that fails the schema fails a test and not the whole file.
  const parsed = () => [waits, scope].map((figure) => timeline.parse(figure));

  it('gives every step a column, and a gap column between groups', () => {
    const [time, workers] = parsed();
    expect(scaleTracks(time)).toBe('repeat(10, minmax(0, 1fr))');
    expect(scaleTracks(workers)).toBe('repeat(2, minmax(0, 1fr)) var(--space-16) repeat(2, minmax(0, 1fr))');
    expect(scaleTracks({ ...workers, parallel: undefined })).toBe(scaleTracks(workers));
  });

  it('keeps a bar on its own side of a gap', () => {
    const [time, workers] = parsed();
    expect(gridColumn(time, { from: 0, to: 5 })).toBe('2 / 7');
    expect(gridColumn(workers, { from: 0, to: 2 })).toBe('2 / 4');
    expect(gridColumn(workers, { from: 2, to: 4 })).toBe('5 / 7');
    expect(gridColumn(workers, { from: 0, to: 4 })).toBe('2 / 7');
  });

  it('puts a moment label on the side with more room', () => {
    const [time] = parsed();
    expect(markPlace(time, 3)).toEqual({ line: '4 / 5', label: '5 / 12', side: 'after' });
    expect(markPlace(time, 8)).toEqual({ line: '9 / 10', label: '2 / 10', side: 'before' });
    expect(markPlace(time, 0)).toEqual({ line: '2 / 3', label: '2 / 12', side: 'after' });
    expect(markPlace(time, 10).side).toBe('before');
  });

  it('ends the room for an outcome at the moment, or at the end of the scale', () => {
    const [time] = parsed();
    expect(time.lanes.map((each) => outcomeSpan(time, each, each.entries[0].spans))).toEqual([{ from: 5, to: 10 }, { from: 5, to: 8 }]);
  });
});

describe('the words for a bar', () => {
  const texts = (figure: Data) => {
    const data = timeline.parse(figure);
    return data.lanes.map((each) => each.entries.map(({ spans }) => spans.map((span) => spanText(data, each, span))));
  };

  it('say where it stands against the moment', () => {
    expect(texts(waits)).toEqual([
      [['from the start, ends after App ready'], ['from the start, ends at App ready']],
      [['from the start, ends before App ready'], ['from the start, ends at App ready']],
    ]);
  });

  it('say its worker and tests on a labelled scale', () => {
    expect(texts(scope)).toEqual([[
      ['Worker 1, Test 1 only', 'Worker 1, Test 2 only', 'Worker 2, Test 3 only', 'Worker 2, Test 4 only'],
      ['Worker 1, from Test 1 to Test 2', 'Worker 2, from Test 3 to Test 4'],
      ['Worker 1, from Test 1 to Test 2', 'Worker 2, from Test 3 to Test 4'],
    ]]);
    expect(texts({ ...scope, lanes: [{ entries: [{ name: 'Session', spans: [{ from: 0, to: 4 }] }] }] })).toEqual([[['from Worker 1, Test 1 to Worker 2, Test 4']]]);
  });

  it('say a start that is not the start of the scale', () => {
    const spans = [[{ from: 1, to: 2 }], [{ from: 1, to: 3 }], [{ from: 1, to: 5 }], [{ from: 3, to: 5 }], [{ from: 4, to: 6 }]];
    expect(texts({ ...waits, lanes: [{ mark, entries: spans.map((each) => ({ name: 'Read', spans: each })) }] }))
      .toEqual([[
        ['starts and ends before App ready'],
        ['starts before App ready, ends at App ready'],
        ['starts before App ready, ends after App ready'],
        ['starts at App ready, ends after App ready'],
        ['starts and ends after App ready'],
      ]]);
    expect(texts(match)).toEqual([[['starts and ends before Match'], ['starts before Match, ends at Match']]]);
  });
});
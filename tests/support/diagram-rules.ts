import { lineValues } from '../../src/lib/diagram-number-line';

/**
 * Authoring rules per diagram kind (diagram spec, Parts per diagram and Rules for writers), checked from
 * the page file and independently of the collection schema. The schema checks that the data holds
 * together; these check the words against the spec and the page.
 */

type Data = Record<string, unknown>;
type Rule = (diagram: Data, body: string) => string[];

const list = <Item>(value: unknown) => (Array.isArray(value) ? value as Item[] : []);
/** Words in a label. A closing letter or number, as in Order for Test A, only says which one, so it does not count. */
const wordsIn = (text: unknown) => String(text).trim().replace(/\s+(?:\p{L}|\d+)$/u, '').split(/\s+/).filter(Boolean).length;
/** Words and numbers of the page body, as the reader sees them. */
const bodyTokens = (body: string) => new Set(body.match(/[\p{L}\p{N}]+/gu) ?? []);

/** Labels are one to three words (spec, rule 6), unless the kind says otherwise. A label the figure leaves out is fine. */
const tooLong = (label: unknown, what: string, limit = 3) =>
  (label !== undefined && wordsIn(label) > limit ? [`${what} "${String(label)}" has ${wordsIn(label)} words; write at most ${limit}`] : []);

/** Band labels and the values BVA checks come from the page: each must appear in its body. */
const numberLine: Rule = ({ bands, threeValue, segments }, body) => {
  const said = bodyTokens(body);
  const ranges = list<{ from: number; to: number; label: string }>(bands);
  const labels = new Set(ranges.map(({ label }) => String(label)));
  const { two, three } = ranges.length ? lineValues({ bands: ranges, threeValue: Boolean(threeValue) }) : { two: [], three: [] };
  return [
    ...[...labels].flatMap((label) => [
      ...tooLong(label, 'band label', 1),
      ...(said.has(label) ? [] : [`band label "${label}" is not a word in the body`]),
    ]),
    ...[...two, ...three].flatMap((mark) => (said.has(String(mark)) ? [] : [`checked value ${mark} is not in the body`])),
    ...list<Data>(segments).flatMap(({ title }) => tooLong(title, 'segment title')),
  ];
};

/** A question may take five words (spec, Yes/no matrix), and an example five for its name and nine after it (Second batch); every other label takes three. */
const matrix: Rule = ({ kind, columns, entries, columnAxis, rowAxis, placed }) => [
  ...list<string>(columns).flatMap((column) => (kind === 'answers' ? tooLong(column, 'question', 5) : tooLong(column, 'column'))),
  ...list<Data>(entries).flatMap(({ head, cells }) => [
    ...tooLong(head, 'row'),
    ...(kind === 'examples' ? list<Data>(cells).flatMap(({ name, words }) => [...tooLong(name, 'example', 5), ...tooLong(words, 'words of an example', 9)]) : []),
  ]),
  ...[columnAxis, rowAxis].flatMap((axis) => tooLong(axis, 'axis name')),
  ...list<Data>(placed).flatMap(({ label }) => tooLong(label, 'placed item')),
];

/** Every string in the data; `id`, `type` and `target` hold no words. */
function texts(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(texts);
  if (value && typeof value === 'object') {
    return Object.entries(value).filter(([key]) => !['id', 'type', 'target'].includes(key)).flatMap(([, item]) => texts(item));
  }
  return [];
}

/** A length of time with its unit, such as 500 ms, 2s or 30-second. */
export const duration = /\d[\s-]?(?:ms|milliseconds?|s|secs?|seconds?|mins?|minutes?|hours?)\b/i;

/**
 * A time scale and a row of states are relative, so a written duration would read as a measured one. A
 * row's `detail` line is not a label. The words of a row under states may take four words (spec, Timeline
 * with states), and its result is one.
 */
const timeline: Rule = (figure) => {
  const ticks = (figure.ticks ?? {}) as Data;
  const states = (figure.states ?? {}) as Data;
  return [
    ...tooLong(ticks.name, 'tick name'),
    ...list<string>(ticks.labels).flatMap((label) => tooLong(label, 'tick')),
    ...tooLong(states.name, 'name of the states'),
    ...list<string>(states.labels).flatMap((label) => tooLong(label, 'state')),
    ...list<Data>(figure.groups).flatMap(({ label }) => tooLong(label, 'group')),
    ...list<Data>(figure.lanes).flatMap(({ name, mark, entries }) => [
      ...tooLong(name, 'lane'),
      ...tooLong((mark as Data | undefined)?.label, 'mark'),
      ...list<Data>(entries).flatMap((entry) => [...tooLong(entry.name, 'row'), ...tooLong(entry.outcome, 'outcome'), ...tooLong(entry.words, 'words', 4), ...tooLong(entry.result, 'result', 1)]),
    ]),
    ...(figure.ticks === undefined ? texts(figure).filter((text) => duration.test(text)).map((text) => `"${text}" gives a duration; a time scale is relative`) : []),
  ];
};

/** A panel's name is a heading, so it may be longer than a label. A step and a report line have limits of their own (spec, Second batch). */
const blocks: Rule = ({ tiers, panels, steps }) => [
  ...list<Data>(panels).flatMap(({ result, report }) => [...tooLong(result, 'result'), ...list<Data>(report).flatMap(({ name }) => tooLong(name, 'report line', 7))]),
  ...list<Data>(steps).flatMap(({ name, where, shows, words }) => [
    ...tooLong(name, 'step'), ...tooLong(where, 'where of a step', 1), ...tooLong(shows, 'shows of a step', 4), ...tooLong(words, 'words of a step', 5),
  ]),
  ...[tiers, ...list<Data>(panels).map((panel) => panel.tiers)].flatMap((drawing) => list<Data[]>(drawing)).flat().flatMap(({ title, parts, linkTo }) => [
    ...tooLong(title, 'box'),
    ...tooLong((linkTo as Data | undefined)?.label, 'link'),
    ...list<Data>(parts).flatMap(({ name, items }) => [...tooLong(name, 'part'), ...list<string>(items).flatMap((item) => tooLong(item, 'item'))]),
  ]),
];

/** The list after the figure names every level, so each name is in the body. What a level tests may take five words, and the question is a sentence. */
const levels: Rule = ({ app, other, entries, apart }, body) => {
  const { title, first, second, button } = (app ?? {}) as Data;
  const { label, value } = (second ?? {}) as Data;
  const system = (other ?? {}) as Data;
  const last = (apart ?? {}) as Data;
  return [
    ...[...list<Data>(entries), last].flatMap(({ name, words }) => [
      ...tooLong(name, 'level'),
      ...tooLong(words, 'what a level tests', 5),
      ...(body.includes(String(name)) ? [] : [`level "${String(name)}" is not in the body`]),
    ]),
    ...[title, first, label, value, button, system.title, system.message, last.person].flatMap((text) => tooLong(text, 'part')),
  ];
};

const rules: Record<string, Rule> = { 'number-line': numberLine, matrix, timeline, blocks, levels };

/** Problems with one diagram's own words. `body` is the page body without its code fences. */
export const kindProblems = (diagram: Data, body: string) => rules[String(diagram.type)]?.(diagram, body) ?? [];

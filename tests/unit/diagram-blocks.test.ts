import { describe, expect, it } from 'vitest';
import { blocks, linkDirection, partsAcross, splitMark } from '../../src/lib/diagram-blocks';
import { diagramSchema } from '../../src/lib/diagram-schema';
import { chain, pipeline, runs } from '../fixtures/timeline-blocks/figures';
import { studyFigure } from '../support/study';

// Blocks whose data does not hold together fail the build: the collection schema rejects them.

type Data = Record<string, unknown>;
const locators = studyFigure<Data>('locator-change');
const database = studyFigure<Data>('shared-database');
const cause = studyFigure<Data>('cause-to-failure');
const oneId = studyFigure<Data>('one-id');
const reports = studyFigure<Data>('row-reports');
const problems = (figure: Data) => {
  const result = diagramSchema.safeParse(figure);
  return result.success ? '' : result.error.issues.map(({ path, message }) => `${path.join('.')} ${message}`.trim()).join('\n');
};
const [before, after] = (locators.panels ?? []) as Array<{ name: string; tiers: Data[][]; result: string }>;
const link = (target: string) => ({ label: 'starts', target });
const single = (...tiers: Data[][]) => ({ tiers, panels: undefined });

describe('the blocks schema', () => {
  it('accepts the figures on the page object and test independence pages and the fixture', () => {
    for (const figure of [locators, database, pipeline]) expect(problems(figure)).toBe('');
  });

  it.each([
    ['one panel', { panels: [before] }, 'panels'],
    ['three panels', { panels: [before, after, after] }, 'panels'],
    ['panels and tiers', { tiers: before?.tiers }, 'give tiers for one drawing, or two panels for before and after'],
    ['neither panels nor tiers', { panels: undefined }, 'give tiers for one drawing, or two panels for before and after'],
    ['a panel without a result', { panels: [before, { ...after, result: undefined }] }, 'panels.1.result'],
    ['a panel without a name', { panels: [{ ...before, name: undefined }, after] }, 'panels.0.name'],
    ['a link to a box in the other panel', { panels: [{ ...before, tiers: [[{ title: 'Test 1', linkTo: { label: 'calls', target: 'sign-in' } }]] }, after] }, 'panels.0.tiers.0.0.linkTo "Test 1" links to "sign-in", which is not a box in this drawing'],
    ['a link to a missing box', single([{ title: 'Build', linkTo: link('tset') }, { id: 'test', title: 'Test' }]), '"Build" links to "tset", which is not a box in this drawing'],
    ['a link past its neighbour', single([{ title: 'Build', linkTo: link('deploy') }, { title: 'Test' }, { id: 'deploy', title: 'Deploy' }]), '"Build" links to "deploy", which is not the next box in its row or the one box of the row below'],
    ['a link backwards', single([{ id: 'build', title: 'Build' }, { title: 'Test', linkTo: link('build') }]), '"Test" links to "build", which is not the next box'],
    ['a link to itself', single([{ id: 'build', title: 'Build', linkTo: link('build') }]), '"Build" links to "build", which is not the next box'],
    ['a link up', single([{ id: 'build', title: 'Build' }], [{ title: 'Test', linkTo: link('build') }]), '"Test" links to "build", which is not the next box'],
    ['a link across a corner', single([{ title: 'Build', linkTo: link('log') }, { title: 'Test' }], [{ title: 'Report' }, { id: 'log', title: 'Log' }]), '"Build" links to "log", which is not the next box'],
    ['a link over a row', single([{ title: 'Build', linkTo: link('log') }], [{ title: 'Test' }], [{ id: 'log', title: 'Log' }]), '"Build" links to "log", which is not the next box'],
    ['a link down into a row of boxes', single([{ title: 'Build', linkTo: link('log') }, { title: 'Test' }], [{ id: 'log', title: 'Log' }, { title: 'Report' }]), '"Build" links to "log", which is not the next box in its row or the one box of the row below'],
    ['a link down from the first box only', single([{ title: 'Test A', linkTo: link('log') }, { title: 'Test B' }], [{ id: 'log', title: 'Log' }]), 'tiers.0 link down from every box of a row, or only from its last one'],
    ['a link down from two boxes of three', single([{ title: 'Test A' }, { title: 'Test B', linkTo: link('log') }, { title: 'Test C', linkTo: link('log') }], [{ id: 'log', title: 'Log' }]), 'tiers.0 link down from every box'],
    ['a link without a label', single([{ title: 'Build', linkTo: { target: 'test' } }, { id: 'test', title: 'Test' }]), 'linkTo.label'],
    ['a repeated id', single([{ id: 'test', title: 'Test 1' }, { id: 'test', title: 'Test 2' }]), 'two boxes have the id "test"'],
    ['four boxes in a row', single([{ title: 'A' }, { title: 'B' }, { title: 'C' }, { title: 'D' }]), 'tiers.0'],
    ['an empty row', single([]), 'tiers.0'],
    ['a box with no title', single([{ parts: [{ name: 'Context' }] }]), 'tiers.0.0.title'],
    ['a box inside a box', single([{ title: 'Suite', boxes: [{ title: 'Test' }] }]), 'tiers.0.0'],
    ['a part inside a part', single([{ title: 'Suite', parts: [{ name: 'Test', parts: [{ name: 'Step' }] }] }]), 'tiers.0.0.parts.0'],
    ['a box with an empty list of parts', single([{ title: 'Suite', parts: [] }]), 'tiers.0.0.parts'],
    ['strong boxes and strong parts', single([{ title: 'Suite', strong: true, parts: [{ name: 'Test', strong: true }] }]), 'make one kind of thing strong in a figure, boxes or parts'],
    ['no description', { description: undefined }, 'description'],
    ['an unknown field', { arrows: [] }, 'arrows'],
  ])('rejects %s', (_name, changes, message) => {
    expect(problems(locators)).toBe('');
    expect(problems({ ...locators, ...changes })).toContain(message);
  });
});

describe('the steps of a blocks figure', () => {
  const steps = (oneId.steps ?? []) as Data[];
  const step = (changes: Data) => ({ steps: [{ ...steps[0], ...changes }, ...steps.slice(1)] });

  it('accepts the chains on the Why we test and Test data pages and the fixture', () => {
    for (const figure of [cause, oneId, chain]) expect(problems(figure as Data)).toBe('');
    expect(problems({ ...cause, mark: undefined })).toBe('');
  });

  it.each([
    ['two steps', { steps: steps.slice(1) }, 'steps'],
    ['five steps', { steps: [...steps, { ...steps[0], name: 'Again' }, { ...steps[0], name: 'Once more' }] }, 'steps'],
    ['a step listed twice', { steps: [steps[0], steps[0], steps[2]] }, 'the step "Create" is listed twice'],
    ['a step with no place', step({ where: undefined }), 'steps.0.where'],
    ['a step that shows nothing', step({ shows: '' }), 'steps.0.shows'],
    ['a step with no words', step({ words: undefined }), 'steps.0.words'],
    ['a step with an unknown field', step({ strong: true }), 'steps.0'],
    ['a step without the mark', step({ words: 'Returns the ID' }), 'steps.0 "Create" holds the mark "42" 0 times'],
    ['a step with the mark inside a longer number', step({ words: 'Returns ID 142' }), '"Create" holds the mark "42" 0 times'],
    ['a step with the mark inside a decimal', step({ words: 'Returns 42.5' }), '"Create" holds the mark "42" 0 times'],
    ['a step with the mark twice', step({ shows: 'POST /api/reports/42' }), '"Create" holds the mark "42" 2 times. Write it once in shows or words of every step'],
    ['steps and tiers', { tiers: [[{ title: 'Create' }]] }, 'give tiers for one drawing, or two panels for before and after, or steps for a chain'],
    ['steps and panels', { panels: locators.panels }, 'give tiers for one drawing'],
    ['no description', { description: undefined }, 'description'],
  ])('rejects %s', (_name, changes, message) => {
    expect(problems(oneId)).toBe('');
    expect(problems({ ...oneId, ...changes })).toContain(message);
  });

  it('rejects a mark without steps', () => {
    expect(problems({ ...database, mark: 'Cookies' })).toContain('mark only steps hold a mark');
  });

  it('cuts a text around its mark, and only where the mark is a word or number of its own', () => {
    expect(splitMark('DELETE /api/reports/42', '42')).toEqual(['DELETE /api/reports/', '42']);
    expect(splitMark('42 and 142 and 42', '42')).toEqual(['42', ' and 142 and ', '42']);
    for (const text of ['42.5', '1.42', '42,000', '4,42', '12:42', '42:00', '-42', '42-day', 'A-42', 'id_42', '42_000', '42nd']) expect(splitMark(text, '42'), text).toEqual([text]);
    expect(splitMark('/reports/42/edit', '42')).toEqual(['/reports/', '42', '/edit']);
    expect(splitMark('{"id":42}', '42')).toEqual(['{"id":', '42', '}']);
    expect(splitMark('"label": "Next day"', 'label')).toEqual(['"', 'label', '": "Next day"']);
    for (const end of ['.', ', then', ': done', '?id=']) expect(splitMark(`ID 42${end}`, '42')).toEqual(['ID ', '42', end]);
    expect(splitMark('Costs $4.20', '$4.20')).toEqual(['Costs ', '$4.20']);
    expect(splitMark('Shows Archived')).toEqual(['Shows Archived']);
  });
});

describe('the reports of a blocks figure', () => {
  const [loop, perRow] = (reports.panels ?? []) as Data[];

  it('accepts the reports on the Parameterised tests page and the fixture', () => {
    for (const figure of [reports, runs]) expect(problems(figure as Data)).toBe('');
  });

  it.each([
    ['a line with no result', { panels: [{ ...loop, report: [{ name: 'delivery fee' }] }, perRow] }, 'panels.0.report.0.result'],
    ['a result of another word', { panels: [{ ...loop, report: [{ name: 'delivery fee', result: 'Skipped' }] }, perRow] }, 'panels.0.report.0.result'],
    ['an empty report', { panels: [{ ...loop, report: [] }, perRow] }, 'panels.0.report'],
    ['a line listed twice', { panels: [{ ...loop, report: [{ name: 'delivery fee', result: 'Failed' }, { name: 'delivery fee', result: 'Passed' }] }, perRow] }, 'panels.0.report the line "delivery fee" is listed twice'],
    ['a panel with tiers and a report', { panels: [{ ...loop, tiers: before?.tiers }, perRow] }, 'give the panel "A loop inside one test" tiers or a report'],
    ['a panel with neither', { panels: [{ ...loop, report: undefined }, perRow] }, 'give the panel "A loop inside one test" tiers or a report'],
    ['a report beside a drawing', { panels: [before, perRow] }, 'give both panels tiers, or both a report'],
    ['a panel without a result', { panels: [{ ...loop, result: undefined }, perRow] }, 'panels.0.result'],
  ])('rejects %s', (_name, changes, message) => {
    expect(problems(reports)).toBe('');
    expect(problems({ ...reports, ...changes })).toContain(message);
  });
});

describe('the blocks layout', () => {
  const directions = (figure: Data) => {
    const { tiers = [] } = blocks.parse(figure);
    return tiers.map((row, tier) => row.map((_box, column) => linkDirection(tiers, tier, column)));
  };

  it('points an arrow across to the next box or down to the one below', () => {
    expect(directions(database)).toEqual([['down', 'down'], [undefined]]);
    expect(directions(pipeline)).toEqual([['across', 'across', 'down'], [undefined]]);
  });

  it('lays two or three parts side by side in a box with its row to itself', () => {
    expect([1, 2, 3, 4].map((count) => partsAcross(count, true))).toEqual([1, 2, 3, 1]);
    expect([1, 2, 3].map((count) => partsAcross(count, false))).toEqual([1, 1, 1]);
  });
});
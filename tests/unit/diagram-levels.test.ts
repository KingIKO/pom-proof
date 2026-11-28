import { describe, expect, it } from 'vitest';
import { diagramSchema } from '../../src/lib/diagram-schema';
import { discoverStudyPages } from '../support/study';

// A levels figure is one fixed drawing, so data with a part missing or a part too many fails the build.

type Data = Record<string, unknown>;
const levels = discoverStudyPages().flatMap(({ frontmatter }) => (Array.isArray(frontmatter.diagrams) ? frontmatter.diagrams as Data[] : []))
  .find(({ type }) => type === 'levels') ?? {};
const entries = (levels.entries ?? []) as Data[];
const problems = (figure: Data) => {
  const result = diagramSchema.safeParse(figure);
  return result.success ? '' : result.error.issues.map(({ path, message }) => `${path.join('.')} ${message}`.trim()).join('\n');
};
const without = (value: unknown, key: string) => Object.fromEntries(Object.entries(value as Data).filter(([name]) => name !== key));

describe('the levels schema', () => {
  it('accepts the figure on the test levels page', () => {
    expect(levels.type, 'the levels figure on the test levels page').toBe('levels');
    expect(problems(levels)).toBe('');
  });

  it.each([
    ['three growing levels', { entries: entries.slice(1) }, 'entries'],
    ['five growing levels', { entries: [...entries, entries[0]] }, 'entries'],
    ['a level with nothing it tests', { entries: entries.map((entry, index) => (index ? entry : without(entry, 'words'))) }, 'entries.0.words'],
    ['a level whose drawing is not put in words', { entries: entries.map((entry, index) => (index ? entry : without(entry, 'shows'))) }, 'entries.0.shows'],
    ['an empty level name', { entries: entries.map((entry, index) => (index ? entry : { ...entry, name: '' })) }, 'entries.0.name'],
    ['no form', { app: undefined }, 'app'],
    ['a form with no second field', { app: without(levels.app ?? {}, 'second') }, 'app.second'],
    ['a form with a third field', { app: { ...levels.app as Data, third: 'Notes' } }, 'app'],
    ['no other system', { other: undefined }, 'other'],
    ['no level apart', { apart: undefined }, 'apart'],
    ['a level apart with no question', { apart: without(levels.apart ?? {}, 'question') }, 'apart.question'],
    ['no description', { description: undefined }, 'description'],
  ])('rejects %s', (_name, changes, message) => {
    expect(problems(levels)).toBe('');
    expect(problems({ ...levels, ...changes }).split('\n').map((line) => line.split(' ')[0])).toContain(message);
  });
});

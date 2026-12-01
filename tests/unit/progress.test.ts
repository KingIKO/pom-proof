import { describe, expect, it } from 'vitest';
import { progressStorageKey, type ProgressAttempt } from '../../src/lib/contracts';
import { studyKey } from '../../src/lib/read-state';
import { createProgressStore } from '../../src/lib/progress';
import type { CardState } from '../../src/lib/review';

// The export carries review state next to attempts (the brief's review queue decision, applied
// from 2E's proposal): export includes it, import restores it, invalid review data is refused
// without writing anything, and an older export without review leaves current review state alone.
const reviewKey = 'pom-proof:review';
const attempt: ProgressAttempt = { problemId: 'bug-report/refund-duplicate-receipts', completedAt: '2026-11-26T09:00:00.000Z', score: 1 };
const solid: CardState = { box: 1, due: '2026-11-27T09:00:00.000Z', seen: 1, last: 'solid' };
const missed: CardState = { box: 0, due: '2026-11-26T09:10:00.000Z', seen: 2, last: 'missed' };

function memoryStorage(initial: Record<string, string> = {}, failOn?: string) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (key === failOn) throw new Error('QuotaExceededError');
      items.set(key, value);
    },
  };
}

const progressJson = (attempts: ProgressAttempt[]) => JSON.stringify({ version: 1, attempts });

describe('progress export', () => {
  it('includes the stored review cards next to the attempts', () => {
    const storage = memoryStorage({ [progressStorageKey]: progressJson([attempt]), [reviewKey]: JSON.stringify({ 'api/put-vs-patch': solid }) });
    expect(JSON.parse(createProgressStore(storage).exportJson())).toEqual({
      version: 1, attempts: [attempt], review: { 'api/put-vs-patch': solid },
    });
  });

  it('exports an empty review when nothing has been rated', () => {
    const storage = memoryStorage({ [progressStorageKey]: progressJson([attempt]) });
    expect(JSON.parse(createProgressStore(storage).exportJson())).toEqual({ version: 1, attempts: [attempt], review: {} });
  });
});

describe('progress import', () => {
  it('restores the review cards and the attempts from an export', () => {
    const source = memoryStorage({ [progressStorageKey]: progressJson([attempt]), [reviewKey]: JSON.stringify({ 'api/put-vs-patch': solid, 'agile/release-go-no-go': missed }) });
    const target = memoryStorage({ [reviewKey]: JSON.stringify({ 'fundamentals/test-levels': solid }) });
    const result = createProgressStore(target).importJson(createProgressStore(source).exportJson());
    expect(result).toEqual({ ok: true, snapshot: { version: 1, attempts: [attempt] } });
    expect(JSON.parse(target.items.get(reviewKey)!)).toEqual({ 'api/put-vs-patch': solid, 'agile/release-go-no-go': missed });
    expect(JSON.parse(target.items.get(progressStorageKey)!)).toEqual({ version: 1, attempts: [attempt] });
  });

  it.each([
    ['a box above 4', { 'api/put-vs-patch': { ...solid, box: 5 } }],
    ['a due date that is not a date', { 'api/put-vs-patch': { ...solid, due: 'tomorrow' } }],
    ['a card never seen', { 'api/put-vs-patch': { ...solid, seen: 0 } }],
    ['an unknown rating', { 'api/put-vs-patch': { ...solid, last: 'great' } }],
    ['a card that is not an object', { 'api/put-vs-patch': 'solid' }],
    ['a list instead of cards', [solid]],
    ['null', null],
  ])('refuses review data with %s and writes nothing', (_name, review) => {
    const before = { [progressStorageKey]: progressJson([]), [reviewKey]: JSON.stringify({ 'fundamentals/test-levels': solid }) };
    const storage = memoryStorage(before);
    const result = createProgressStore(storage).importJson(JSON.stringify({ version: 1, attempts: [attempt], review }));
    expect(result).toEqual({ ok: false, message: expect.stringContaining('review data is invalid') });
    expect(Object.fromEntries(storage.items)).toEqual(before);
  });

  it('keeps the current review cards when an older export has no review', () => {
    const current = JSON.stringify({ 'fundamentals/test-levels': solid });
    const storage = memoryStorage({ [progressStorageKey]: progressJson([]), [reviewKey]: current });
    const result = createProgressStore(storage).importJson(progressJson([attempt]));
    expect(result).toEqual({ ok: true, snapshot: { version: 1, attempts: [attempt] } });
    expect(storage.items.get(reviewKey)).toBe(current);
    expect(JSON.parse(storage.items.get(progressStorageKey)!)).toEqual({ version: 1, attempts: [attempt] });
  });

  it('puts the review cards back when saving the attempts fails', () => {
    const current = JSON.stringify({ 'fundamentals/test-levels': solid });
    const storage = memoryStorage({ [reviewKey]: current }, progressStorageKey);
    const result = createProgressStore(storage).importJson(JSON.stringify({ version: 1, attempts: [attempt], review: { 'api/put-vs-patch': missed } }));
    expect(result).toEqual({ ok: false, message: expect.stringContaining('could not be saved') });
    expect(storage.items.get(reviewKey)).toBe(current);
    expect(storage.items.has(progressStorageKey)).toBe(false);
  });
});

// Study read marks travel as the optional `study` field, decoded the way `review` and `sets` are
// (practice and study plan, section 5, PR 4): the format stays version 1 and a file without the
// field leaves the current marks alone.
describe('progress export and import with Study read marks', () => {
  const marks = (read: Record<string, string>) => JSON.stringify({ version: 1, read });
  const read = { 'testing-foundations/why-we-test': '2026-11-30', 'gone-module/gone-page': '2026-11-01' };
  const current = marks({ 'framework-design/page-object-model': '2026-11-20' });
  const withRemove = (storage: ReturnType<typeof memoryStorage>) =>
    Object.assign(storage, { removeItem: (key: string) => void storage.items.delete(key) });

  it('carries the stored marks, those for pages that no longer exist included', () => {
    const storage = memoryStorage({ [progressStorageKey]: progressJson([attempt]), [studyKey]: marks(read) });
    expect(JSON.parse(createProgressStore(storage).exportJson())).toEqual({
      version: 1, attempts: [attempt], review: {}, study: { version: 1, read },
    });
  });

  it('carries an empty list once every mark is undone', () => {
    const storage = memoryStorage({ [studyKey]: marks({}) });
    expect(JSON.parse(createProgressStore(storage).exportJson()).study).toEqual({ version: 1, read: {} });
  });

  it.each([
    ['none were ever saved', undefined],
    ['the stored value is damaged', 'not json'],
    ['a newer version saved them', JSON.stringify({ version: 2, read: {} })],
  ])('leaves the marks out when %s', (_name, stored) => {
    const storage = memoryStorage(stored === undefined ? {} : { [studyKey]: stored });
    expect(JSON.parse(createProgressStore(storage).exportJson())).not.toHaveProperty('study');
  });

  it('replaces the current marks on import and says how many it brought', () => {
    const source = memoryStorage({ [progressStorageKey]: progressJson([attempt]), [studyKey]: marks(read) });
    const target = memoryStorage({ [studyKey]: current });
    const result = createProgressStore(target).importJson(createProgressStore(source).exportJson());
    expect(result).toEqual({ ok: true, snapshot: { version: 1, attempts: [attempt] }, readMarks: 2 });
    expect(JSON.parse(target.items.get(studyKey)!)).toEqual({ version: 1, read });
  });

  it('keeps the current marks when the file has no study field', () => {
    const storage = memoryStorage({ [studyKey]: current });
    const result = createProgressStore(storage).importJson(progressJson([attempt]));
    expect(result).toEqual({ ok: true, snapshot: { version: 1, attempts: [attempt] } });
    expect(result).not.toHaveProperty('readMarks', expect.anything());
    expect(storage.items.get(studyKey)).toBe(current);
  });

  it.each([
    ['version 0', { version: 0, read: {} }],
    ['a bad date', { version: 1, read: { 'testing-foundations/why-we-test': '2026-02-30' } }],
    ['an id without a module', { version: 1, read: { 'why-we-test': '2026-11-30' } }],
    ['a list', ['testing-foundations/why-we-test']],
    ['null', null],
  ])('refuses marks with %s and writes nothing', (_name, study) => {
    const before = { [progressStorageKey]: progressJson([]), [studyKey]: current };
    const storage = memoryStorage(before);
    const result = createProgressStore(storage).importJson(JSON.stringify({ version: 1, attempts: [attempt], study }));
    expect(result).toEqual({ ok: false, message: 'The Study read marks are invalid. Choose a POM Proof export.' });
    expect(Object.fromEntries(storage.items)).toEqual(before);
  });

  it('says to reload when the file has marks from a newer version, and writes nothing', () => {
    const before = { [progressStorageKey]: progressJson([]), [studyKey]: current };
    const storage = memoryStorage(before);
    const result = createProgressStore(storage).importJson(JSON.stringify({ version: 1, attempts: [attempt], study: { version: 2, pages: [] } }));
    expect(result).toEqual({
      ok: false, message: 'This file has read marks from a newer version of this site. Reload the page, then import the file again.',
    });
    expect(Object.fromEntries(storage.items)).toEqual(before);
  });

  it('refuses to replace marks a newer version saved, and writes nothing', () => {
    const newer = JSON.stringify({ version: 2, read: { 'framework-design/page-object-model': '2027-01-04' } });
    const before = { [progressStorageKey]: progressJson([]), [studyKey]: newer };
    const storage = memoryStorage(before);
    const result = createProgressStore(storage).importJson(JSON.stringify({ version: 1, attempts: [attempt], study: { version: 1, read } }));
    expect(result).toEqual({ ok: false, message: expect.stringContaining('newer version of this site saved your read marks') });
    expect(Object.fromEntries(storage.items)).toEqual(before);
    // A file without marks still imports and leaves the newer marks alone.
    expect(createProgressStore(storage).importJson(progressJson([attempt]))).toMatchObject({ ok: true });
    expect(storage.items.get(studyKey)).toBe(newer);
  });

  it('puts the marks back when saving the attempts fails', () => {
    const storage = memoryStorage({ [studyKey]: current }, progressStorageKey);
    const result = createProgressStore(storage).importJson(JSON.stringify({ version: 1, attempts: [attempt], study: { version: 1, read } }));
    expect(result).toEqual({ ok: false, message: expect.stringContaining('could not be saved') });
    expect(storage.items.get(studyKey)).toBe(current);
  });

  it('removes marks again that were not stored before, when saving the attempts fails', () => {
    const storage = withRemove(memoryStorage({}, progressStorageKey));
    createProgressStore(storage).importJson(JSON.stringify({ version: 1, attempts: [attempt], study: { version: 1, read } }));
    expect(storage.items.has(studyKey)).toBe(false);
  });

  it('puts the review cards back when saving the marks fails', () => {
    const review = JSON.stringify({ 'fundamentals/test-levels': solid });
    const storage = memoryStorage({ [reviewKey]: review, [studyKey]: current }, studyKey);
    const result = createProgressStore(storage).importJson(JSON.stringify({
      version: 1, attempts: [attempt], review: { 'api/put-vs-patch': missed }, study: { version: 1, read },
    }));
    expect(result).toMatchObject({ ok: false });
    expect(Object.fromEntries(storage.items)).toEqual({ [reviewKey]: review, [studyKey]: current });
  });
});

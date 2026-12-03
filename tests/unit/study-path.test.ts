import { describe, expect, test } from 'vitest';
import { coreProgress, hasStarted, pagerOf, resumeLabel, resumeLesson, type PathLesson } from '../../src/lib/study-path';

// The reading path from the Study redesign plan, D1, D4 and D5: core lessons are the default path,
// Continue follows the reader's latest mark, and the pager stays inside the module.

const lesson = (id: string, level: PathLesson['level'] = 'core'): PathLesson => ({ id, title: id.split('/')[1], level });
// Two modules in reading order. In `tools`, an extended lesson sits between two core ones and one ends it.
const course = [
  lesson('basics/one'), lesson('basics/two', 'extended'), lesson('basics/three'),
  lesson('tools/one'), lesson('tools/two', 'extended'), lesson('tools/three'), lesson('tools/four', 'extended'),
  lesson('interview/one'), lesson('interview/two'),
];
const marks = (entries: Record<string, string>) => entries;
const ids = (lessons: readonly PathLesson[]) => lessons.map(({ id }) => id);

describe('resumeLesson', () => {
  test('with nothing read it is the first core lesson', () => {
    expect(resumeLesson(course, {})?.id).toBe('basics/one');
  });

  test('it skips extended lessons while a core lesson is unread', () => {
    // basics/one is read, so the next lesson in file order is the extended basics/two.
    expect(resumeLesson(course, marks({ 'basics/one': '2026-12-01' }))?.id).toBe('basics/three');
    // At a module's end the extended tools/four comes next in file order, and the core interview/one wins.
    expect(resumeLesson(course, marks({ 'tools/three': '2026-12-01' }))?.id).toBe('interview/one');
    // Going back to the start, the first unread core lesson wins over the earlier extended one.
    expect(resumeLesson(course, marks({ 'basics/one': '2026-12-01', 'interview/two': '2026-12-01' }))?.id).toBe('basics/three');
  });

  test('it follows the latest mark, so a reader who starts at stage E stays there', () => {
    expect(resumeLesson(course, marks({ 'interview/one': '2026-12-01' }))?.id).toBe('interview/two');
  });

  test('the latest date wins over a lesson further along', () => {
    const read = marks({ 'interview/one': '2026-11-20', 'tools/one': '2026-12-01' });
    expect(resumeLesson(course, read)?.id).toBe('tools/three');
  });

  test('on the same date the lesson furthest along is the anchor', () => {
    const read = marks({ 'tools/one': '2026-12-01', 'basics/one': '2026-12-01' });
    expect(resumeLesson(course, read)?.id).toBe('tools/three');
  });

  test('with no unread core lesson after the anchor it goes back to the first unread one', () => {
    const read = marks({ 'interview/one': '2026-12-01', 'interview/two': '2026-12-01' });
    expect(resumeLesson(course, read)?.id).toBe('basics/one');
  });

  test('an extended mark is never the anchor, so opening one from When you finish skips no core lesson', () => {
    // basics/one read, then the extended tools/four opened later: Continue stays on basics/three.
    expect(resumeLesson(course, marks({ 'basics/one': '2026-12-01', 'tools/four': '2026-12-02' }))?.id).toBe('basics/three');
    // Only an extended lesson read: the first core lesson.
    expect(resumeLesson(course, marks({ 'tools/two': '2026-12-01' }))?.id).toBe('basics/one');
  });

  test('with every core lesson read it is the first unread extended lesson, and then nothing', () => {
    const core = Object.fromEntries(course.filter(({ level }) => level === 'core').map(({ id }) => [id, '2026-12-01']));
    expect(resumeLesson(course, core)?.id).toBe('basics/two');
    const all = Object.fromEntries(ids(course).map((id) => [id, '2026-12-01']));
    expect(resumeLesson(course, all)).toBeUndefined();
  });

  test('marks for lessons that no longer exist change nothing', () => {
    expect(resumeLesson(course, marks({ 'gone/lesson': '2026-12-02' }))?.id).toBe('basics/one');
    expect(resumeLesson(course, marks({ 'gone/lesson': '2026-12-02', 'basics/one': '2026-11-01' }))?.id).toBe('basics/three');
  });
});

describe('resumeLabel and hasStarted', () => {
  test('Start before any mark, Continue after, and an extended lesson says so', () => {
    expect(resumeLabel(course[0], false)).toBe('Start: one');
    expect(resumeLabel(course[2], true)).toBe('Continue: three');
    expect(resumeLabel(course[1], true)).toBe('Continue: two (extended)');
    expect(hasStarted(course, {})).toBe(false);
    expect(hasStarted(course, marks({ 'gone/lesson': '2026-12-01' }))).toBe(false);
    expect(hasStarted(course, marks({ 'tools/four': '2026-12-01' }))).toBe(true);
  });
});

describe('coreProgress', () => {
  test('counts core lessons only', () => {
    const read = marks({ 'basics/one': '2026-12-01', 'basics/two': '2026-12-01', 'gone/lesson': '2026-12-01' });
    expect(coreProgress(course, read)).toEqual({ read: 1, total: 6 });
    expect(coreProgress(course, marks({ 'tools/four': '2026-12-01' }))).toEqual({ read: 0, total: 6 });
  });
});

describe('pagerOf', () => {
  const tools = course.filter(({ id }) => id.startsWith('tools/'));
  const pager = (id: string) => {
    const { previous, next, optional } = pagerOf(tools, id);
    return { previous: previous?.id, next: next?.id, optional: ids(optional) };
  };

  test('a core lesson goes to the next core lesson, with the extended ones between as optional', () => {
    expect(pager('tools/one')).toEqual({ previous: undefined, next: 'tools/three', optional: ['tools/two'] });
  });

  test('the last core lesson finishes the module, with the extended lessons after it as optional', () => {
    expect(pager('tools/three')).toEqual({ previous: 'tools/two', next: undefined, optional: ['tools/four'] });
  });

  test('an extended lesson goes to the next lesson in file order, and the last one finishes', () => {
    expect(pager('tools/two')).toEqual({ previous: 'tools/one', next: 'tools/three', optional: [] });
    expect(pager('tools/four')).toEqual({ previous: 'tools/three', next: undefined, optional: [] });
  });

  test('a lesson outside the module fails', () => {
    expect(() => pagerOf(tools, 'basics/one')).toThrow('"basics/one" is not in its module');
  });
});

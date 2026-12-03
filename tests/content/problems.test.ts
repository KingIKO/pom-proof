import { describe, expect, it } from 'vitest';
import { problemSchema } from '../../src/lib/problem-schema';
import { discoverProblems } from '../support/problems';
import { lessonLinkProblem, reportLessonTags } from '../support/study';

describe('problem lesson links', () => {
  it('point to written lessons that list the problem topic', () => {
    const findings = discoverProblems().flatMap(({ id, data }) => {
      const problem = lessonLinkProblem(data, 'practiceTopics');
      return problem ? [`content/problems/${id}.md: ${problem}`] : [];
    });
    expect(findings).toEqual([]);
  });

  it('report tagged counts per folder', () => {
    reportLessonTags('Problems', discoverProblems().map(({ id, data }) => ({
      folder: id.slice(0, id.lastIndexOf('/')), lesson: data.lesson,
    })));
  });
});

describe('the problem lesson checks catch planted mistakes', () => {
  const base = discoverProblems().find(({ id }) => id === 'diagnosis/two-save-buttons')!.data;
  const lesson = 'playwright/locators-and-auto-waiting';

  it('accepts a lesson with the problem topic', () => {
    const data = problemSchema.parse({ ...base, lesson });
    expect(data.lesson).toBe(lesson);
    expect(lessonLinkProblem(data, 'practiceTopics')).toBeUndefined();
  });

  it('rejects a misspelt lesson key', () => {
    const result = problemSchema.safeParse({ ...base, lessons: lesson });
    expect(result.error?.issues).toContainEqual(expect.objectContaining({ code: 'unrecognized_keys', keys: ['lessons'] }));
  });

  it('rejects a malformed lesson id', () => {
    const result = problemSchema.safeParse({ ...base, lesson: 'playwright' });
    expect(result.error?.issues).toContainEqual(expect.objectContaining({ path: ['lesson'] }));
  });

  it.each([
    ['a missing Study lesson', 'playwright/not-written', 'lesson "playwright/not-written" does not exist'],
    ['a lesson without the problem topic', 'testing-foundations/why-we-test',
      'lesson "testing-foundations/why-we-test" does not list topic "playwright" in practiceTopics'],
  ])('reports %s', (_name, lesson, message) => {
    expect(lessonLinkProblem(problemSchema.parse({ ...base, lesson }), 'practiceTopics')).toBe(message);
  });
});

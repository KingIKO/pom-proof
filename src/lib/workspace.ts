import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import type { Answer, GradeResult, Grader, Kind, Problem } from './contracts';
import { createProgressStore, notifyProgressChange } from './progress';

function matchesKind<K extends Kind>(answer: Answer, kind: K): answer is Answer<K> {
  return answer.kind === kind;
}

/**
 * False in the built page, true once the workspace's script runs. Until then a click or typed text would change the
 * control and not the answer, and Submit would reload the page, so a workspace puts everything in a
 * `fieldset.workspace-controls` that is disabled until it is ready. Going back to the page would do the same harm: the
 * browser puts the old values in the controls and not in the answer, so they also have `autoComplete="off"`.
 */
export function useReady(): boolean {
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => setReady(true), []);
  return ready;
}

export function useGradeHook<K extends Kind>(problem: Problem<K>, grade: Grader<K>): void {
  useEffect(() => {
    const hook: NonNullable<Window['__pomproof']> = {
      async grade(answer) {
        if (!matchesKind(answer, problem.kind)) {
          return {
            kind: problem.kind,
            status: 'invalid-answer',
            message: 'Answer kind does not match the problem',
          };
        }
        return grade(problem, answer);
      },
    };
    window.__pomproof = hook;
    return () => {
      if (window.__pomproof === hook) delete window.__pomproof;
    };
  }, [problem, grade]);
}

export function recordResult(problemId: string, result: GradeResult): void {
  if (result.status !== 'graded') return;
  try {
    createProgressStore(window.localStorage).record({
      problemId,
      completedAt: new Date().toISOString(),
      score: result.score,
    });
    notifyProgressChange();
  } catch (error) {
    console.warn('Progress could not be saved', error);
  }
}

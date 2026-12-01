import { test, type Page } from '@playwright/test';

/** A part of a test with a name of its own, such as a page, a state or a window size. The check names it in its messages. */
export type Step = [label: string, check: (label: string) => Promise<unknown>];

/**
 * Runs the steps of a test, each with the time a test of its own would have. A step that stops early, such as a page
 * that did not load, does not hide the steps after it: the test fails with what every stopped step said. A step that
 * added errors leaves a screenshot of the page it saw, since the test's own shows the last one only.
 */
export async function eachStep(page: Page, steps: Step[]) {
  const { timeout } = test.info().project;
  test.setTimeout(test.info().timeout + timeout * steps.length);
  // An action gives up before its step does: one left waiting would act on the page of a later step.
  page.setDefaultTimeout(timeout / 2);
  const stopped: string[] = [];
  for (const [index, [label, check]] of steps.entries()) {
    const errors = test.info().errors.length;
    let running = true;
    let said: string | undefined;
    await test.step(label, () => check(label).finally(() => { running = false; }), { timeout }).catch((error: Error) => { said = error.message; });
    if (said !== undefined) stopped.push(`${label}: ${said}`);
    if (said !== undefined || test.info().errors.length > errors) {
      const body = await page.screenshot({ timeout: 5_000 }).catch(() => undefined);
      if (body) await test.info().attach(label, { body, contentType: 'image/png' });
    }
    // A step that ran out of time is still busy with the page, so what follows on it proves nothing.
    if (running) {
      const rest = steps.slice(index + 1).map(([next]) => next);
      if (rest.length) stopped.push(`Not checked, because ${label} ran out of time: ${rest.join(', ')}`);
      break;
    }
  }
  if (stopped.length) throw new Error(stopped.join('\n\n'));
}

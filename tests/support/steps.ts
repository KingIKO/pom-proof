import { test } from '@playwright/test';

/**
 * Runs a check per item, each as a step of one test. A check that stops early, such as a page that did not load, does
 * not hide the items after it: the test then fails with what every stopped check said.
 */
export async function eachStep<T>(items: T[], labelOf: (item: T) => string, check: (item: T, label: string) => Promise<void>) {
  const stopped: Array<{ label: string; error: Error }> = [];
  for (const item of items) {
    const label = labelOf(item);
    await test.step(label, () => check(item, label)).catch((error: Error) => { stopped.push({ label, error }); });
  }
  if (stopped.length === 1) throw stopped[0].error;
  if (stopped.length) throw new Error(stopped.map(({ label, error }) => `${label}: ${error.message}`).join('\n\n'), { cause: stopped[0].error });
}

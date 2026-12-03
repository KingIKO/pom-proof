---
title: Web-first assertions and timeouts
module: playwright
order: 2
level: core
summary: Give the page time to show the expected result. Choose how long to wait and what a failure should stop.
minutes: 3
prerequisites: [automation-fundamentals/assertions-that-retry]
outcomes:
  - Explain why checking visibility once can miss a result that appears later.
  - Choose a timeout for one check without changing the rest of the suite.
  - Decide when to collect several failures or retry a block of checks.
useWhen:
  - A user-facing result may appear after the action ends.
  - Several checks can report useful results even if one fails.
avoidWhen:
  - A soft check would let the test continue on the wrong screen.
  - A block retried with `toPass` could submit the same request twice.
mistakes:
  - mistake: Check `isVisible()` once for a banner that appears after saving.
    instead: Pass the banner's locator to `expect` and await `toBeVisible()`. Playwright can then check again until the banner appears or the check times out.
practiceTopics: [assertions, test-code-review, playwright]
questionTopics: [playwright, framework-design]
examples:
  - title: Check a finished import
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('shows the import result', async ({ page }) => {
            await page.goto('/imports');
            await page.getByRole('button', { name: 'Import' }).click();
            const done = page.getByRole('heading', {
              name: 'Import complete',
              exact: true,
            });

            // Wrong: reads once.
            // expect(await done.isVisible())
            //   .toBe(true);
            // Right: checks again if needed.
            await expect(done).toBeVisible();

            await expect.soft(page.getByTestId('imported'))
              .toHaveText('12 imported');
            await expect.soft(page.getByTestId('skipped'))
              .toHaveText('0 skipped');
          });
  - title: Reload until the history shows the import
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('lists the finished import', async ({ page }) => {
            await page.goto('/import-history');
            const record = page.getByRole('row', {
              name: 'June import Complete',
              exact: true,
            });

            await expect(async () => {
              await page.reload();
              await expect(record).toBeVisible({ timeout: 2_000 });
            }).toPass({ timeout: 20_000 });
          });
sources:
  - { label: "Playwright: Assertions", url: "https://playwright.dev/docs/test-assertions", type: primary }
  - { label: "Playwright: Timeouts", url: "https://playwright.dev/docs/test-timeouts", type: primary }
  - { label: "Playwright: Best practices", url: "https://playwright.dev/docs/best-practices", type: primary }
---
## What it is

A web-first assertion is Playwright's check for a browser state that may take time to appear. Pass `expect` a locator, which describes how to find an element. It checks again until the state matches or its timeout, the longest it may wait, ends. Then `await` the check so the test waits for the result before moving on.

## How it works

1. The import example clicks Import once. The commented check calls `isVisible()` once, which can return `false` before the import ends. Putting `await` inside that check only waits for the one read.
2. `await expect(done).toBeVisible()` lets Playwright find the heading and check its visibility again if needed. It never clicks Import again.
3. Once the heading is visible, check both counts with `expect.soft`. A soft assertion records the failure and lets the test continue. The test still fails if either count is wrong.
4. In the history example, the app only fetches fresh results on reload. `toPass` retries the whole block when a check inside it fails, so each attempt reloads before checking for the row. Each attempt gives the row two seconds to appear.

Playwright Test's default timeouts:

- Test: 30 seconds, including setup for that test.
- Retrying locator assertion: 5 seconds. A longer assertion timeout does not extend the test's limit.
- `toPass`: 0, meaning no limit of its own. It ignores the regular assertion timeout.

## Why it helps

Both import checks can report bad counts from one run. If the heading never appears, the test fails there, before either count check runs.

Find out why a result is slow or missing before raising a timeout. If the result needs longer, pass a `timeout` in milliseconds to that check.

Playwright recommends the ESLint rule `@typescript-eslint/no-floating-promises`. ESLint checks code without running it, and this rule flags a missing `await`.

## When not to use it

Use a normal assertion for the heading because the count checks need a completed import. Soft checks can keep running and spend time checking the wrong screen if a prerequisite fails.

Keep actions that change data, such as starting an import, out of `toPass`. Every failed attempt can repeat them. Give `toPass` its own limit.

---
title: Traces, reports and retries
module: playwright
order: 7
level: core
summary: Use the report to see which attempt failed and the trace to see what happened during that attempt.
minutes: 4
prerequisites: [automation-fundamentals/flaky-tests]
outcomes:
  - Find the failed attempt of a flaky test in the HTML report.
  - Name meaningful parts of a test with `test.step` and inspect them after a failure.
  - Explain which attempt `on-first-retry` records.
useWhen:
  - A failure on the build server is hard to reproduce on your machine.
  - An intermittent failure needs evidence from more than one attempt.
avoidWhen:
  - Recording every attempt would spend more time and disk space than the suite needs.
  - A clean-looking rerun would close the bug without explaining the first result.
mistakes:
  - mistake: Open an `on-first-retry` trace expecting to see the original failure.
    instead: Use `retain-on-first-failure` when you need the original failure. Playwright records the first attempt and keeps its trace if that attempt fails.
questionTopics: [playwright, flaky-tests]
examples:
  - title: Name the export steps in the report
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test.use({ trace: 'on-first-retry' });
          test.describe.configure({ retries: 1 });

          test('offers a download after export', async ({ page }) => {
            await test.step('Request the export', async () => {
              await page.goto('/orders');
              await page.getByRole('button', { name: 'Export' }).click();
            });

            await test.step('Check the download', async () => {
              const download = page.getByRole('link', { name: 'Download' });
              await expect(download).toBeVisible();
            });
          });
sources:
  - { label: "Playwright: Trace Viewer", url: "https://playwright.dev/docs/trace-viewer", type: primary }
  - { label: "Playwright: Reporters", url: "https://playwright.dev/docs/test-reporters", type: primary }
  - { label: "Playwright: Retries", url: "https://playwright.dev/docs/test-retries", type: primary }
  - { label: "Playwright: Test API", url: "https://playwright.dev/docs/api/class-test", type: primary }
  - { label: "Playwright: Release notes", url: "https://playwright.dev/docs/release-notes", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - "Playwright 1.59 added `retain-on-failure-and-retries` to keep traces from all attempts when a test fails on any attempt."
---
## What it is

A trace records one test attempt. It includes actions, snapshots of the page structure, requests and replies over the network, and messages from the browser console. The Trace Viewer opens that recording. A report lists the tests and their results. A retry runs the whole failed test again.

## How it works

A reporter decides how Playwright writes results. Use HTML to browse locally. In continuous integration (CI), where tests run automatically, choose a format your system can read, such as JUnit XML.

Read the result in the report:

- Passed: The first attempt passes.
- Failed: Every attempt fails.
- Flaky: The test fails at first and passes on a retry.

Open the test in the HTML report to see each attempt separately. The first failure stays visible even if a retry passes.

The retry runs in a new worker, the process that runs tests, with a new browser. Any `beforeAll` setup for the test runs again. Check whether the fresh browser or setup explains the difference.

If a failure is hard to repeat locally, check the CI report and any trace before rerunning. Choose what to record:

- `on-first-retry`: Playwright recommends this for CI. It records only the first retry, so it skips the cost of recording the first run. Retries are off by default, so set `retries` or this mode records nothing. The retry might pass. Read the first run's error too.
- `retain-on-failure`: Records every attempt and keeps only failed attempts. Even passes take time to record.
- `retain-on-failure-and-retries`: Records every attempt and keeps them all if any attempt fails. You can compare failed and passing attempts, but saving both uses more disk space. Playwright added this mode in 1.59.

Open the trace from the report or run `npx playwright show-trace path/to/trace.zip` for a saved file.

## Why it helps

Use `test.step` to give each part of the test a name in the report. In the export example, “Request the export” names the action and “Check the download” names the check. Both are part of the same test. A failed check in a step still fails the test.

Suppose the report shows that “Check the download” failed. In the trace, compare the page before and after the export click. Look at the reply to the export request. A failed reply can explain why there is no download link, even though the link check is where the test timed out.

## When not to use it

Avoid tracing every passing test in a large suite. Recording those traces takes extra time and storage.

Do not treat a passing retry as a fix. A test that passes only on retry is flaky. Keep the failed attempt in view, even when the job can continue.

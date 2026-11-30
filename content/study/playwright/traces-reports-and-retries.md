---
title: Traces, reports and retries
module: playwright
order: 7
level: core
summary: Use the report to see which attempt failed and the trace to see what happened during that attempt.
minutes: 3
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
practiceTopics: [reporting]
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
---
## What it is

A trace records one test attempt. It includes actions, snapshots of the page structure, requests and replies over the network, and messages from the browser console. The Trace Viewer opens that recording. A report lists the tests and their results. A retry runs the whole failed test again.

## How it works

Use the HTML reporter for a report you can browse locally. A reporter decides how Playwright writes the results. In continuous integration (CI), where tests run automatically, choose a format your system can read, such as JUnit XML.

If the first attempt passes, the report shows **Passed**. If every attempt fails, it shows **Failed**.

A failure followed by a pass shows up as **Flaky**. In the HTML report, open the test to inspect its first run and retry separately. The first failure remains visible even if a retry passes. Investigate why the attempts differed.

If a failure is hard to repeat locally, open the CI report and trace before rerunning the suite. Playwright recommends `trace: 'on-first-retry'` in the test configuration. This records only the first retry, which might pass. Open the first run's error as well. Use `retain-on-failure` if you need a recording of the failed attempt itself.

Open a trace from the report or use `npx playwright show-trace path/to/trace.zip` to open the saved file.

## Why it helps

Use `test.step` to name a group of actions in the report. In the export example, “Request the export” describes what the test does, while “Check the download” names the outcome. Both are parts of one test. If a check throws an error in a step, the test fails unless the test handles that error.

Suppose the report shows that “Check the download” failed. In the trace, compare the page before and after the export click. Look at the reply to the export request. A failed reply can explain why there is no download link, even though the link check is where the test timed out.

## When not to use it

Avoid recording every passing test in a large suite. It takes extra time and space, and most of those recordings may never be opened. Choose which attempts to record based on the evidence you need.

Do not treat a passing retry as a fix. A test that passes only on retry is flaky. Keep the failed attempt in view, even when the job can continue.

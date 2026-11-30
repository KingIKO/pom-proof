---
title: Reports, traces and artefacts
module: ci-and-scale
order: 4
level: extended
summary: Use reports to show what the tests covered and what risk remains. Save the files that explain a failed run.
minutes: 2
prerequisites: [ci-and-scale/tests-in-ci]
outcomes:
  - Write a short report that tells a reader what was tested and what remains at risk.
  - Choose files that help a teammate diagnose a failure.
  - Explain why an Allure trend needs evidence from earlier runs.
useWhen:
  - A test run needs a record that teammates can read once the job ends.
avoidWhen:
  - You are keeping large files with no decision about when to delete them.
questionTopics: [ci-git-docker]
sources:
  - { label: "Playwright: Reporters", url: "https://playwright.dev/docs/test-reporters", type: primary }
  - { label: "Playwright: Trace Viewer", url: "https://playwright.dev/docs/trace-viewer", type: primary }
  - { label: "Playwright: Continuous integration", url: "https://playwright.dev/docs/ci", type: primary }
  - { label: "Playwright: Keeping CI artefacts private", url: "https://playwright.dev/docs/ci-intro", type: primary }
  - { label: "ISTQB: Foundation level syllabus, test reporting", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "Allure Report: History and retries", url: "https://allurereport.org/docs/history-and-retries/", type: primary }
---
## What it is

A test report summarises what ran and what the results mean. A CI artefact is a file the automated job keeps after it runs. Reports can be artefacts, along with logs, screenshots and traces. A trace records what happened during the test, such as browser actions and network requests.

## How it works

1. Pick a format for the reader. Playwright's dot reporter prints one character for each successful test in the job log. A teammate can open each result in an HTML report. Use JUnit XML or JSON, both structured file formats, if another tool needs to read the results.
2. Set CI to upload the report and failure evidence even if a test fails. Link each trace or screenshot to the test and attempt it came from. Playwright's Trace Viewer shows the page before and after each action and shows network request headers and bodies. Traces can contain credentials, so store them where only trusted people can open them.
3. Tell the release team what passed, what failed and how much of the plan you covered. Name what could still go wrong and what you'll check next.
4. Keep results across runs to show a trend. Allure Report builds reports from test results and uses a unique identifier to match each test with earlier runs. For most CI servers Allure supports, a plugin keeps that history. Otherwise, set up history yourself. Retries within one run don't count toward that history.

## Why it helps

A short checkout report for the release team might read:

- Passed: 38 of 40 checkout checks.
- Failed: 2. The order confirmation stayed blank in both. Traces are linked for the developers.
- Not run: 5 refund checks because the test payment service was down.
- Risk: no evidence about refunds in this build.
- Next: run the refund checks once the service is back.

Compare results over time for checks that cover the same flows. A test that alternates between passing and failing deserves a closer look. A single passing run can hide that pattern.

## When not to use it

Set a retention period, the time CI keeps uploaded files. Save what will help someone investigate. Keeping screenshots or videos of every passing test indefinitely gives readers more files to sort through.

Don't use a pass percentage alone to call a build ready. A report can look better simply because fewer risky flows ran.

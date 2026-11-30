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
  - { label: "ISTQB: Foundation level syllabus, test reporting", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "Allure Report: History and retries", url: "https://allurereport.org/docs/history-and-retries/", type: primary }
---
## What it is

A test report summarises what ran and what the results mean. A CI artefact is a file the automated job keeps after it runs. Reports can be artefacts, along with logs, screenshots and traces. A trace records what happened during the test, such as browser actions and network requests.

## How it works

1. Choose outputs by who will read them. Playwright's dot reporter prints one character for each successful test in the job log. An HTML report lets a teammate open each test result in a browser. Use JUnit XML or JSON, both structured file formats, if another tool needs to read results.
2. Upload the report and the evidence for failures even when a test fails. Link a trace or screenshot to the failing test and attempt. Playwright's Trace Viewer lets you see the page before and after each action and inspect network requests.
3. Write a short report for the people deciding what to do next. State what passed, what failed and how much of the planned work you tested. Name any remaining risk, what could still go wrong, and what you plan to check next.
4. Keep results across runs to show a trend. Allure Report links matching tests across runs by identifier, a value that tells it which test is which. Carry the history forward when you generate a report. Retries of one test in a single run don't show how it behaved across builds.

## Why it helps

For example, 38 of 40 checkout checks passed. In both failures, the order confirmation stayed blank. Five planned refund checks didn't run because the test payment service was down. The team still has no evidence about refunds in this build. The report names that risk for the release team and links the two checkout traces for the developers.

Compare results over time for checks that cover the same flows. A test that alternates between passing and failing deserves a closer look. A single passing run can hide that pattern.

## When not to use it

Set a retention period, the time CI keeps uploaded files. Save the evidence that helps someone investigate. Keeping screenshots or videos of every passing test indefinitely gives readers more files to sort through.

Don't use a pass percentage alone to call a build ready. A report can look better simply because fewer risky flows ran.

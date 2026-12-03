---
title: Retry and quarantine policy
module: ci-and-scale
order: 3
level: extended
summary: Keep the first failure visible. When you move a test out of required checks, keep running it and set a date to review it.
minutes: 3
prerequisites: [automation-fundamentals/flaky-tests]
outcomes:
  - Set a policy for first failures, passes on retry and repeat failures.
  - Explain what keeps a quarantined test visible and what earns its return.
useWhen:
  - An intermittent result needs a clear place in the merge policy.
avoidWhen:
  - A rerun would overwrite the evidence you need to find the fault.
practiceTopics: [reporting]
questionTopics: [flaky-tests, ci-git-docker]
examples:
  - title: Keep a pass on retry visible in the job result
    variants:
      - lang: bash
        label: Playwright CLI
        code: |
          npx playwright test tests/checkout.spec.ts \
            --retries=1 --fail-on-flaky-tests
sources:
  - { label: "Playwright: Retries", url: "https://playwright.dev/docs/test-retries", type: primary }
  - { label: "Playwright: Test command options", url: "https://playwright.dev/docs/test-cli", type: primary }
  - { label: "pytest: Flaky tests", url: "https://docs.pytest.org/en/stable/explanation/flaky.html", type: primary }
  - { label: "Google Testing Blog: Flaky tests", url: "https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html", type: practitioner }
  - { label: "Martin Fowler: Non-deterministic tests", url: "https://martinfowler.com/articles/nonDeterminism.html", type: practitioner }
expertsDisagree:
  - question: What should CI do when a test flakes?
    note: A retry records another result, and quarantine changes which results can block a merge.
    positions:
      - view: Google wrote in 2016 that it could rerun failing tests before merge. It warned that reporting a failure only after three in a row encourages developers to ignore flakiness.
        holdsWhen: The team still records and investigates each first failure.
        source: https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html
      - view: pytest warns against leaving a manual quarantine in place permanently. Fowler recommends making sure tests don't stay there too long.
        holdsWhen: A temporary exception could become a gap in required coverage.
        source:
          - https://docs.pytest.org/en/stable/explanation/flaky.html
          - https://martinfowler.com/articles/nonDeterminism.html
---
## What it is

You need to decide what CI should do when checkout fails first and passes on a second attempt. A retry runs the same test again after a failure. Quarantine runs a test separately so its result no longer blocks a merge.

## How it works

Agree what each result means before enabling retries. This team fails the check on a flaky result:

| Attempt history | What the team does |
| --- | --- |
| First run passes | Record a pass. |
| First run fails, retry passes | Record a flaky result and keep the required check failed. Keep the first failure and investigate. |
| Both runs fail | Keep the required check failed and investigate. |

The example allows one retry for evidence. In Playwright Test, `--fail-on-flaky-tests` keeps the job failed even if the retry passes. A pass on retry cannot tell you whether the fault was in the app, the test or its setup.

If you quarantine a test, keep running it in a separate job and publish its results. Give the issue an owner and a review date. Say which behaviour lost coverage in the required job. Put the test back once you fix the cause and it passes repeated runs with retries off.

## Why it helps

The report tells the team whether a change passed straight away or only after another attempt. A separate quarantine job keeps failures visible without letting that test block unrelated changes. For a critical flow such as checkout, keep another reliable check in the required job if it covers the same risk.

## When not to use it

Don't retry until the report turns green. Retries neither fix the fault nor show that users are safe from it. Avoid moving a consistently failing product check out of the required job to get a merge through. If the review date passes without a fix, don't leave the test there. Fix it, or replace it with a reliable required check for the same risk.

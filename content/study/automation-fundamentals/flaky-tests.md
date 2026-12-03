---
title: Flaky tests
module: automation-fundamentals
order: 7
level: core
summary: A flaky test sometimes passes and sometimes fails on unchanged code. The first failure can help you find what changed between runs.
minutes: 3
prerequisites: [automation-fundamentals/test-independence, automation-fundamentals/waiting-and-synchronisation]
outcomes:
  - Use first-attempt evidence to investigate an intermittent failure.
  - Explain what a pass after a rerun tells you and what it leaves open.
useWhen:
  - The same version produces both a failure and a pass.
avoidWhen:
  - Your team would discard the first failure and count only the final result.
  - No one will take responsibility for fixing a test removed from the main run.
mistakes:
  - mistake: Close a sign-in bug after the test passes once on its own.
    instead: Run the sign-in test several times with `--repeat-each` and `--retries=0`. A test that fails intermittently may still pass once.
practiceTopics: [test-isolation, reporting]
questionTopics: [flaky-tests, behavioral, agile, bug-reports]
sources:
  - { label: "pytest: Flaky tests", url: "https://docs.pytest.org/en/stable/explanation/flaky.html", type: primary }
  - { label: "Playwright: Retries", url: "https://playwright.dev/docs/test-retries", type: primary }
  - { label: "Playwright: Test command options", url: "https://playwright.dev/docs/test-cli", type: primary }
  - { label: "Playwright: Clock", url: "https://playwright.dev/docs/clock", type: primary }
  - { label: "Martin Fowler: Non-deterministic tests", url: "https://martinfowler.com/articles/nonDeterminism.html", type: practitioner }
expertsDisagree:
  - question: Should you retry or quarantine a flaky test?
    note: Retries can help detect flakiness if the first failure stays visible. Quarantine gives the team time to fix it.
    positions:
      - view: Playwright Test has built-in retries. When a failed test passes on a retry, the runner labels it flaky.
        holdsWhen: You retain both outcomes and investigate the difference between attempts.
        source: https://playwright.dev/docs/test-retries
      - view: pytest lists rerun plugins as a way to reduce disruption. Its docs call a lasting non-strict `xfail` mark, a kind of manual quarantine, "rather dangerous".
        holdsWhen: A team marks a failing test as expected to fail and never removes the mark, so its failures stop counting.
        source: https://docs.pytest.org/en/stable/explanation/flaky.html
      - view: Fowler recommends a limit on quarantine. He gives two examples, a cap of eight tests or a week at most for each test.
        holdsWhen: The team needs to keep flaky tests out of the required checks and has time set aside to fix them.
        source: https://martinfowler.com/articles/nonDeterminism.html
---
## What it is

A flaky test passes in some runs and fails in others without a code change. Its result can depend on something the test does not control. The bug can be in the test, the app or the environment.

## How it works

Compare the first failure with a passing run. Group what could have changed between runs:

- Shared state: if two tests write to the same account, run them on separate accounts and compare.
- Timing: a page can redraw after data arrives. A test that reads the old status before the redraw can fail. Wait for the status you expect.
- Dependencies and resources: a remote service can fail, or one test can leave a connection open that affects another.
- Clock: a test near midnight may read a different date on its next run. If the test needs a known date, use Playwright's `page.clock.setFixedTime` method to fix the date the browser reads.

Tests that call an API directly can also flake. They skip the browser, but they can still share data, rely on a remote service or check a result before the server finishes updating it.

To reproduce a rare failure and check a fix:

1. Pick the test that failed and save its first error.
2. Run it repeatedly with retries off. For example, if `tests/sign-in.spec.ts` contains only that test, run this in Bash:

   ```sh
   npx playwright test \
     tests/sign-in.spec.ts \
     --repeat-each=200 \
     --workers=1 \
     --retries=0
   ```

   The 200 runs go one at a time, so copies cannot overlap. Data left by one run can still fail the next.
3. Divide failures by runs. If 4 of 200 runs fail, the observed failure rate is 2%. If none fail, the cause may be a clash with another test, so run it with the test you suspect.
4. Change one suspected cause. Repeat under the same conditions and compare the rates.

## Why it helps

When failures often vanish on a rerun, people learn to ignore them. They can miss a real problem with the next code change. Keeping the first failure gives you something to investigate even when the next attempt passes. Playwright Test labels a test flaky if it fails first and passes on a retry.

## When not to use it

If you need to keep unreliable results out of required checks, quarantine the test. This means running it separately while someone fixes it. Name an owner and agree when to put it back. Leaving the test there indefinitely removes protection from the main run. A rerun can expose the problem, but it cannot repair it.

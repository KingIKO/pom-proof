---
title: Tests in the CI pipeline
module: ci-and-scale
order: 1
level: core
summary: Require Checkout smoke on every pull request. Run it again after merge and check the live build after deploy.
minutes: 4
prerequisites: [automation-fundamentals/what-to-automate]
outcomes:
  - Tell a required check from a check that only reports.
  - Decide which checks to run before merge, after merge and after deploy.
useWhen:
  - You want a failing test to keep a change out of the shared branch.
avoidWhen:
  - The required job takes so long or fails so often by mistake that the team stops trusting it.
habits:
  - habit: "Assuming a required check runs on every path to merge."
    ask: "What starts this check for the change that will actually merge?"
    why: "A required check holds the merge until the check reports a status GitHub accepts. With GitHub Actions, the merge queue uses a separate event, so check that the workflow runs for that event too."
practiceTopics: [ci]
questionTopics: [ci-git-docker]
examples:
  - title: Run Checkout smoke before and after merge
    variants:
      - lang: yaml
        label: GitHub Actions
        code: |
          name: Checkout smoke
          on:
            pull_request:
            merge_group:
            push:
              branches: [main]
          permissions:
            contents: read
          jobs:
            smoke:
              name: Checkout smoke
              runs-on: ubuntu-latest
              steps:
                - uses: actions/checkout@v7
                - uses: actions/setup-node@v7
                  with:
                    node-version: '24'
                - run: npm ci
                - run: npx playwright install --with-deps chromium
                - run: npm run test:checkout-smoke
diagrams:
  - id: check-timing
    type: timeline
    title: When each check runs
    note: PR is the pull request before merge. Main is after merge, and Live is after deploy.
    description: The bars step from left to right, with two under Main. Only the first bar is darker because it marks the merge gate.
    ticks: { name: Stage, labels: [PR, Main, Live] }
    lanes:
      - entries:
          - { name: Checkout smoke, spans: [{ from: 0, to: 1 }], strong: true }
          - { name: Checkout smoke, spans: [{ from: 1, to: 2 }] }
          - { name: Wider suite, spans: [{ from: 1, to: 2 }] }
          - { name: Live smoke, spans: [{ from: 2, to: 3 }] }
sources:
  - { label: "Playwright: Continuous integration", url: "https://playwright.dev/docs/ci", type: primary }
  - { label: "Continuous integration: Practitioner guide", url: "https://martinfowler.com/articles/continuousIntegration.html", type: practitioner }
  - { label: "GitHub: Protected branches", url: "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches", type: primary }
  - { label: "GitHub: Rulesets", url: "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets", type: primary }
  - { label: "GitHub: Merge queue", url: "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue", type: primary }
---
## What it is

Continuous integration (CI) means combining changes often, with an automated build and tests. A CI pipeline is the set of jobs that runs those checks. A pull request proposes changes for review before they join the shared branch, usually called `main`.

A merge gate is a check that must pass before the change can join `main`. A job can run automatically and still leave people free to merge when it fails. Making its result required is a separate step.

## How it works

Say a shop needs to keep checkout working. Checkout smoke is its smoke test, a quick check that the basic flow works. Run Checkout smoke before and after merge. The Wider suite runs on `main`, and Live smoke checks the deployed build.

```diagram
check-timing
```

1. Before merge: run Checkout smoke on every pull request, including updates. Use GitHub branch protection or a ruleset to require Checkout smoke. GitHub accepts successful, skipped and neutral statuses for required checks. A failure blocks the merge.
2. After merge: rerun Checkout smoke on `main`, then run the Wider suite, such as tax tests for several regions. Fix a late failure promptly. Add a quick test for the bug to Checkout smoke if you can. The failure can inform a release decision, but the change has already merged.
3. After deploy: once deployment succeeds, run Live smoke to check that a test cart can still reach checkout. This tells you whether checkout works on the running build.

A pull request can pass on its own and break `main` when combined with other changes. GitHub can require the branch to be up to date before merging.

GitHub's merge queue checks against the latest target branch and any changes ahead in the queue. With GitHub Actions, trigger Checkout smoke on `merge_group` too, so queued changes get a result.

The example assumes your project defines the `test:checkout-smoke` script. Make sure the tests actually run on the events you intend to gate.

## Why it helps

Checkout smoke gives contributors a chance to fix a problem before it reaches `main`. Keep it fast and reliable. One practitioner guide aims for a first stage within ten minutes.

Playwright recommends one worker, or test process, in CI for stability. A powerful self-hosted runner may run tests in parallel. If one job takes too long, Playwright shows how to shard the suite, or split it across jobs.

## When not to use it

A nightly suite can catch a bad merge, but by then the change is already on `main`. Keep Checkout smoke on pull requests even if you run the Wider suite on a schedule.

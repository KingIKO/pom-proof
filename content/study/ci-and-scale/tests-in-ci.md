---
title: Tests in the CI pipeline
module: ci-and-scale
order: 1
level: core
summary: Run fast tests on every pull request and require them to pass before it merges. Later checks can still catch problems in the merged or deployed build.
minutes: 3
prerequisites: [automation-fundamentals/what-to-automate]
outcomes:
  - Tell a required check from a check that only reports.
  - Decide which checks to run before merge, after merge and after deploy.
useWhen:
  - You want a failing test to keep a change out of the shared branch.
avoidWhen:
  - The required job takes so long or fails so often by mistake that the team stops trusting it.
questionTopics: [ci-git-docker]
diagrams:
  - id: check-timing
    type: timeline
    title: When each check runs
    note: PR is the pull request before merge. Main is after merge, and Live is after deploy.
    description: The bars step from left to right. The first bar is darker because it marks the required check.
    ticks: { name: Stage, labels: [PR, Main, Live] }
    lanes:
      - entries:
          - { name: Required tests, spans: [{ from: 0, to: 1 }], strong: true }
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

Continuous integration (CI) means combining changes often and having an automated job build and test them. A CI pipeline is the set of jobs that runs those checks. A pull request proposes changes for review before they join the shared branch, usually called `main`.

A merge gate is a check that must pass before the change can join `main`. A job can run automatically and still leave people free to merge when it fails. Making its result required is a separate step.

## How it works

For a shop, put a fast checkout smoke test in the required tests. A smoke test quickly checks that a basic flow works. Run a wider suite after merge and a live smoke test after deploy, when the new build is available to users.

```diagram
check-timing
```

1. Run the checkout check on every pull request, including when a contributor updates it. On GitHub, use branch protection or a ruleset to require that job's passing status. If it fails, the contributor fixes the change before merging.
2. Run slower tests on the combined code after merge. The wider suite might check tax rules for several regions. If it fails, fix the broken build promptly. That result can inform a release decision, but the merge has already happened.
3. Check the deployed build once deployment succeeds. For example, check that a test cart can reach checkout on the deployed site. A failure here tells you about the running build.

If the team uses GitHub's merge queue, it checks the change against the latest target branch and changes queued ahead of it. With GitHub Actions, trigger the required workflow on `merge_group` too, which starts it for a queued group.

## Why it helps

The checkout check gives the contributor feedback before their change affects anyone else's work on `main`. Put cases that run quickly and reliably in that job. Keep the broader coverage without making every contributor wait for every slow case.

For browser tests, Playwright recommends one worker, or test process, per CI job for stability. Its CI guide also shows sharding, which splits the suite across jobs, if one job takes too long.

## When not to use it

A nightly suite gives you a later signal. If it's your only check, a broken change can sit on `main` until the next run. Keep the pull request check even when you also run the wider suite on a schedule.

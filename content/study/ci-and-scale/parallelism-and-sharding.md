---
title: Parallelism and sharding in CI
module: ci-and-scale
order: 2
level: extended
summary: Run tests at the same time inside each job, split them across jobs, or do both. Keep one report for the whole run.
minutes: 3
prerequisites: [automation-fundamentals/test-independence, ci-and-scale/tests-in-ci]
outcomes:
  - Tell a worker from a shard and say where each runs.
  - Split a Playwright suite across jobs and combine the results.
  - Decide when a failing shard should stop the others.
useWhen:
  - A reliable suite takes too long to give the team a result.
avoidWhen:
  - Tests compete for the same account or change the same records.
questionTopics: [ci-git-docker]
examples:
  - title: Try two shards locally and merge their reports
    variants:
      - lang: bash
        label: Bash with Playwright CLI
        code: |
          mkdir -p all-blobs
          npx playwright test --shard=1/2 --reporter=blob
          cp blob-report/*.zip all-blobs/
          npx playwright test --shard=2/2 --reporter=blob
          cp blob-report/*.zip all-blobs/
          npx playwright merge-reports --reporter=html ./all-blobs
sources:
  - { label: "Playwright: Sharding", url: "https://playwright.dev/docs/test-sharding", type: primary }
  - { label: "Playwright: Parallelism", url: "https://playwright.dev/docs/test-parallel", type: primary }
  - { label: "Playwright: Reporters", url: "https://playwright.dev/docs/test-reporters", type: primary }
  - { label: "GitHub Actions: Job variations", url: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations", type: primary }
  - { label: "Selenium: Grid", url: "https://www.selenium.dev/documentation/grid/", type: primary }
---
## What it is

You need to get the checkout suite back to a useful feedback time. You can split the work in two places:

- Inside a job: Playwright runs tests at the same time in workers, which are separate processes on one machine.
- Across jobs: assign each job a shard, a distinct share of the suite. Jobs can run on separate machines.

## How it works

1. Start with two jobs. In GitHub Actions, a matrix creates one run of the same job for each shard number.
2. Give the first job `--shard=1/2` and the second `--shard=2/2`. Both use the same test selection. Each writes a blob report, a file with its results and attachments.
3. Collect both blob reports in `all-blobs`. Run the last example command in a separate job to get one HTML report. Still collect reports from failed shards. To try this in Bash, start with an empty `all-blobs` directory and copy each report before the next run.
4. Decide what happens after a failure. Set `fail-fast` to `false` if the remaining jobs should finish so you can see their results.

By default, Playwright splits by test file. A large file may leave one shard running after the others finish. With `fullyParallel`, Playwright can split individual tests for a more even spread by test count. That won't guarantee equal run times.

## Why it helps

Each job does only part of the work. Compare time to the final report before and after the split. If one shard still takes much longer, look at which files it ran.

Selenium Grid routes WebDriver commands to remote browsers. It can give tests several browser sessions at once. The runner or CI still decides which tests each job runs.

## When not to use it

Fix shared test data before adding capacity. Two workers writing to the same checkout account can change what each test sees. Also check how many jobs CI can run at once. Two shards in a queue can still finish one after the other.

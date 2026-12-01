---
title: Parallelism and sharding in CI
module: ci-and-scale
order: 2
level: extended
summary: Run tests at the same time inside each job, split them across jobs, or do both. Keep one report for the whole run.
minutes: 3
prerequisites: [automation-fundamentals/test-independence, ci-and-scale/tests-in-ci, playwright/projects-and-sharding]
outcomes:
  - Tell a worker from a shard and say where each runs.
  - Split a Playwright suite across jobs and combine the results.
  - Decide when a failing shard should stop the others.
useWhen:
  - A reliable suite takes too long to give the team a result.
avoidWhen:
  - Tests compete for the same account or change the same records.
questionTopics: [ci-git-docker]
diagrams:
  - id: shard-time
    type: timeline
    title: Time to the final report
    note: Both shards start together. The lengths are examples.
    description: Shard 1 takes longer than shard 2, and the merge starts when shard 1 ends. The two shards reach the final report before the one job does.
    steps: 8
    lanes:
      - name: One job
        mark: { label: Final report, at: 8 }
        entries:
          - { name: Whole suite, spans: [{ from: 0, to: 8 }] }
      - name: Two shards
        mark: { label: Final report, at: 6 }
        entries:
          - { name: Shard 1, spans: [{ from: 0, to: 5 }] }
          - { name: Shard 2, spans: [{ from: 0, to: 3 }] }
          - { name: Merge reports, spans: [{ from: 5, to: 6 }], strong: true }
examples:
  - title: Run shards in GitHub Actions
    variants:
      - lang: yaml
        label: GitHub Actions
        code: |
          name: Checkout shards
          on: pull_request
          permissions:
            contents: read
          jobs:
            tests:
              runs-on: ubuntu-latest
              strategy:
                fail-fast: false
                matrix:
                  shard: [1, 2]
              steps:
                - uses: actions/checkout@v7
                - uses: actions/setup-node@v7
                  with:
                    node-version: '24'
                - run: npm ci
                - run: npx playwright install --with-deps chromium
                - run: npx playwright test --shard=${{ matrix.shard }}/2 --reporter=blob
                - uses: actions/upload-artifact@v7
                  if: ${{ !cancelled() }}
                  with:
                    name: blob-${{ matrix.shard }}
                    path: blob-report
            report:
              if: ${{ !cancelled() }}
              needs: tests
              runs-on: ubuntu-latest
              steps:
                - uses: actions/checkout@v7
                - uses: actions/setup-node@v7
                  with:
                    node-version: '24'
                - run: npm ci
                - uses: actions/download-artifact@v8
                  with:
                    path: all-blob-reports
                    pattern: blob-*
                    merge-multiple: true
                - run: npx playwright merge-reports --reporter=html ./all-blob-reports
                - uses: actions/upload-artifact@v7
                  with:
                    name: html-report
                    path: playwright-report
  - title: Try two shards locally and merge their reports
    variants:
      - lang: bash
        label: Bash with Playwright CLI
        code: |
          # Start with an empty all-blob-reports directory.
          # Copy each report before running the next shard.
          mkdir -p all-blob-reports
          npx playwright test --shard=1/2 --reporter=blob
          cp blob-report/*.zip all-blob-reports/
          npx playwright test --shard=2/2 --reporter=blob
          cp blob-report/*.zip all-blob-reports/
          npx playwright merge-reports --reporter=html ./all-blob-reports
sources:
  - { label: "Playwright: Sharding", url: "https://playwright.dev/docs/test-sharding", type: primary }
  - { label: "Playwright: Parallelism", url: "https://playwright.dev/docs/test-parallel", type: primary }
  - { label: "Playwright: Reporters", url: "https://playwright.dev/docs/test-reporters", type: primary }
  - { label: "GitHub Actions: Job variations", url: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations", type: primary }
  - { label: "Selenium: Grid", url: "https://www.selenium.dev/documentation/grid/", type: primary }
---
## What it is

You need to get the checkout suite back to a useful feedback time. You can split the work in two places:

- Inside a job: Playwright runs test files at the same time in workers, which are separate processes on one machine. Tests in one file run in order by default.
- Across jobs: assign each job a shard, a distinct share of the suite. Jobs can run on separate machines.

## How it works

1. Save the workflow as `.github/workflows/checkout-shards.yml`. In GitHub Actions, a matrix creates one run of the same job for each shard number.
2. Give the first job `--shard=1/2` and the second `--shard=2/2`. Both use the same test selection. Each writes a blob report, a file with its results and attachments.
3. Upload each job's blob report, even if its tests fail. In a separate job, download both into `all-blob-reports` and run the merge command. That job only builds the report, so keep the shard jobs as the required checks.
4. Decide what happens after a failure. With `fail-fast: true`, GitHub cancels matrix jobs still running or queued. Use that if one failure is enough to stop the change. Set it to `false` to see every shard's results.

Result: one HTML report in the `html-report` artifact.

## Why it helps

Each job does only part of the work. Compare time to the final report before and after the split. If one shard still takes much longer, check whether it ran a large test file.

```diagram
shard-time
```

Selenium Grid routes WebDriver commands to remote browsers. It can give tests several browser sessions at once. The runner or CI still decides which tests each job runs.

## When not to use it

Fix shared test data before adding capacity. Two workers writing to the same checkout account can change what each test sees. Playwright recommends one worker per CI job for stability, as the [CI lesson](../tests-in-ci/) explains. Also check how many jobs CI can run at once. Two shards in a queue can still finish one after the other.

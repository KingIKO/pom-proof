---
title: Playwright projects, workers and shards
module: playwright
order: 6
level: extended
summary: Use projects for different test settings. Use workers and shards to decide how Playwright divides the run.
minutes: 3
prerequisites: [automation-fundamentals/test-independence]
outcomes:
  - Decide whether to change a project, the worker count or the shard count.
  - Split a Playwright run and combine its reports.
useWhen:
  - You need the same checks under different browser settings.
  - You need independent tests to run on several machines.
avoidWhen:
  - Tests still rely on another test's data or on running in a certain order.
questionTopics: [playwright, framework-design]
examples:
  - title: Configure two desktop projects
    variants:
      - lang: ts
        label: playwright.config.ts
        code: |
          import { defineConfig } from '@playwright/test';

          export default defineConfig({
            testDir: './tests',
            fullyParallel: true,
            projects: [
              { name: 'wide', use: { viewport: { width: 1280, height: 800 } } },
              { name: 'compact', use: { viewport: { width: 1024, height: 800 } } },
            ],
          });
sources:
  - { label: "Playwright: Projects", url: "https://playwright.dev/docs/test-projects", type: primary }
  - { label: "Playwright: Parallelism", url: "https://playwright.dev/docs/test-parallel", type: primary }
  - { label: "Playwright: Sharding", url: "https://playwright.dev/docs/test-sharding", type: primary }
  - { label: "Playwright: Test reporters", url: "https://playwright.dev/docs/test-reporters", type: primary }
  - { label: "Playwright: Worker recommendations for CI", url: "https://playwright.dev/docs/ci", type: primary }
---
## What it is

| Playwright feature | What it is | Example |
| --- | --- | --- |
| Project | A named set of test settings | Run checkout at two desktop viewport widths |
| Worker | A worker is a process that runs tests. More workers run more at once on one machine. | Run two test files at the same time |
| Shard | A slice of the run assigned to one command | Run the first of two slices on a separate machine |

## How it works

In the example, `projects` defines two named configurations in `playwright.config.ts`. Put tests in `tests` and use `--project=wide` to select the wider viewport. You can also set a browser per project. If a project needs setup, list the setup project in `dependencies`. The dependent tests run only after the setup tests pass.

Set `workers` to limit how many worker processes Playwright starts. By default, Playwright runs files in parallel and tests within a file in order. The `fullyParallel` setting allows individual tests in those files to run in parallel too.

Run `npx playwright test --shard=1/2 --reporter=blob` on one machine and the same command with `--shard=2/2` on another. Put both blob report files in an empty `all-blob-reports` folder. If you try both on one machine, copy the first file there before the second run clears `blob-report`. Run `npx playwright merge-reports --reporter html ./all-blob-reports` to make one HTML report.

## Why it helps

Projects let you check different configurations without copying test files. By default Playwright assigns whole files to shards. With `fullyParallel`, it can split at the test level, which spreads the number of tests more evenly. Run times can still differ.

For a workflow that splits tests across jobs, see [Parallelism and sharding in CI](../../ci-and-scale/parallelism-and-sharding/).

## When not to use it

Adding workers or shards can expose tests that share records or accounts. Give each test its own data before splitting the run. Playwright recommends one worker for stability in continuous integration (CI), with more workers an option on a powerful self-hosted runner.

Practise with [notification tests that share a workspace account](../../../practice/diagnosis/notification-tests-share-account/).

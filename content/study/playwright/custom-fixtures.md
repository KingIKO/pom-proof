---
title: Custom fixtures in Playwright Test
module: playwright
order: 3
level: core
summary: Give tests named resources and keep cleanup next to the code that created them.
minutes: 3
prerequisites: [framework-design/fixtures-and-setup]
outcomes:
  - Write a test fixture that creates a draft and deletes it after use.
  - Explain which resources can live for a whole worker and which need a fresh copy per test.
useWhen:
  - Different test files need their own copies of the same kind of record.
  - A resource needs one owner for creation and cleanup.
avoidWhen:
  - Moving a single setup step would make the test harder to follow.
  - Tests would leave edits in a resource used by other tests.
mistakes:
  - mistake: Ask for `draftId` in a test file that imports `test` from `@playwright/test`.
    instead: Import `test` from the file that exports the version with `draftId`.
practiceTopics: [test-code-review, test-isolation]
questionTopics: [playwright, automation-strategy]
examples:
  - title: Create and clean up a fresh draft
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test as base }
            from '@playwright/test';

          const test = base.extend<{
            draftId: string;
          }>({
            draftId: async ({ request }, use) => {
              // Setup: before the test
              const created = await request
                .post('/drafts');
              if (!created.ok()) {
                throw new Error('Create failed');
              }
              const { id } = await created.json();

              // The test runs here
              await use(id);

              // Cleanup: also after a
              // failed check
              const deleted = await request
                .delete(`/drafts/${id}`);
              if (!deleted.ok()) {
                throw new Error('Cleanup failed');
              }
            },
          });

          test('opens a draft', async ({
            page, draftId,
          }) => {
            await page.goto(`/drafts/${draftId}`);
            const status = page.getByRole('status');
            await expect(status).toHaveText('Draft');
          });
sources:
  - { label: "Playwright: Fixtures", url: "https://playwright.dev/docs/test-fixtures", type: primary }
  - { label: "Playwright: Page object models", url: "https://playwright.dev/docs/pom", type: primary }
---
## What it is

A custom fixture is a resource you teach Playwright Test to supply by name. It can supply a draft ID or a page object. A page object groups locators, which find elements, and actions for one part of the app.

## How it works

1. Import Playwright's `test` as `base` and call `base.extend` to make a new `test` with the `draftId` fixture. The type declares that the ID is a string, a piece of text.
2. The fixture asks for `request`, Playwright's built-in client for sending requests to the app. The example uses the app's test API, which lets tests create and delete drafts by sending requests to specific URLs.
3. The test lists `{ page, draftId }`. Playwright prepares `request` first. The `draftId` fixture then creates the draft. `await use(id)` hands the ID to the test and lets it run.
4. After the test ends, Playwright resumes the fixture after `use`. The fixture deletes the exact draft it created, even if the test's status check failed.

If a page object needs no cleanup, the fixture body can be one line: `await use(new DraftPage(page))`.

## Why it helps

The test shows what it needs and what it checks. Export the extended `test` from a shared file and import it in other test files to give them the same setup. If different files already export separate versions of `test`, `mergeTests` combines their fixtures into one `test` to import.

Playwright normally sets up a fixture only when something asks for it. Mark it automatic with `{ auto: true }` when it should run without being requested, for example to collect logs for every test. Options go in an array after the fixture function, as in `[collectLogs, { auto: true }]`.

## When not to use it

Keep simple setup in the test if it makes the case easier to read. Give each test its own draft because a test can edit or publish it.

A worker is a process that runs tests. Use `{ scope: 'worker' }` for costly setup several tests in one worker can safely share, such as starting a service that serves read-only reference data. Each worker that needs it sets up its own copy and cleans it up when that worker ends.

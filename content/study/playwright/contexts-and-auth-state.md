---
title: Browser contexts and authentication state
module: playwright
order: 4
level: core
summary: Load a saved sign-in into a fresh browser context so each test can start independently.
minutes: 4
prerequisites: [automation-fundamentals/test-independence, playwright/custom-fixtures]
outcomes:
  - Explain what a browser context keeps separate.
  - Choose when to share saved sign-in state and when to use one account per worker.
  - Keep a test that exercises the sign-in form itself.
useWhen:
  - A group of tests needs a signed-in user before it can start.
avoidWhen:
  - The sign-in form is the feature under test.
  - Workers would update the same account at the same time.
mistakes:
  - mistake: Commit the saved state file because the account is only for tests.
    instead: Keep the saved state file in a folder Git ignores, even in a private repository. Its cookies may let someone act as the test user.
practiceTopics: [test-isolation]
questionTopics: [playwright]
examples:
  - title: Save state after sign-in in auth.setup.ts
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('signs in as the orders reader', async ({ page }) => {
            const { TEST_EMAIL, TEST_PASSWORD } = process.env;
            if (!TEST_EMAIL || !TEST_PASSWORD) {
              throw new Error('Set TEST_EMAIL and TEST_PASSWORD');
            }

            await page.goto('/sign-in');
            await page.getByLabel('Email').fill(TEST_EMAIL);
            await page.getByLabel('Password').fill(TEST_PASSWORD);
            await page.getByRole('button', { name: 'Sign in' }).click();
            await expect(page.getByRole('heading', { name: 'Orders' }))
              .toBeVisible();
            await page.context().storageState({
              path: 'playwright/.auth/reader.json',
            });
          });
  - title: Load that state from playwright.config.ts
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { defineConfig } from '@playwright/test';

          export default defineConfig({
            use: { baseURL: 'http://localhost:3000' },
            projects: [
              { name: 'setup', testMatch: '**/auth.setup.ts' },
              {
                name: 'orders',
                testMatch: '**/orders.spec.ts',
                dependencies: ['setup'],
                use: { storageState: 'playwright/.auth/reader.json' },
              },
            ],
          });
sources:
  - { label: "Playwright: Browser contexts", url: "https://playwright.dev/docs/browser-contexts", type: primary }
  - { label: "Playwright: Authentication", url: "https://playwright.dev/docs/auth", type: primary }
  - { label: "Playwright: Global setup and teardown", url: "https://playwright.dev/docs/test-global-setup-teardown", type: primary }
---
## What it is

A browser context is a separate browser profile with its own cookies and storage, where sites keep data. Playwright Test normally starts each test in a fresh context.

Authentication state is the browser data that keeps a user signed in. By default, `storageState` saves cookies and local storage, which a new context can load. To include IndexedDB, a database in the browser, set `indexedDB: true`. `storageState` does not save session storage, which holds data for one site.

## How it works

1. Put `auth.setup.ts` in a setup project, a named group that runs before its dependent projects. Read test credentials from environment variables, which supply values at run time. Before saving state, check that the test reached a page only signed-in users can see.
2. Save the state under `playwright/.auth` and add the folder to `.gitignore`, which tells Git to leave it untracked. Treat the file as a secret. A copy may let someone use the test account.
3. In `playwright.config.ts`, set `storageState` to the saved file for each project that needs it. List the setup project as a dependency so it runs first. Tests in `orders.spec.ts` can then open Orders directly in their own contexts.

If signing in through the app's API is easier or faster, send that request in setup. An API is an interface other programs can call. If the response sets the sign-in cookie, call `request.storageState` with `path` set to the same file.

## Why it helps

Changes to browser data stay in each test's context. Skipping the sign-in form in every test speeds up the run. Different contexts can still point to the same account on the server.

A worker is a process that runs tests. Choose a starting state:

- Tests only read: Share one sign-in if the tests can run together without affecting each other. Order history tests are one example.
- Parallel tests change server data: Use one account per worker if tests can affect each other. For example, a time zone change can break a test that checks the default, even with separate cookies.
- Testing sign-in: Start with empty state. Keep at least one test that starts signed out, submits the form in the browser and checks the signed-in result.

A worker-scoped fixture runs setup once per worker. Use `parallelIndex`, the worker's number among workers running at the same time, to choose the account. Give each worker its own saved state.

## When not to use it

Keep the sign-in test in a project without saved state. Or call `test.use` with `storageState: { cookies: [], origins: [] }` in that file.

A worker can run more than one test. If another test in that worker can change the account's data, set up the data each test needs.

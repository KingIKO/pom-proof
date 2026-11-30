---
title: Browser contexts and authentication state
module: playwright
order: 4
level: core
summary: Load a saved sign-in into a fresh browser context so each test can start independently.
minutes: 3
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

A browser context is a separate browser profile. It has its own cookies and storage, which hold data that sites save in the browser. Playwright Test normally creates a fresh context for each test. Authentication state is the browser data that keeps a user signed in. The `storageState` method saves that data so new contexts can start signed in.

## How it works

1. Put sign-in in a setup project, a named group that runs before the projects that depend on it. Use test credentials supplied through environment variables, which are values provided when the test runs. Check that sign-in reached a page only a signed-in user can see before saving the state.
2. Save the state under `playwright/.auth` and add the folder to `.gitignore`, which tells Git to leave it untracked. Treat the file as a secret. A copy may let someone use the test account.
3. In each project that needs the sign-in, declare the setup project as a dependency. Set the `storageState` option to the saved file. The example runs the setup before `orders.spec.ts`. Tests in that file can open Orders directly in their own contexts.

## Why it helps

Order history tests that only read records can share one saved sign-in if they can run together without affecting each other. Each test gets its own browser data after loading the file, so one test's browser changes stay in its context. The tests also skip repeating the sign-in form.

Different contexts can still point to the same account on the server. If one test changes the time zone, another test that checks the default could fail even with separate cookies.

If parallel tests can affect each other by changing server data, use one account per worker. A worker is a process that runs tests. Give each worker its own saved state.

## When not to use it

Keep at least one test that starts signed out, submits the form in the browser and checks the signed-in result. Tests that load saved state skip the form. Keep the check in a project without saved state, or set `storageState` to `{ cookies: [], origins: [] }` for that test file.

Separate accounts help workers avoid changing each other's account data. A worker can still run more than one test. Set the account data each test needs if another test in that worker can change it.

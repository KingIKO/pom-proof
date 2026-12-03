---
title: Network mocking and API calls in Playwright
module: playwright
order: 5
level: extended
summary: Supply a browser response with a route. Use direct API calls to prepare or check real server state.
minutes: 3
prerequisites: [automation-fundamentals/test-doubles]
outcomes:
  - Register a route before the browser makes the request.
  - Use the request fixture to check what a browser action changed on the server.
useWhen:
  - You need to give the browser a predictable response with no results.
  - You need to set up test data without clicking through unrelated screens.
avoidWhen:
  - Replacing the response would remove the connection the test needs to prove.
practiceTopics: [playwright]
questionTopics: [playwright]
examples:
  - title: Show an empty catalog and check a draft save
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('catalog shows its empty state', async ({ page }) => {
            await page.route('**/api/catalog', route => route.fulfill({ json: [] }));
            await page.goto('/catalog');
            await expect(page.getByRole('status')).toHaveText('No products yet');
          });

          test('saving a draft renames it on the server', async ({ page, request }) => {
            const created = await request.post('/api/drafts', {
              data: { title: 'First draft' },
            });
            await expect(created).toBeOK();
            const { id } = await created.json();
            const draft = `/api/drafts/${id}`;

            try {
              await page.goto(`/drafts/${id}`);
              await page.getByLabel('Title').fill('Ready for review');
              await page.getByRole('button', { name: 'Save' }).click();
              await expect(page.getByRole('status')).toHaveText('Saved');

              const saved = await request.get(draft);
              await expect(saved).toBeOK();
              expect(await saved.json()).toMatchObject({ title: 'Ready for review' });
            } finally {
              await expect.soft(await request.delete(draft)).toBeOK();
            }
          });
sources:
  - { label: "Playwright: Mock APIs", url: "https://playwright.dev/docs/mock", type: primary }
  - { label: "Playwright: Network", url: "https://playwright.dev/docs/network", type: primary }
  - { label: "Playwright: API testing", url: "https://playwright.dev/docs/api-testing", type: primary }
  - { label: "Playwright: Best practices for third-party dependencies", url: "https://playwright.dev/docs/best-practices", type: primary }
---
## What it is

| What you want to do | Playwright feature | Example |
| --- | --- | --- |
| Choose what the browser receives | `page.route` intercepts a matching browser request. | Send an empty product list even if the catalog is full |
| Talk to the server without the browser | The `request` fixture is a client for direct HTTP calls. | Read a draft from the server after saving it in the browser |

## How it works

1. Register the route before opening the catalog page, which requests the catalog as it loads.
2. Use `route.fulfill` to send the response the browser should receive.
3. Assert that the page shows “No products yet”.

The draft test uses the `request` fixture to create a draft and gets its ID from the server. It edits that draft in the browser. Once the page confirms the save, the test reads the draft from the server to check the new title. The `finally` block deletes the draft even when a check fails.

The `request` fixture keeps its own cookies, so a sign-in on `page` doesn't sign it in. Use `page.request` to send the browser's cookies.

To run the example, set `baseURL` to the test app's address. The app needs a catalog page that reads `/api/catalog` and a draft editor backed by `/api/drafts`.

## Why it helps

The catalog test can check a rare screen without clearing the server's catalog. The draft test skips the creation screen and still checks what the Save button changed. Practise route order with [a shipping stub that starts too late](../../../practice/diagnosis/late-shipping-route/).

## When not to use it

A browser route can't intercept a call that your server makes to another service. A service worker, a script that can answer the page's requests, can hide them from the route. If that happens, set `serviceWorkers` to `'block'`.

Playwright advises replacing the responses of third-party services you don't control. Keep tests with your real backend when you need evidence that the browser and backend agree.

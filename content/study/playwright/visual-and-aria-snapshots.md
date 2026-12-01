---
title: Visual and ARIA snapshots in Playwright
module: playwright
order: 8
level: extended
summary: Compare an image for appearance and an ARIA snapshot for accessible structure. Use behaviour checks for what the app does.
minutes: 3
prerequisites: [playwright/web-first-assertions]
outcomes:
  - Choose a snapshot type based on the change you want to catch.
  - Keep the reference snapshot stable and review intended changes.
useWhen:
  - You need to catch an approved layout changing.
  - You need to check the roles and names exposed to assistive tools.
avoidWhen:
  - The part you're comparing changes every run and you can't control its contents.
  - You still need to prove what an action does.
questionTopics: [automation-strategy, playwright]
examples:
  - title: Check a shipping label's structure and appearance
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('the shipping label keeps its structure and layout', async ({ page }) => {
            await page.goto('/shipping-label');
            const label = page.getByRole('region', { name: 'Shipping label' });

            await expect(label).toMatchAriaSnapshot(`
              - region "Shipping label":
                - heading "Ship to" [level=2]
                - img "Tracking barcode"
            `);
            await expect(label).toHaveScreenshot('shipping-label.png');
          });
sources:
  - { label: "Playwright: Visual comparisons", url: "https://playwright.dev/docs/test-snapshots", type: primary }
  - { label: "Playwright: ARIA snapshots", url: "https://playwright.dev/docs/aria-snapshots", type: primary }
  - { label: "Playwright: Locator assertions", url: "https://playwright.dev/docs/api/class-locatorassertions", type: primary }
  - { label: "Playwright: Version 1.49 release notes", url: "https://playwright.dev/docs/release-notes", type: primary }
  - { label: "Playwright: Version 1.49 release date", url: "https://github.com/microsoft/playwright/releases/tag/v1.49.0", type: primary }
whatChanged:
  checked: 2026-12-01
  items:
    - "Playwright 1.49 introduced the locator's `toMatchAriaSnapshot` assertion on 18 November 2024."
---
## What it is

| Snapshot | What it compares | What it can catch on a shipping label |
| --- | --- | --- |
| Visual | Pixels against a saved reference image | The address overlaps the barcode. |
| ARIA | Accessible structure against a text template | The barcode image loses its accessible name. |

The browser's accessibility tree describes elements for assistive tools. It includes roles, such as heading or image, and accessible names, which are the labels those tools can read. An ARIA snapshot records this structure as text. By default, the listed items must appear in order, and items the template leaves out don't fail the check.

## How it works

1. Scope both checks to the shipping label instead of the whole page.
2. Use `toMatchAriaSnapshot` to check roles and names against the template.
3. Use `toHaveScreenshot` to compare the label with the baseline, the saved reference image.

Set `baseURL` to a test app with the example's `/shipping-label` page. The first run writes the baseline and fails because there was nothing to compare. Check that image and keep it with the tests.

Create the baseline in the same browser and operating system you use for automated runs. Fonts and rendering settings can change the pixels. After an intended change, review the difference, then run `npx playwright test --update-snapshots`.

## Why it helps

A text check on the address can pass even when the address overlaps the barcode. The visual snapshot checks that layout. The ARIA snapshot can catch a missing accessible name even when the page looks the same.

## When not to use it

If text changes every run, supply stable test data or mask the element in the image if it doesn't matter to the check. Don't mask the barcode if it's what you need to compare. Keep a separate behaviour check if the test needs to prove a label prints.

---
title: Locators and auto-waiting
module: playwright
order: 1
level: core
summary: A Playwright locator finds the current element each time you act. A click waits for that element to be ready.
minutes: 3
prerequisites: [automation-fundamentals/locator-strategy, automation-fundamentals/waiting-and-synchronisation]
outcomes:
  - Explain why a locator can still work after the page replaces an element.
  - Narrow a locator and describe the checks Playwright makes before clicking.
useWhen:
  - A test needs to act on elements as a page updates.
  - Several buttons have the same name, but only one belongs to the right row.
avoidWhen:
  - A long selector depends on where every wrapper sits in the page.
  - The test needs to prove what happened after an action.
practiceTopics: [playwright]
questionTopics: [locators-waits]
examples:
  - title: Choose delivery after rates load
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('chooses standard delivery', async ({ page }) => {
            await page.goto('/delivery');
            const standard = page.getByRole('listitem')
              .filter({ hasText: 'Standard delivery' });
            const choose = standard.getByRole('button', { name: 'Choose' });

            await expect(choose).toBeDisabled();
            await page.getByRole('button', { name: 'Load rates' }).click();
            await choose.click();
            await expect(page.getByRole('status'))
              .toHaveText('Standard delivery selected');
          });
sources:
  - { label: "Playwright: Locators", url: "https://playwright.dev/docs/locators", type: primary }
  - { label: "Playwright: Actionability", url: "https://playwright.dev/docs/actionability", type: primary }
  - { label: "Playwright: Test generator", url: "https://playwright.dev/docs/codegen", type: primary }
  - { label: "Playwright: Release notes", url: "https://playwright.dev/docs/release-notes", type: primary }
  - { label: "Selenium: WebDriver errors", url: "https://www.selenium.dev/documentation/webdriver/troubleshooting/errors/", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - "Playwright 1.27 added `getByRole`, `getByLabel`, `getByText` and `getByTestId`."
---
## What it is

A locator describes how to find an element, such as a button named Save. Playwright looks up the current match each time an action uses that locator. Auto-waiting means the action checks whether the element is ready before it acts. Playwright calls these readiness rules actionability checks.

## How it works

1. Use `getByRole` for a control such as a button, with the name the browser exposes to assistive tools. Use `getByLabel` for a labelled field or `getByText` for a piece of text like a paragraph. Use `getByTestId` when the app provides an identifier for tests and the user-facing clues are unsuitable.
2. If two rows have a Choose button, use `filter` to narrow the rows by their text. Chain a second locator to search inside the matching row. `codegen`, Playwright's test generator, can suggest a locator. Review what it matches before keeping it.
3. Call `click()` on the locator. A normal click requires one visible, enabled, stable match that can receive the click and is outside any inert area, which ignores user input. Stable means its size and position hold for at least two consecutive frames the browser draws. A layer covering the button can catch the click even when the button is visible. If readiness checks time out, the action fails.

## Why it helps

In the delivery example, loading rates replaces a disabled Choose button with an enabled one. The click looks up the replacement from the same locator. The click checks readiness and acts in one call. A separate readiness check leaves time for the app to replace the button after the check.

Selenium calls a saved element reference stale when the browser can no longer reach that specific element. The page can look the same after a refresh even though it built a new element. A Playwright locator can still find the replacement if it matches the same rule.

## When not to use it

Avoid long CSS or XPath selectors, which can tie the test to the page's internal structure. If the locator matches twice, narrow it to the control the user meant. Never add a fixed pause before a click. Actionability only checks whether the click can happen. Use a retrying check of the resulting status to prove that the choice took effect.

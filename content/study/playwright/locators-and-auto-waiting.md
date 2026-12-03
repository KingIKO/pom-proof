---
title: Locators and auto-waiting
module: playwright
order: 1
level: core
summary: A Playwright locator finds the current element each time you act. A click waits for that element to be ready.
minutes: 4
prerequisites: [automation-fundamentals/locator-strategy, automation-fundamentals/waiting-and-synchronisation]
outcomes:
  - Explain why a locator can still work after the page replaces an element.
  - Narrow a locator and describe the checks Playwright makes before clicking.
useWhen:
  - A test needs to act on elements as a page updates.
  - Several buttons have the same name, but only one belongs to the right row.
avoidWhen:
  - A long selector depends on where every wrapper sits in the page.
  - A completed click is the only evidence that the app did what you expected.
habits:
  - habit: "Changing a locator until the error goes away."
    ask: "What is the error telling me?"
    why: "A strict mode error means the locator matches more than one element. The fix is a locator that names the one you mean, not one that hides the problem."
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

1. Use `getByRole` for a control such as a button, with the name the browser gives assistive tools. Use `getByLabel` for a labelled field or `getByText` for text in a paragraph. Use `getByTestId` if your team uses test IDs or if role and text cannot identify the element. A test ID is an identifier the app provides for tests.
2. If two rows have a Choose button, use `filter` to narrow the rows by their text. Chain a second locator to search inside the matching row. `codegen`, Playwright's test generator, can suggest a locator. Review what it matches before keeping it.
3. Call `click()` on the locator.

What does Playwright check before a normal click?

- The locator matches exactly one element.
- The element is visible.
- The element is enabled.
- The element is stable. Its size and position stay the same for at least two consecutive frames the browser draws.
- The element can receive the click. A layer covering a visible button can catch the click instead.
- The element is outside any inert area, which ignores user input.

If the readiness checks time out, the action fails.

## Why it helps

In the delivery example, loading rates replaces a disabled Choose button with an enabled one. `click()` uses the same locator to find the replacement, check that it is ready and click it. Even a check just before the click leaves time for the app to replace the button between the two calls.

Selenium calls a saved reference stale when it can no longer reach the original element. A refresh or another change to the page can leave a matching element on it even though the old reference no longer works. Selenium does not look up the new element for you. Find it again before using it. Playwright looks for a match again when you use the locator.

## When not to use it

Avoid long CSS or XPath selectors, which can tie the test to the page's internal structure. If the locator matches two elements, the click throws an error. Narrow the locator to the control the user meant. Never add a fixed pause before a click. Actionability only checks whether the click can happen.

Use a retrying check of the new status to prove that the choice took effect.

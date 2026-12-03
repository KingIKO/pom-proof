---
title: Synchronous and asynchronous code
module: coding-and-algorithms
order: 6
level: core
summary: An asynchronous call can take time to finish. Await it when the next line depends on its result.
minutes: 3
prerequisites: [automation-fundamentals/waiting-and-synchronisation]
outcomes:
  - Explain what pauses when an async function awaits a result.
  - Spot a missing await on a Playwright click.
  - Compare how Playwright, Cypress and WebdriverIO run browser commands.
useWhen:
  - The test reads a result that a browser action needs to produce first.
avoidWhen:
  - Your tool's commands do not return promises.
mistakes:
  - mistake: Await the status read but leave the preceding Playwright click without `await`.
    instead: Await `click()` before starting the status read that depends on it. Awaiting the read only waits for that read.
questionTopics: [javascript-typescript, python]
diagrams:
  - id: blocking-and-awaiting
    type: timeline
    title: Work during a call
    note: The bars show order only.
    description: After the synchronous call, the other work starts at the result. During the awaited call, it starts before the result.
    steps: 4
    lanes:
      - name: Synchronous call
        mark: { label: Result, at: 3 }
        entries:
          - { name: Call, spans: [{ from: 0, to: 3 }] }
          - { name: Other work, spans: [{ from: 3, to: 4 }] }
      - name: Awaited call
        mark: { label: Result, at: 3 }
        entries:
          - { name: Call, spans: [{ from: 0, to: 3 }] }
          - { name: Other work, spans: [{ from: 1, to: 2 }], strong: true }
examples:
  - title: Await the click in TypeScript
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('shows Saved after the click', async ({ page }) => {
            await page.setContent(`
              <button onclick="document.querySelector('output').textContent = 'Saved'">Save</button>
              <output>Draft</output>
            `);
            const save = page.getByRole('button', { name: 'Save' });

            // Wrong: save.click();
            // Without await, the check below can run first.
            await save.click();
            await expect(page.locator('output')).toHaveText('Saved');
          });
  - title: Wait for the click in synchronous Python
    variants:
      - lang: python
        label: Playwright for Python (sync)
        code: |
          from playwright.sync_api import expect, sync_playwright

          with sync_playwright() as playwright:
              browser = playwright.chromium.launch()
              try:
                  page = browser.new_page()
                  page.set_content("""
                    <button onclick="document.querySelector('output').textContent = 'Saved'">
                      Save
                    </button>
                    <output>Draft</output>
                  """)
                  page.get_by_role("button", name="Save").click()
                  expect(page.locator("output")).to_have_text("Saved")
              finally:
                  browser.close()
sources:
  - { label: "MDN: Introducing asynchronous JavaScript", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS/Introducing", type: primary }
  - { label: "MDN: await", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await", type: primary }
  - { label: "Playwright: Best practices", url: "https://playwright.dev/docs/best-practices", type: primary }
  - { label: "Playwright: Locator methods", url: "https://playwright.dev/docs/api/class-locator", type: primary }
  - { label: "Playwright: Assertions", url: "https://playwright.dev/docs/test-assertions", type: primary }
  - { label: "Playwright for Python: Library", url: "https://playwright.dev/python/docs/library", type: primary }
  - { label: "Cypress: How commands run", url: "https://docs.cypress.io/app/core-concepts/introduction-to-cypress", type: primary }
  - { label: "WebdriverIO: Version 8", url: "https://webdriver.io/blog/2022/12/01/webdriverio-v8-released/", type: primary }
---
## What it is

A synchronous call makes the code that called it wait until the call finishes. An asynchronous call can let other work run before its result is ready.

## How it works

In JavaScript, a promise represents the eventual success or failure of an operation. The `await` keyword pauses the surrounding `async` function until the promise settles, meaning it succeeds or fails. Other work can run while that function waits.

```diagram
blocking-and-awaiting
```

In Playwright for JavaScript and TypeScript, a locator tells the tool how to find an element. Its `click()` method returns a promise. If you leave off `await`, the next line can run before the click finishes.

A check that reads the page once may then see the old status and fail. A check that reads again, such as `toHaveText`, may pass and hide the mistake. Playwright recommends the `no-floating-promises` rule, an automatic code check, to find a missing `await`.

## Why it helps

Awaiting the click makes the order explicit. A real Save may show its confirmation after the click ends, when the server replies. Check that outcome with an assertion, or test check, that reads again until the text matches or time runs out.

## When not to use it

Check how your tool and language handle browser commands before copying an `await`. Playwright for Python offers both a synchronous and an asynchronous way to call its commands. The separate Python example uses the synchronous one.

Cypress commands are asynchronous, even though a test lists them line by line. They join a queue, a list of work to run later, and run one after another. They do not return promises you can await. WebdriverIO removed synchronous command execution in version 8, so you await its browser commands.

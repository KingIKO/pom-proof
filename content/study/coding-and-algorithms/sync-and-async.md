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
  - You are applying one language or tool's rules to every browser test.
questionTopics: [javascript-typescript, python]
diagrams:
  - id: blocking-and-awaiting
    type: timeline
    title: Work during a call
    note: The bars show order only.
    description: Only the second lane has two bars, and they overlap.
    steps: 4
    lanes:
      - name: Blocking
        mark: { label: Result, at: 3 }
        entries:
          - { name: Call, spans: [{ from: 0, to: 3 }] }
      - name: Awaiting
        mark: { label: Result, at: 3 }
        entries:
          - { name: Call, spans: [{ from: 0, to: 3 }], strong: true }
          - { name: Other work, spans: [{ from: 1, to: 2 }] }
examples:
  - title: Read the status after the click
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('read before and after Save', async ({ page }) => {
            await page.setContent(`
              <button disabled onclick="document.querySelector('output').textContent = 'Saved'">
                Save
              </button>
              <output>Draft</output>
            `);
            const save = page.getByRole('button', { name: 'Save' });
            const status = page.locator('output');

            const clicking = save.click();
            try {
              expect(await status.textContent()).toBe('Draft');
            } finally {
              await save.evaluate(button => button.removeAttribute('disabled'));
              await clicking;
            }
            expect(await status.textContent()).toBe('Saved');

            await status.evaluate(output => { output.textContent = 'Draft'; });
            await save.click();
            expect(await status.textContent()).toBe('Saved');
          });
      - lang: python
        label: Playwright for Python (sync)
        code: |
          from playwright.sync_api import sync_playwright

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
                  assert page.locator("output").text_content() == "Saved"
              finally:
                  browser.close()
sources:
  - { label: "MDN: Introducing asynchronous JavaScript", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS/Introducing", type: primary }
  - { label: "MDN: await", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await", type: primary }
  - { label: "Playwright: Best practices", url: "https://playwright.dev/docs/best-practices", type: primary }
  - { label: "Playwright: Locator methods", url: "https://playwright.dev/docs/api/class-locator", type: primary }
  - { label: "Playwright for Python: Library", url: "https://playwright.dev/python/docs/library", type: primary }
  - { label: "Cypress: How commands run", url: "https://docs.cypress.io/app/core-concepts/introduction-to-cypress", type: primary }
  - { label: "WebdriverIO: Version 8", url: "https://webdriver.io/blog/2022/12/01/webdriverio-v8-released/", type: primary }
---
## What it is

A synchronous call, also called a blocking call, must finish before the code making it can continue. An asynchronous call can let other work run before its result is ready.

## How it works

In JavaScript, a promise represents the eventual success or failure of an operation. The `await` keyword pauses the surrounding `async` function until the promise settles, meaning it succeeds or fails. Other work can run while that function waits.

```diagram
blocking-and-awaiting
```

In Playwright for JavaScript and TypeScript, a locator tells the tool how to find an element. Its `click()` method returns a promise. If you leave off `await`, your test can read the page before the click finishes.

The TypeScript example starts with Save disabled so you can see the test read Draft while the click is still pending. It enables Save and waits for the click to finish. The last check resets the status and uses `await save.click()` before reading Saved.

## Why it helps

Awaiting the click makes the order explicit. If the application does more work after the click, check the outcome the user will see. The example changes the status during the click. A real Save might show its confirmation only after the server replies.

## When not to use it

Check how your tool and language handle browser commands before copying an `await`. Playwright for Python offers both a synchronous and an asynchronous way to call its commands. The Python example uses the synchronous one.

Cypress puts commands in a queue, a list of work to run later. These commands do not return promises you can await. WebdriverIO removed synchronous command execution in version 8.

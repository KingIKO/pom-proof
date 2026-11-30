---
title: Reviewing AI-written tests
module: ai-assisted-testing
order: 3
level: extended
summary: Read generated test code against the requirement. Run it and show that it fails for the defect it is meant to catch.
minutes: 3
prerequisites: [automation-fundamentals/assertions-that-retry, ai-assisted-testing/ai-test-agents]
outcomes:
  - Check a generated test's expected result against the product requirement.
  - Review how a browser test sets up data, finds controls and checks outcomes.
  - Show that a check catches a specific defect before you accept it.
useWhen:
  - A coding assistant has drafted a test or changed an existing one.
avoidWhen:
  - You cannot explain what would cause the test to fail.
questionTopics: [ai-testing, framework-design]
practiceTopics: [test-code-review]
examples:
  - title: The first late day is free
    variants:
      - lang: ts
        label: TypeScript
        code: |
          import { test, expect } from '@playwright/test';

          test.beforeEach(async ({ page }) => {
            await page.goto('/loans/late-one-day');
          });

          test('draft: a fee appears', async ({ page }) => {
            const fee = page.getByRole('status', { name: 'Late fee' });
            // Passes: $0.00, $0.01, $2.00.
            await expect(fee).not.toBeEmpty();
          });

          test('review: day one is free', async ({ page }) => {
            const fee = page.getByRole('status', { name: 'Late fee' });
            // Fails: $0.01, $2.00.
            await expect(fee).toHaveText('$0.00');
          });
sources:
  - { label: "Playwright: Best practices", url: "https://playwright.dev/docs/best-practices", type: primary }
  - { label: "Playwright: Test generator", url: "https://playwright.dev/docs/codegen", type: primary }
  - { label: "ISTQB: Foundation Level syllabus, section 6.2", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "Google: What to look for in a code review", url: "https://google.github.io/eng-practices/review/reviewer/looking-for.html", type: practitioner }
  - { label: "GitHub: Copilot best practices", url: "https://docs.github.com/en/copilot/get-started/best-practices", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - GitHub's current Copilot guidance says to understand and validate suggested code before using it.
---
## What it is

A generated test is a draft. If you accept it, you own what it claims to cover. Google's review guide says to look at every line in the general case. It lets reviewers scan some generated code, but still expects them to understand all the code. Go further with an AI draft and read it and its setup in full before you run it.

## How it works

Ask four questions about a generated browser test:

1. What does the requirement promise? The assertion, which compares actual and expected results, should check something the user can observe.
2. Can the test run alone? Give it its own setup and data so it can run without an earlier test.
3. How does it find the control? Prefer locators that use a button's role and name over those that use its position.
4. Will it catch the bug? In Playwright, await a web-first assertion, which retries while the page updates. Run it on a working build and, if practical, a local build with the defect.

## Why it helps

The library waives fees on the first late day. The draft only checks that the fee has text, so it passes even when the app charges a cent. The reviewed test expects zero and fails on that charge.

## When not to use it

If you only need help finding a locator, Playwright's recorder can suggest one from the page. Give the tool the narrow job and keep the expected result in your hands. ISTQB lists overreliance on tools as a risk of test automation.

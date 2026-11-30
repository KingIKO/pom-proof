---
title: Reviewing AI-written tests
module: ai-assisted-testing
order: 3
level: extended
summary: Read generated test code against the requirement. Run it and show that it fails for the defect it is meant to catch.
minutes: 2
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

A generated test is a draft. If you accept it, you own the decision about what the test claims to cover. Google's code review guide recommends reading each line in the general case. Read the test logic and the setup it relies on before running it.

## How it works

Use these questions when you review a generated browser test:

1. What does the requirement promise? Check that the assertion, the line that compares actual and expected results, checks something the user can observe.
2. Can the test run alone? Give it its own setup and data so it does not rely on an earlier test.
3. How does it find the control? Prefer user-facing locators, such as a button's role and name, over its position on the page.
4. Will it catch the bug? In Playwright, await a web-first assertion, which retries the check while the page updates. Run the test on a working build and, where practical, on a local build with the relevant defect.

## Why it helps

Suppose the library waives fees on the first late day. A draft sees an early charge and checks only that a fee appears. It passes on the broken app. Check for zero on that day instead, and show the new assertion fails when the app charges one cent.

## When not to use it

If you only need help finding a locator, Playwright's recorder can suggest one from the page. Give the tool the narrow job and keep the expected result in your hands. ISTQB lists overreliance on tools as a risk of test automation.

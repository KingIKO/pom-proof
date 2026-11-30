---
title: AI test agents
module: ai-assisted-testing
order: 1
level: core
summary: A planner outlines the cases, a generator writes tests, and a healer tries to repair failures. A tester reviews what each one hands back.
minutes: 2
prerequisites: [playwright/locators-and-auto-waiting, playwright/custom-fixtures]
outcomes:
  - Explain what the planner, generator and healer each receive and produce.
  - Turn unanswered questions into a test plan you can approve before edits.
  - Decide whether a proposed repair preserves the test's purpose.
useWhen:
  - You have a feature spec and want a first draft of browser coverage.
avoidWhen:
  - A passing run would be your only reason to accept the patch.
questionTopics: [ai-testing]
sources:
  - { label: "Playwright: Test Agents", url: "https://playwright.dev/docs/test-agents", type: primary }
  - { label: "Playwright: Release notes", url: "https://playwright.dev/docs/release-notes", type: primary }
  - { label: "Claude Code: Best practices", url: "https://code.claude.com/docs/en/best-practices", type: primary }
  - { label: "Claude Code: Permission modes", url: "https://code.claude.com/docs/en/permission-modes", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - Playwright introduced Test Agents in version 1.56. Its docs say to regenerate the agent definitions after each Playwright update.
---
## What it is

An AI test agent uses a large language model to choose actions, such as opening a page or editing a test. Playwright provides three Test Agents that you can use in sequence or separately. Together they can explore a feature, draft tests and try to fix a failing test.

## How it works

Before generating tests, ask the agent what it still needs to know. For guest checkout, it might ask what should happen when a payment is declined. Agree on the answer and write it into the requirements. In Claude Code, Plan mode lets the agent explore and propose changes without editing source. Review the plan before approving edits.

1. The planner explores the app and writes a Markdown test plan, a text file with test cases and expected results. You can give it a seed test, a small test that sets up the app and shows your suite's conventions.
2. The generator takes that plan and writes runnable Playwright Test files. It tries the steps in the app to check its locators and assertions. A locator finds an element, and an assertion checks a result.
3. The healer replays a failing test and tries changes, such as replacing a broken locator. It reruns the test until it passes or a configured limit stops it. It may skip the test if it judges the feature broken.

## Why it helps

The written plan gives you something to check before the generator writes code. For checkout, you can require that a decline leaves the cart intact. Then read and run the generated test to see whether it actually checks the cart.

## When not to use it

Do not accept a repair just because the test passes. A button renamed from Pay to Place order may need a new locator. A cart emptied after a decline may be a real defect. Keep the requirement and review the code change or skip before it enters the suite.

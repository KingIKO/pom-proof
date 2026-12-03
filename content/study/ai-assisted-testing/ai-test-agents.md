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
mistakes:
  - mistake: Ask the Playwright planner to explore a signed-in feature without giving it a seed test for that starting state.
    instead: Give the planner a seed test whose setup signs in and opens the feature before it explores the cases.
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

Settle the rules before you ask for tests:

> Read the guest checkout spec. Ask me questions until every rule about declined payments is clear, then add my answers to the spec. Show me a plan before you write tests.

Claude Code's Plan mode lets the agent explore and propose changes without editing source. Review the plan before you approve edits.

Run this command to add the three definitions for Claude Code:

```bash
npx playwright init-agents \
  --loop=claude
```

Check each handoff:

1. The planner takes a request and a seed test, a small test that sets up the app and shows the suite's conventions. It explores the app and writes a Markdown plan, a text file with cases and expected results. Check it against the rules.
2. The generator turns the plan into runnable tests. It tries the steps in the app to check locators, which find elements, and assertions, which check results. The draft can still contain errors. Match each expected result to an assertion.
3. The healer takes a failing test's name. It tries a change to a locator, a wait or test data. It repeats until the test passes or a guardrail, a limit on the loop, stops it. It may skip the test if it thinks the feature is broken. Check the patch against the plan.

## Why it helps

Agree in the plan that a decline leaves the cart intact. Read and run the generated test to see whether it checks that result.

## When not to use it

Do not accept a repair just because the test passes. Compare it with the requirement:

- It finds Place order instead of Pay. Accept it if the same action still submits the order.
- It expects an empty cart after a decline. Reject it. The cart should stay intact.
- It adds a fixed wait. Reject it. Wait for the state the next step needs.
- It skips the test. Check the app yourself and report any defect.

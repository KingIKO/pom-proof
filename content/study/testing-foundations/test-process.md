---
title: The test process for a feature
module: testing-foundations
order: 7
level: core
summary: Start with the rules for a feature and finish by reporting what the tests tell you. Revisit earlier work when you learn something new.
minutes: 2
prerequisites: [testing-foundations/why-we-test]
outcomes:
  - Walk a new feature through planning, analysis, design and execution.
  - Separate decisions about what to test from decisions about how to test it.
  - Explain when to revisit a test and what to report at completion.
useWhen:
  - A new feature needs a clear path from its requirements to a test report.
avoidWhen:
  - You are treating the activities as handoffs that can each happen only once.
questionTopics: [fundamentals, test-design]
sources:
  - { label: "ISTQB Foundation Level syllabus: Test activities and tasks, section 1.4.1", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
---
## What it is

The test process turns what you know about a feature into checks and evidence. ISTQB, a software testing certification board, groups the work into seven activities. The groups can overlap or repeat as the feature changes.

## How it works

Suppose shoppers can move a cart item to a list called Save for later. Walk an interviewer through what you would do with that feature:

1. **Plan.** Agree that the main goal is to check that shoppers can move an item without losing it. Decide which environments and types of checks fit the time available.
2. **Analyse.** Read the story and screen design, part of the test basis, which is the material used to decide what to test. Ask whether saving removes one unit or the whole cart line. Give priority to the risk of losing the item.
3. **Design.** Decide how to test that risk. Start with two units of one item, move the line and reload the page. If the rule says the whole line moves, expect neither unit in the cart and both in the saved list.
4. **Implement.** Set up the test cart and make sure the test site is ready. Write the manual steps or automated script before running the case.
5. **Execute.** Run the case, compare the actual result with the expected one and record both. If only one unit moves, save the steps in a defect report. Repeat the check after the fix.
6. **Monitor and control throughout.** Compare progress with the plan. If the test site is down, bring forward work you can do, such as checking the design for missing rules.
7. **Complete.** At the release milestone, report the checks run and the risks still open to the people making decisions. Record any unresolved defects as work to consider for a later release.

## Why it helps

Separating analysis from design lets you spot an unclear rule before you write steps for it. It also lets you change the steps without losing track of the risk they cover.

## When not to use it

Avoid treating the list as a phase gate. If testing uncovers a new rule about saved quantities, go back to analysis and revise the affected cases before signing off on their results.

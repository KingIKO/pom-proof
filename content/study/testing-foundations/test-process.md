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
habits:
  - habit: "Reporting only how many tests passed."
    ask: "What is this report for?"
    why: "People use it to decide whether to release. They need the real state: what failed, what is still open, what wasn't tested, and the risk that's left."
questionTopics: [fundamentals, test-design]
sources:
  - { label: "ISTQB Foundation Level syllabus: Test activities and changes, sections 1.4.1 and 2.2.3", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
---
## What it is

The test process takes you from reading a feature's rules to reporting what you found. ISTQB, a software testing certification board, says this work usually falls into seven groups. Teams adapt the activities to the project. The groups can overlap or repeat as the feature changes.

## How it works

Shoppers can move items from their cart to a Save for later list. Here's how to test that feature:

1. **Plan.** Agree that shoppers must be able to move an item without losing it. Pick the test sites and the checks you can do in the time available, including security or ease of use where relevant.
2. **Analyse: what to test.** Read the story and screen design, part of the test basis, which is the material used to decide what to test. Ask whether saving removes one unit or the whole cart line. Give priority to the risk of losing the item.
3. **Design: how to test it.** Start with two units of one item, move the line and reload the page. If the rule says the whole line moves, expect neither unit in the cart and both in the saved list.
4. **Implement.** Set up the test cart and make sure the test site is ready. Write the manual steps or automated script before running the case.
5. **Execute.** Run the case, compare the actual result with the expected one and record both. If only one unit moves, save the steps in a defect report. After the fix, repeat the case. Then run regression checks, which look for anything else the fix broke.
6. **Monitor and control throughout.** Compare progress with the plan. If the test site is down, bring forward work you can do, such as checking the design for missing rules.
7. **Complete.** At the release milestone, report the checks run and the risks still open to the people making decisions. Record any unresolved defects as work to consider for a later release.

## Why it helps

Separating analysis from design lets you spot an unclear rule before you write steps for it. It also lets you change the steps without losing track of the risk they cover.

## When not to use it

Use the activities in the order that fits the work. If testing uncovers a rule about saved quantities, go back to analysis and revise those cases before reporting their results.

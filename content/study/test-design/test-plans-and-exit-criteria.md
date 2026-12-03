---
title: Test plans, entry criteria and exit criteria
module: test-design
order: 7
level: extended
summary: Apply a test strategy to one release and agree what evidence you need before testing starts or ends.
minutes: 3
prerequisites: [testing-foundations/risk-based-testing]
outcomes:
  - Explain how a test plan applies an existing test strategy.
  - Pick measurable conditions for starting and finishing a test run.
  - Report what is untested or unresolved so the release decision has evidence.
useWhen:
  - People working on a release need to agree on the checks and how to judge the results.
avoidWhen:
  - A longer planning document would add no useful detail for a small change.
questionTopics: [fundamentals, agile, behavioral, automation-strategy]
sources:
  - { label: "ISTQB Foundation Level syllabus: Test planning and reporting, sections 5.1 and 5.3.2", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "ISTQB glossary: Test strategy", url: "https://glossary.istqb.org/en_US/term/test-strategy", type: primary }
  - { label: "ISTQB glossary: Test plan", url: "https://glossary.istqb.org/en_US/term/test-plan", type: primary }
---
## What it is

A test strategy sets out how to reach your test goals under the conditions you face. A test plan applies it to a release or project. It records the checks, the risks behind them, who does the work and when. If the plan departs from the strategy, explain why.

## How it works

Suppose the team adds partial refunds. Here's how its strategy shapes the release plan:

| Strategy | Plan for this release |
| --- | --- |
| Check money rules on their own | Refund amounts and repeat requests |
| Run one typical case through the whole app | One partial refund, order to payout |
| Name an owner for each check | Who runs each refund check, and when |

1. **Scope the work.** Include a typical refund through the app as well as the checks for wrong amounts and duplicate payouts. Name who sets up orders and when the team will run the tests.
2. **Set entry criteria.** These are conditions for starting the planned run. For this release, the test site needs working payments, refundable test orders and a passing smoke check of basic checkout.
3. **Set exit criteria.** These are conditions for calling the testing complete. In this example, run the planned money checks and require no unresolved bug that can pay out the wrong amount or pay it twice.
4. **Report against the criteria.** Say which tests ran, which could not run and which bugs are still open. For example, the ordinary refund works, but the duplicate refund check is blocked. Say what uncertainty remains and let the people responsible for the release decide whether to ship.

Agree what counts as evidence for each check before the run. For duplicate refunds, inspect what was actually paid. A success message alone can look the same after one payout or two.

## Why it helps

Agreeing the criteria early makes gaps visible. A high pass rate tells you little if the missing test covers the most serious risk. The plan gives the team something specific to review before the run and evidence to ask for at the end.

## When not to use it

For a small change, write down the decisions in a short plan. Testers on teams that deliver in short cycles can help plan the release and refine the checks for each cycle.

If time or budget runs out with criteria unmet, ending the run may be acceptable if the release decision-makers review and accept the remaining risk. Keep the unmet conditions visible in the report.

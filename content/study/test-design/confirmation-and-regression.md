---
title: Smoke, confirmation and regression testing
module: test-design
order: 6
level: extended
summary: Check whether a build is worth testing, whether a specific bug is fixed and whether the change broke anything that used to work.
minutes: 2
prerequisites: [testing-foundations/risk-based-testing]
outcomes:
  - Explain what decision a smoke test supports.
  - Choose the check that confirms a particular fix.
  - Pick regression checks based on what the change could affect.
useWhen:
  - A new build contains a fix and you need evidence about the build, the fix and nearby behaviour.
avoidWhen:
  - You are about to run a large suite without asking which parts the change can affect.
practiceTopics: [checkout]
questionTopics: [fundamentals, ci-git-docker, agile]
sources:
  - { label: "ISTQB Foundation Level syllabus: Changes and entry criteria, sections 2.2.3 and 5.1.3", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "ISTQB glossary: Smoke testing", url: "https://glossary.istqb.org/en_US/term/smoke-testing", type: primary }
  - { label: "ISTQB glossary: Confirmation testing", url: "https://glossary.istqb.org/en_US/term/confirmation-testing", type: primary }
  - { label: "ISTQB glossary: Regression testing", url: "https://glossary.istqb.org/en_US/term/regression-testing", type: primary }
---
## What it is

A build is a version of the software you can run. Smoke testing checks its basic behaviour to decide whether planned testing can start. Confirmation testing, also called retesting, checks that the original failure is gone. Regression testing checks whether a change caused or exposed a fault in behaviour that should still work.

## How it works

A £10 coupon wrongly worked below its £50 minimum. The fix changes the shared pricing code that decides when discounts apply.

| Check | What should happen |
| --- | --- |
| Smoke: place an order without a coupon | Checkout works |
| Confirmation: try the coupon at £49 | No discount, total stays £49 |
| Regression: try the coupon at £50 | The coupon still takes £10 off |

If the smoke check fails, report it before spending time on pricing. To confirm the fix, start with the case that failed and add checks for the changed code if the risk warrants it.

For regression, also try another discount that uses the same pricing code. If the receipt uses that code too, check that its total matches checkout.

Start regression selection with impact analysis: find what the change could affect. Look beyond the changed screen. A fault can show up in the changed part, elsewhere in the app or in a connected system.

## Why it helps

Each result answers a different question, so one pass cannot stand in for another.

ISTQB calls regression a strong candidate for automation because the same checks run often. For this store, a coupon total that must stay correct across releases is a useful check to repeat automatically.

## When not to use it

If the full suite is slow or run by hand, choose cases by impact and risk. Broaden the run if the impact is unclear or the shared code affects more parts of the system. A smoke pass alone gives too little evidence to say the fix works.

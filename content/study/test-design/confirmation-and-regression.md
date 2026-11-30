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
questionTopics: [fundamentals, ci-git-docker]
sources:
  - { label: "ISTQB Foundation Level syllabus: Changes and entry criteria, sections 2.2.3 and 5.1.3", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "ISTQB glossary: Smoke testing", url: "https://glossary.istqb.org/en_US/term/smoke-testing", type: primary }
  - { label: "ISTQB glossary: Confirmation testing", url: "https://glossary.istqb.org/en_US/term/confirmation-testing", type: primary }
  - { label: "ISTQB glossary: Regression testing", url: "https://glossary.istqb.org/en_US/term/regression-testing", type: primary }
---
## What it is

A build is a version of the software you can run. Smoke testing checks its basic behaviour to decide whether planned testing can start. Confirmation testing, also called retesting, checks that the original failure is gone. Regression testing checks whether a change caused or exposed a fault in behaviour that should still work.

## How it works

Suppose a store fixed a coupon that took £10 off a basket below the agreed £50 minimum. The fix changes how the shared pricing code decides when a discount applies. Here's how to test the build:

1. **Smoke.** Open the store and place an ordinary order without a coupon. If checkout fails, report it before spending time on detailed pricing cases. You need a build where basic checkout works to run those cases.
2. **Confirmation.** Repeat the failed case: apply the coupon to a £49 basket. Check that the discount is refused and the total stays at £49. If the fix adds a new branch in the pricing code, add checks for that change as needed.
3. **Regression.** Check the same coupon at £50, where it should still give £10 off. Check another discount that uses the same pricing code. If the receipt takes totals from that code, check that it shows the same total as checkout.

Picking regression cases starts with impact analysis, which means finding what the change could affect. Look beyond the changed screen. A fault can appear in the same component, elsewhere in the app or in a connected system.

## Why it helps

Each result answers a different question. A passing smoke check lets you proceed with planned checks. A passing confirmation check tells you the observed failure did not happen again. The regression results tell you whether the behaviour you rechecked still works.

ISTQB calls regression a strong candidate for automation because the same checks run often. For this store, a coupon total that must stay correct across releases is a useful check to repeat automatically.

## When not to use it

Avoid running the full suite by default if you know what the change can affect. Broaden the run if the impact is unclear or the shared code affects more parts of the system. A smoke pass alone gives too little evidence to say the fix works.

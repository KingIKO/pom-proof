---
title: Coverage and its limits
module: testing-foundations
order: 6
level: extended
summary: Coverage tells you what the tests reached. Use it to find gaps, then read the assertions to see what the tests proved.
minutes: 2
prerequisites: [testing-foundations/test-levels-and-types]
outcomes:
  - Explain why full statement coverage can miss a branch.
  - Decide what test to add after reading a coverage report.
useWhen:
  - You need to find which cases a test run skipped.
  - You need to show which promised behaviours have tests.
avoidWhen:
  - A percentage is the only evidence you have that the feature works.
questionTopics: [fundamentals]
sources:
  - { label: "ISTQB: Foundation syllabus, §1.4.4 and §4.3", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "Martin Fowler: Test Coverage", url: "https://martinfowler.com/bliki/TestCoverage.html", type: practitioner }
---
## What it is

| Measure | What it counts |
| --- | --- |
| Statement coverage | Which instructions in the code ran |
| Branch coverage | Which branches ran, such as the true and false outcomes of an `if` |
| Requirements coverage | Which agreed requirements have a test that checks them |

Coverage is the share of a defined set that the tests cover. Name the set whenever you report the percentage.

## How it works

A shop charges $5 for delivery and waives the fee on orders of $50 or more. This Python function takes an order total in dollars and returns the delivery fee.

```python
def delivery_fee(total):
    fee = 5
    if total >= 50:
        fee = 0
    return fee
```

| Test total | Expected fee | Outcome of the `if` |
| --- | --- | --- |
| $60 | $0 | True |
| $40 | $5 | False |
| $50 | $0 | True |

The $60 test runs every statement. It never tries the false branch, which skips the change to the fee. Adding $40 covers that branch. Both tests still pass if the developer accidentally writes “more than $50” instead of “at least $50”. Add $50 and check the returned fee to catch that mistake.

## Why it helps

Use a code coverage report to find missed branches, then decide which gaps matter most. Link test cases to requirements to see whether each customer promise has a check. Code coverage can miss a requirement the team forgot to implement.

## When not to use it

Don't make a high percentage the goal. A team can reach it with weak tests, such as one that calls the delivery code and ignores the fee. If your team sets a minimum for new code, agree what the number measures and review the assertions too.

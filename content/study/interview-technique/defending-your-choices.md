---
title: Defending your choices
module: interview-technique
order: 3
level: extended
summary: Explain why a design suited the work and what you gave up by choosing it.
minutes: 2
prerequisites: [interview-technique/reading-the-question]
outcomes:
  - Give the reason, the cost and the alternative for one choice.
  - Answer a follow-up question by naming the trade-off.
  - Say when you would choose the other way.
useWhen:
  - An interviewer asks about a decision in your test project or interview assignment.
avoidWhen:
  - Your answer would claim one design fits every project.
questionTopics: [behavioral, automation-strategy]
sources:
  - { label: "Playwright: Page object models", url: "https://playwright.dev/docs/pom", type: primary }
  - { label: "US Office of Personnel Management: Structured interview follow-ups", url: "https://www.opm.gov/policy-data-oversight/assessment-and-selection/other-assessment-methods/structured-interviews/", type: primary }
  - { label: "Tech Interview Handbook: Coding interview scoring guide", url: "https://www.techinterviewhandbook.org/coding-interview-rubrics/", type: practitioner }
---
## What it is

Defending a choice means explaining why it suited the job, what it cost and when another approach would fit better. That comparison is the trade-off. A probe is a follow-up question. Some structured interviews use the same prepared probes for every candidate.

## How it works

Pick a decision in a test project you can explain. Describe what mattered at the time. Name one drawback and compare it with a real alternative. Say what would make you switch.

For example, suppose you wrote two checkout tests for an interview assignment. The interviewer asks, “Why didn’t you use a page object?” For these tests, that would be a class for checkout actions and locators, the rules the tests use to find buttons and other controls.

One answer you could give:

> I kept the actions in each test because the two paths shared little code. That let me read each path without opening another file. Both tests had their own locator for the payment button’s label. If the label changed, I’d have two places to fix. If more tests needed the same checkout steps, I’d put those actions and locators in a checkout page object.

## Why it helps

A practitioner scoring guide for coding interviews looks for clear reasons and comparisons between approaches. In this example, the interviewer can tell what would make the extra class worth adding.

## When not to use it

Avoid calling either design right for every test suite. If the interviewer changes an important detail, explain how that changes your answer. For example, if ten tests already share the payment steps, the reason for keeping separate copies is weaker.

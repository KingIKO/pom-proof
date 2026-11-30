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
  - An interviewer asks about a decision in a test project you’ve worked on.
avoidWhen:
  - Your answer would claim one design fits every project.
questionTopics: [automation-strategy, behavioral]
sources:
  - { label: "Playwright: Page object models", url: "https://playwright.dev/docs/pom", type: primary }
  - { label: "US Office of Personnel Management: Structured interview follow-ups", url: "https://www.opm.gov/policy-data-oversight/assessment-and-selection/other-assessment-methods/structured-interviews/", type: primary }
  - { label: "Tech Interview Handbook: Coding interview scoring guide", url: "https://www.techinterviewhandbook.org/coding-interview-rubrics/", type: practitioner }
---
## What it is

Defending a choice means explaining why it suited the job and when another approach would fit better. The trade-off is what you gained and what you gave up. A probe is a follow-up question. Some structured interviews use the same prepared probes for every candidate.

## How it works

Describe what mattered when you made the choice. Name one drawback and compare your choice with a real alternative. Say what would make you switch. Before the interview, practise with each main choice, such as which tool you used, what data you tested with and how your tests find buttons.

For example, suppose you wrote two checkout tests in a sample project. The interviewer asks, “Why didn’t you use a page object?” For these tests, that would be a class for the checkout actions and locators. A locator is the rule a test uses to find a button or other control.

Example answer:

> I kept the actions in each test because the two paths shared little code. A reader can follow each test without opening another file. The cost is that both tests have their own locator for the payment button. If it stopped matching, I’d have two places to fix.

A probe might be, “What if ten tests needed those steps?” You could answer:

> Then I’d add the page object. A reader has one more file to open, but one locator fix reaches all ten tests that use it.

## Why it helps

One engineer’s guide to coding interviews at large tech companies looks for clear reasons and comparisons between approaches. In this example, the interviewer can tell what would make the extra class worth adding.

## When not to use it

Avoid calling either design right for every test suite. If the interviewer changes an important detail, explain how that changes your answer.

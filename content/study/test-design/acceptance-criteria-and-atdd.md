---
title: Acceptance criteria and acceptance test-driven development
module: test-design
order: 4
level: extended
summary: Turn an agreed feature rule into examples the team can test before the feature is built.
minutes: 2
prerequisites: [testing-foundations/shift-left-and-reviews]
outcomes:
  - Use the story and design to ask a question that changes the expected result.
  - Write positive and negative acceptance criteria with the team.
  - Describe how developers and testers can work from the same examples during a sprint.
useWhen:
  - Different people might read the same story and build different behaviour.
avoidWhen:
  - You are documenting what the finished code happens to do without agreeing what customers need.
questionTopics: [agile, fundamentals]
sources:
  - { label: "ISTQB Foundation Level syllabus: Test-first development and collaboration, sections 2.1.3 and 4.5", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "Cucumber: Behaviour-driven development", url: "https://cucumber.io/docs/bdd/", type: primary }
  - { label: "Playwright: Locators and test IDs", url: "https://playwright.dev/docs/locators", type: primary }
---
## What it is

A user story describes a feature from the user's point of view and why it matters. Acceptance criteria are the conditions the finished feature must meet before the people responsible for it can accept it. The story, criteria and design documents make up part of the test basis, the material you use to decide what to check.

In acceptance test-driven development (ATDD), the team agrees on examples and turns them into test cases before writing the feature code. The team can run those cases by hand or automate them.

## How it works

Suppose a shopper wants to book a pickup time so they know when to collect an order. The screen design has a button to reserve the selected slot. Ask what happens if another shopper takes that slot before the button is pressed.

1. Agree on the rule with people who understand the business, build the feature and test it. For this story, the first confirmed reservation gets the slot.
2. Write a positive case. Given the selected slot is open, when the shopper reserves it, then the order shows a confirmed pickup time.
3. Write a negative case. Given the selected slot has since been taken, when the shopper tries to reserve it, then no reservation is made. The page asks them to select another time.
4. Prepare the test inputs and expected results before the interface is ready. If the Playwright tests need a test ID, agree on it with developers first. A test ID is a named attribute the team adds so a test can identify a specific element.

Given describes the starting state, When the action, and Then the result. A short list of clear rules also works for acceptance criteria. Cucumber's guidance for behaviour-driven development (BDD) similarly starts by discussing examples before writing them down and automating them.

## Why it helps

The team can catch a missing rule while it is still cheap to change. Once everyone agrees on the examples, the tests and feature can be developed during the same sprint. A sprint is a short cycle of work.

## When not to use it

Writing examples alone after the feature is finished misses the early conversation. If the team still disagrees about the expected result, resolve that disagreement before automating the case.

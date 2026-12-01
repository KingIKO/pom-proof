---
title: Shift left and reviews
module: testing-foundations
order: 5
level: extended
summary: Find problems while a feature is still being designed or built. Use early reviews and code checks alongside tests of the running app.
minutes: 2
prerequisites: [testing-foundations/why-we-test]
outcomes:
  - Turn an unclear requirement into a check the team can run.
  - Choose a review type based on the decision the team needs to make.
useWhen:
  - You need to settle an unclear rule before development starts.
  - You need to catch recurring code mistakes before the browser suite runs.
avoidWhen:
  - The team plans to drop checks that depend on a working system.
questionTopics: [fundamentals]
sources:
  - { label: "ISTQB: Foundation syllabus, §2.1.5 and chapter 3", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "Playwright: Best practices for linting tests", url: "https://playwright.dev/docs/best-practices", type: primary }
---
## What it is

- Shift left means starting testing activities earlier in development.
- Static testing examines a requirement, design or piece of code without running the software.
- Dynamic testing checks what happens when the software runs. It can also start early if part of the software is ready.
- A review is static testing done by people. Static analysis uses a tool to check code or other structured material.

## How it works

A draft says, “Customers can cancel before dispatch.” Review it with the product owner and developer before anyone builds the feature. Write down what the team decides.

| Example raised in review | Agreed result |
| --- | --- |
| Cancellation of a packed order that hasn't shipped | Accept the cancellation |
| Cancellation after the carrier collects the order | Reject the cancellation |

Turn both examples into tests before the code is written, then run them while the team builds the feature. Run a linter, a tool that checks code against rules, before you run the tests. Playwright recommends `@typescript-eslint/no-floating-promises` to catch unhandled promises, such as a browser action missing `await`.

| Review type | What makes it distinct | Pick it to |
| --- | --- | --- |
| Informal review | No set process or required report | Spot problems early |
| Walkthrough | The author leads readers through the material. | Explain the work and reach agreement |
| Technical review | A moderator leads reviewers with technical expertise. | Decide a technical question |
| Inspection | The most formal review, with a defined process and recorded measures | Find as many problems as possible |

## Why it helps

Agreeing what dispatch means early can spare the team from rewriting the order screen and server code later. The written examples also give the tester specific outcomes to check.

## When not to use it

Match the review to the risk. A short peer review may be enough for a small change. If you need a record of who checked what, use a more formal review. Keep system and acceptance tests that need the running app.

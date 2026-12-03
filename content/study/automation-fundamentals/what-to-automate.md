---
title: What to automate
module: automation-fundamentals
order: 1
level: core
summary: Start with repeatable checks for build readiness and breaks in existing behaviour. Pick the smallest test that can catch the failure you care about.
minutes: 3
prerequisites: [testing-foundations/test-shapes]
outcomes:
  - Pick a first check based on risk, how often it runs and what it costs to maintain.
  - Explain which part of a checkout flow needs a browser and which part can run without one.
useWhen:
  - The team checks an important rule often and can state what a pass looks like.
avoidWhen:
  - Someone needs to judge how a new design feels before the team settles on the intended behaviour.
mistakes:
  - mistake: Run every coupon case through browser checkout just to check whether the invoice uses the discounted subtotal.
    instead: If the failure can be reproduced without the browser, test the discount and invoice code together. Compare the invoice subtotal with the expected amount.
questionTopics: [automation-strategy, ci-git-docker, framework-design]
sources:
  - { label: "ISTQB: Foundation syllabus, sections 2.1.4, 2.2.3, 4.4.2, 5.1.3, 5.1.6, 5.1.7 and 6.2", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "Selenium: Discouraged behaviours", url: "https://www.selenium.dev/documentation/test_practices/discouraged/", type: primary }
  - { label: "Selenium: Types of testing", url: "https://www.selenium.dev/documentation/test_practices/testing_types/", type: primary }
  - { label: "Google Testing Blog: The costs of end-to-end tests", url: "https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html", type: practitioner }
---
## What it is

In manual testing, a person runs the test and judges the result. In automated testing, code sets up the case and compares the result with what you expect. Code repeats the same steps each time, while a person can change course and use judgement. Teams need both.

## How it works

Smoke checks tell you quickly whether a build is ready for more testing. Regression checks look for breaks in existing behaviour after a change. Start by automating both kinds of checks on important features. Pick checks that run often, with repeatable setup and clear expected results. Weigh the work to write and maintain each one.

Also consider checks that are hard to do by hand, such as comparing every total in a large report.

Name the failure and pick the smallest test that can catch it. A checkout could charge delivery fees on orders that qualify for free delivery. Test the fee calculation with a unit test, which checks a small piece of code. If the displayed fee matters, use a browser test to check that it changes as the cart crosses the free-delivery threshold.

## Why it helps

A repeatable check gives the team feedback after each change without asking someone to replay the same steps. A failure in the fee calculation also gives you a narrower place to look than a failure somewhere in checkout. The browser test earns its upkeep by checking that the result reaches the screen.

## When not to use it

Should you automate everything? No. Every automated check costs time to write and maintain. If it will run once, weigh that cost against doing it by hand.

Use people for work that needs judgement. In exploratory testing, a tester chooses what to try next based on what they find. For a usability check, watch whether shoppers can find the delivery options in a changing design.

Selenium discourages using its browser automation to check HTTP response codes, the numbers a server sends back with each response. Selenium suggests checking the error page's content instead. An API lets code call the service directly. An API test can check the status code directly.

Selenium also discourages automating CAPTCHAs, which try to tell people from bots. Its list includes two-factor login, which asks for a second proof of identity, and third-party logins such as Gmail or Facebook. To measure performance under load, choose a tool built for that job.

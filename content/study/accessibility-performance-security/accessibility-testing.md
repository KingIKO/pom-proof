---
title: Accessibility testing
module: accessibility-performance-security
order: 1
level: core
summary: Use automated checks to catch some barriers. Use a keyboard and screen reader to check whether a person can finish the task.
minutes: 2
prerequisites: [automation-fundamentals/locator-strategy]
outcomes:
  - Choose which checks to automate and which tasks to try by hand.
  - Check whether a user can find and fix a form error without a mouse.
useWhen:
  - A new or changed flow must work for people who use assistive technology.
avoidWhen:
  - You are about to infer accessibility from a scanner's empty list.
practiceTopics: [accessibility]
questionTopics: [test-design]
whatChanged:
  checked: 2026-11-30
  items:
    - W3C recommends WCAG 2.2. The published edition is dated 12 December 2024.
sources:
  - { label: "W3C: Web Content Accessibility Guidelines 2.2", url: "https://www.w3.org/TR/WCAG22/", type: primary }
  - { label: "W3C Web Accessibility Initiative: Evaluate accessibility", url: "https://www.w3.org/WAI/test-evaluate/", type: primary }
  - { label: "Playwright: Accessibility testing", url: "https://playwright.dev/docs/accessibility-testing", type: primary }
  - { label: "axe-core: Accessibility testing engine", url: "https://github.com/dequelabs/axe-core", type: primary }
---
## What it is

Accessibility testing looks for barriers that keep people with disabilities from using a site. The Web Content Accessibility Guidelines (WCAG) give requirements for making web content accessible. Agree which version and level to test against, such as WCAG 2.2 Level AA. AA includes the A and AA requirements.

## How it works

Test a task and the states the user can reach, including failure. For example, check whether someone can submit a benefits form, find a missing postal code and fix it without a mouse.

1. Run an automated scan with axe, for example through Playwright. Scan the form before and after the error appears. A scan checks the page in its current state and can catch issues such as missing field labels.
2. Use only the keyboard to complete the task. Check that focus, the control that receives keyboard input, is visible and follows an order that makes sense. Submit with the postal code empty. Then make sure you can reach the field, fill it in and submit again.
3. Repeat with a screen reader, which reads page content and controls aloud. Check whether you can identify the field, learn what went wrong and reach it to make the correction. After fixing it, check that you can find the confirmation.
4. Record the steps, what you expected and what happened. Link the finding to the relevant WCAG requirement. For example, if you can tab into the error summary but can't leave it by keyboard, record a keyboard trap.

## Why it helps

A scan can also flag some contrast problems, where text is hard to see against its background. It cannot judge whether the instructions make sense when a user runs into an error. Following the task by hand checks where a user would get stuck, even if the scan finds nothing. Keep automated checks for the key states so the same issues can be caught again when the form changes.

## When not to use it

Don't use a clean scan to declare that a site meets WCAG. W3C says evaluation requires human judgement. If axe marks a result as uncertain, review it by hand. Include people with disabilities in evaluations to learn how the flow works for them.

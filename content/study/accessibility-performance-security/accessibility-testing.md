---
title: Accessibility testing
module: accessibility-performance-security
order: 1
level: core
summary: Use automated checks to catch some barriers. Use a keyboard and screen reader to check whether a person can finish the task.
minutes: 3
prerequisites: [automation-fundamentals/locator-strategy]
outcomes:
  - Choose which checks to automate and which tasks to try by hand.
  - Check whether a user can find and fix a form error without a mouse.
useWhen:
  - A new or changed flow must work for people who use assistive technology.
avoidWhen:
  - You are about to infer accessibility from a scanner's empty list.
mistakes:
  - mistake: Scan the form as soon as it opens and assume the scan includes its later error message.
    instead: Submit with a required field empty. Wait until the error is visible, then run axe on that state.
practiceTopics: [accessibility]
questionTopics: [test-design]
examples:
  - title: Scan the form after its error appears
    variants:
      - lang: ts
        label: Playwright Test with axe
        code: |
          import AxeBuilder from '@axe-core/playwright';
          import { expect, test } from '@playwright/test';

          test('scan the form with the phone error visible', async ({ page }) => {
            await page.goto('/clinic-booking');
            await page.getByRole('button', { name: 'Book visit' }).click();
            const error = page.getByText('Enter a phone number');
            await expect(error).toBeVisible();

            const { violations } = await new AxeBuilder({ page }).analyze();
            expect(violations).toEqual([]);
          });
sources:
  - { label: "W3C: Web Content Accessibility Guidelines 2.2", url: "https://www.w3.org/TR/WCAG22/", type: primary }
  - { label: "W3C Web Accessibility Initiative: Evaluate accessibility", url: "https://www.w3.org/WAI/test-evaluate/", type: primary }
  - { label: "Playwright: Accessibility testing", url: "https://playwright.dev/docs/accessibility-testing", type: primary }
  - { label: "axe-core: Accessibility testing engine", url: "https://github.com/dequelabs/axe-core", type: primary }
---
## What it is

Accessibility testing looks for barriers that keep people with disabilities from using a site. The Web Content Accessibility Guidelines (WCAG) set requirements for accessible web content. Agree on the version and level you're testing against. For example, WCAG 2.2 Level AA includes both the Level A and Level AA requirements.

## How it works

Pick a task and try the ways it can go wrong. For a clinic booking, can someone find and fix a missing phone number without a mouse?

1. Run a scan with axe, for example through Playwright. Scan the form before the error. Then wait for the error to appear and scan again. A scan only checks what's on the page when it runs.
2. Use just the keyboard. Check that focus shows which control receives keyboard input and moves in a sensible order. Submit with the phone number empty. See if you can get back to the field, fill it in and book the visit.
3. Repeat with a screen reader, which reads page content and controls aloud. Listen for what went wrong and which field needs attention. Check that you can reach the field, fix it and find the booking confirmation.
4. Record the steps, what you expected and what happened. Link the finding to a WCAG requirement. If you can tab into the date picker but can't leave it by keyboard, record a keyboard trap (2.1.2).

What each check can uncover:

- Scan: a missing label or text with low contrast.
- Keyboard: focus is hidden, out of order or trapped.
- Screen reader: the error isn't announced.
- Your judgement: the instructions don't make sense.

## Why it helps

Contrast is how clearly text stands out from its background. The axe-core maintainers say their tool finds 57% of WCAG issues automatically on average. Repeat scans for key states to catch problems when the form changes. Use the task itself to see where someone could get stuck, even if the scan finds nothing.

## When not to use it

A clean scan doesn't show that a site meets WCAG. W3C says evaluation requires human judgement. Review any results axe marks as uncertain. Include people with disabilities to learn how the task works for them.

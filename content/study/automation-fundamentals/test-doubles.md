---
title: Test doubles
module: automation-fundamentals
order: 8
level: core
summary: A test double stands in for something the code depends on. It lets you control what that dependency does during a test.
minutes: 4
prerequisites: [testing-foundations/test-levels-and-types]
outcomes:
  - Tell a dummy, stub, spy, mock and fake apart by what each one does.
  - Choose when to keep a real dependency and when to use a stand-in.
useWhen:
  - You need a response that would be slow or unreliable to get from the real service.
avoidWhen:
  - The goal is to see whether two actual systems work together.
mistakes:
  - mistake: Assume a passing quote check proves checkout sent the delivery postcode, even though the stub returns the same quote for any postcode.
    instead: When the request must use the delivery postcode, record the call with a spy. Compare the recorded postcode with the one entered for delivery.
practiceTopics: [test-isolation, test-code-review]
questionTopics: [framework-design, api]
diagrams:
  - id: double-roles
    type: matrix
    kind: answers
    title: What each test double does
    note: Can means it may do this, but need not.
    columns: [Returns prepared answers, Stores calls for the test, Checks expected calls, Is a simpler working version]
    entries:
      - { head: Dummy, cells: [No, No, No, No] }
      - { head: Stub, cells: [Yes, No, No, No] }
      - { head: Spy, cells: [Can, Yes, No, No] }
      - { head: Mock, cells: [Can, No, Yes, No] }
      - { head: Fake, cells: [No, No, No, Yes] }
examples:
  - title: Show a message when the shipping service is down
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('checkout shows an unavailable shipping quote', async ({ page }) => {
            await page.route('https://shipping.example/quote', route => route.fulfill({
              status: 503,
              headers: { 'access-control-allow-origin': '*' },
            }));
            await page.setContent(`
              <p role="status">Loading quote</p>
              <script>
                fetch('https://shipping.example/quote').then(response => {
                  document.querySelector('[role="status"]').textContent =
                    response.ok ? 'Quote ready' : 'Shipping quote unavailable';
                });
              </script>
            `);
            await expect(page.getByRole('status')).toHaveText('Shipping quote unavailable');
          });
sources:
  - { label: "Gerard Meszaros: Mocks, Fakes, Stubs and Dummies (archived)", url: "https://web.archive.org/web/20261116003915/http://xunitpatterns.com/Mocks,%20Fakes,%20Stubs%20and%20Dummies.html", type: primary }
  - { label: "Gerard Meszaros: Test Double (archived)", url: "https://web.archive.org/web/20261103091028/http://xunitpatterns.com/Test%20Double.html", type: primary }
  - { label: "Playwright: Mock APIs", url: "https://playwright.dev/docs/mock", type: primary }
  - { label: "Cypress: Network requests", url: "https://docs.cypress.io/app/guides/network-requests", type: primary }
  - { label: "ISTQB glossary: End-to-end testing", url: "https://glossary.istqb.org/en_US/term/end-to-end-testing", type: primary }
  - { label: "Playwright: Best practices", url: "https://playwright.dev/docs/best-practices", type: primary }
  - { label: "Martin Fowler: Test Double", url: "https://martinfowler.com/bliki/TestDouble.html", type: practitioner }
  - { label: "Martin Fowler: Mocks Aren’t Stubs", url: "https://martinfowler.com/articles/mocksArentStubs.html", type: practitioner }
  - { label: "Google Testing Blog: Don’t overuse mocks", url: "https://testing.googleblog.com/2013/05/testing-on-toilet-dont-overuse-mocks.html", type: practitioner }
  - { label: "Software Engineering at Google: Test doubles", url: "https://abseil.io/resources/swe-book/html/ch13.html", type: practitioner }
expertsDisagree:
  - question: Should a test use real dependencies or mocks?
    note: Decide what the test has to prove and what it can afford to run.
    positions:
      - view: Google prefers realism over isolation. Fowler’s classical school also uses real dependencies when practical and often checks the resulting state.
        holdsWhen: The real dependency is fast and reliable enough, and seeing it run makes the result more useful.
        source:
          - https://abseil.io/resources/swe-book/html/ch13.html
          - https://martinfowler.com/articles/mocksArentStubs.html
      - view: Fowler’s mockist school uses mocks for dependencies with meaningful behaviour and checks which calls they receive.
        holdsWhen: The call to another component is part of the behaviour you need to verify, or you need to isolate the unit.
        source: https://martinfowler.com/articles/mocksArentStubs.html
---
## What it is

A dependency is something the code uses to do its work, such as a rate service that supplies shipping prices. A test double replaces that dependency during a test. People often call all replacements mocks, but the names below are stricter.

## How it works

Pass the replacement where the code would normally get the real dependency. Gerard Meszaros lists five kinds of test double. He says the dummy is not really one, while Martin Fowler counts it. Pick the replacement based on what the test needs.

- Dummy: fill a required argument that the code never uses in this test.
- Stub: prepare an answer, such as a shipping price of five dollars.
- Spy: after checkout, inspect the stored calls to the rate service.
- Mock: before checkout, tell it which postcode to expect in the call.
- Fake: use a version of the rate store that keeps prices in memory.

```diagram
double-roles
```

Meszaros's table says optional where the grid above says Can. Fowler treats a spy as a kind of stub, so for him a spy returns prepared answers.

You can also replace a network response. In Playwright, register the route before the browser sends the request. The browser gets the reply you supply instead of hitting the real service. Playwright calls this network mocking. If all the route does is return a fixed reply, it serves as a stub.

## Why it helps

Playwright advises keeping browser checks focused on the parts of the app you control. A stand-in for a third-party service lets you decide when that service appears to fail. The example uses `page.route` to return a `503` response, which means the service is unavailable. The check shows what the customer sees when checkout cannot get a shipping quote.

A supplied reply is usually faster than calling the real service, but it proves less. It shows how checkout handles the reply you chose and cannot tell you what the service would send.

## When not to use it

Keep a test with the real service if you need to know whether your app and the service can talk to each other. An end-to-end test runs a business process from start to finish in a setup like production. Cypress reserves “true end-to-end” for tests with no stubbed replies, which rules out the shipping example. It suggests keeping these tests for critical paths such as login and billing.

A stub can keep returning an old response after the provider has changed its format. Too many mocks also make tests harder to read and maintain. A test can break when the calls change even though the customer still gets the right result.

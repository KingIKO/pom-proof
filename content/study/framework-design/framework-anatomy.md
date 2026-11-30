---
title: What a test framework is made of
module: framework-design
order: 8
level: extended
summary: Follow one automated check to see where its setup, data, screen actions and settings live.
minutes: 2
prerequisites: [framework-design/page-object-model, framework-design/fixtures-and-setup]
outcomes:
  - Explain what each shared part of a test suite does.
  - Decide where a new test gets its setup, data, locators and site address.
  - Explain why you would keep a check in the test or move repeated work into shared code.
useWhen:
  - A teammate needs to add a check to a suite without copying its setup.
avoidWhen:
  - The extra files make a short test harder to read and solve no repeated problem.
questionTopics: [framework-design, automation-strategy]
diagrams:
  - id: test-parts
    type: blocks
    title: Where a cancellation test gets help
    description: The test sits above four separate responsibilities, which the lower boxes group without implying an order.
    tiers:
      - - { title: Test, strong: true, parts: [{ name: Expected result }] }
      - - { title: Fixture, parts: [{ name: Setup and cleanup }] }
        - { title: Page object, parts: [{ name: Screen actions }] }
      - - { title: Data helper, parts: [{ name: Booking details }] }
        - { title: Configuration, parts: [{ name: Site address }] }
sources:
  - { label: "Playwright: Fixtures", url: "https://playwright.dev/docs/test-fixtures", type: primary }
  - { label: "Playwright: Page object models", url: "https://playwright.dev/docs/pom", type: primary }
  - { label: "Playwright: Test configuration", url: "https://playwright.dev/docs/test-configuration", type: primary }
  - { label: "Playwright: Best practices", url: "https://playwright.dev/docs/best-practices", type: primary }
---
## What it is

A test framework is the shared code and settings a team uses to write and run its tests. The test runner is the tool that finds tests, runs them and reports the results. The code around it can supply setup, test data and ways to interact with the app.

## How it works

Suppose a Playwright test checks that cancelling a booking frees its slot. Use that test to explain what goes where. It gets setup from a fixture, booking details from a data helper and screen actions from a page object. Configuration gives it the site address.

```diagram
test-parts
```

1. Set the base URL, the starting address for relative links, in the runner configuration. The test can open `/bookings` without naming the host.
2. Use a data helper, a function that prepares test inputs, to make the booking details. For this case it supplies a slot reserved for the test. Another case can ask for different details without changing how it opens the screen.
3. Use a fixture, code that sets up what a test needs and cleans up afterward. Let the fixture create the booking using those details and remove any leftover record after the test. The test then has its own booking.
4. Put the locator for the Cancel button and the action that clicks it in the page object. A locator tells Playwright how to find an element. The page object gives several booking tests one place to look if the button changes.
5. In the test, call the cancellation action and assert that the calendar shows the slot as free. An assertion compares the observed result with what you expect. In this suite, the test owns that expectation so a reader can see it next to the action.

## Why it helps

Each change has a place. A new site address belongs in settings. A different booking belongs in the input. Setup and cleanup stay together, so the next test can use the fixture without copying those steps or depending on the previous run.

## When not to use it

Playwright's guidance allows a little repetition in simple tests when it keeps them easy to read. For example, leave a single button click inline if moving it into a class would give the reader another file to open.

---
title: What a test framework is made of
module: framework-design
order: 8
level: extended
summary: Follow one automated check to see where its setup, data, screen actions and settings live.
minutes: 3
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
    title: What each part owns
    description: The test sits above the four shared parts. Their order does not matter.
    tiers:
      - - { title: Test, strong: true, parts: [{ name: Expected result }] }
      - - { title: Fixture, parts: [{ name: Setup and cleanup }] }
        - { title: Page object, parts: [{ name: Locators }, { name: Screen actions }] }
      - - { title: Data helper, parts: [{ name: Booking details }] }
        - { title: Settings, parts: [{ name: Base URL }] }
examples:
  - title: One test and the parts it uses
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { test as base, expect, type Page } from '@playwright/test';

          type Booking = { id: string; slot: string };

          // Data helper
          function bookingDetails() {
            return { slot: `Room ${crypto.randomUUID()}` };
          }

          // Page object
          class BookingsPage {
            constructor(private readonly page: Page) {}

            async open() {
              // baseURL in playwright.config.ts supplies the host.
              await this.page.goto('/bookings');
            }

            slot(name: string) {
              return this.page.getByRole('listitem').filter({ hasText: name });
            }

            async cancel(name: string) {
              await this.slot(name).getByRole('button', { name: 'Cancel' }).click();
            }
          }

          // Fixture
          const test = base.extend<{ booking: Booking }>({
            booking: async ({ request }, use) => {
              const created = await request.post('/api/bookings', {
                data: bookingDetails(),
              });
              await expect(created).toBeOK();
              const booking: Booking = await created.json();
              await use(booking);
              const removed = await request.delete(`/api/bookings/${booking.id}`);
              await expect(removed).toBeOK();
            },
          });

          test('cancelling a booking frees its slot', async ({ page, booking }) => {
            const bookings = new BookingsPage(page);
            await bookings.open();
            await expect(bookings.slot(booking.slot)).toContainText('Booked');
            await bookings.cancel(booking.slot);
            await expect(bookings.slot(booking.slot)).toContainText('Free');
          });
sources:
  - { label: "Playwright: Fixtures", url: "https://playwright.dev/docs/test-fixtures", type: primary }
  - { label: "Playwright: Page object models", url: "https://playwright.dev/docs/pom", type: primary }
  - { label: "Playwright: Test configuration", url: "https://playwright.dev/docs/test-configuration", type: primary }
  - { label: "Playwright: Best practices", url: "https://playwright.dev/docs/best-practices", type: primary }
---
## What it is

A test framework is the shared code and settings a team uses to write and run its tests. The test runner is the tool that finds tests, runs them and reports the results. The code around it can supply setup, test data and ways to interact with the app.

## How it works

Follow a Playwright test that checks whether cancelling a booking frees its slot. The fixture handles setup. The data helper makes the booking details. The page object handles the screen, and the settings give the test the site address.

```diagram
test-parts
```

1. Set the base URL, the starting address for relative links, in the runner configuration. The test can open `/bookings` without naming the host.
2. Use a data helper, a function that prepares test inputs, to make a slot for this test alone. Another test can ask for different details without changing how it opens the screen.
3. A fixture sets up what the test needs and cleans up afterward. This fixture creates the booking for that slot. It removes the test record when the test ends and checks that cleanup worked.
4. Put the locator for the Cancel button and the action that clicks it in the page object. A locator tells Playwright how to find an element. The page object gives several booking tests one place to look if the button changes.
5. Call the cancellation action and check that the calendar shows the slot as free. An assertion compares the observed result with what you expect. Here it stays in the test so you can read it next to the action.

## Why it helps

Each change has a place. A new site address belongs in settings. A different booking belongs in the input. Setup and cleanup stay together, so the next test can use the fixture without copying those steps or depending on the previous run.

## When not to use it

Playwright's guidance allows a little repetition in simple tests when it keeps them easy to read. For example, leave a single button click inline if moving it into a class would give the reader another file to open.

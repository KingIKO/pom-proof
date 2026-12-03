---
title: Test levels, types and sizes
module: testing-foundations
order: 2
level: core
summary: Describe a test by what it covers, what it checks and what it needs to run. Each answer tells you something different about the test.
minutes: 2
prerequisites: [testing-foundations/why-we-test]
outcomes:
  - Describe the five ISTQB test levels with examples from one feature.
  - Classify one check by both its type and its level.
  - Explain why a test can cover several components and still be small.
useWhen:
  - You need to pick where to check a behaviour or where the check can run.
avoidWhen:
  - The team uses the same label for tests that need different environments.
mistakes:
  - mistake: Count a successful booking as evidence that confirmation is fast enough.
    instead: Keep the check that the booking succeeds. Also time each confirmation and compare it with the required limit.
questionTopics: [fundamentals]
diagrams:
  - id: levels
    type: levels
    title: What each test level tests
    note: Above the line, size shows how much takes part.
    description: Each of the first four drawings is bigger than the one before. Acceptance stands apart, under a line.
    app: { title: Book a visit, first: 12 June, second: { label: Price, value: $40 }, button: Book }
    other: { title: Email, message: Visit booked }
    entries:
      - { name: Component, words: one part on its own, shows: The price field. }
      - { name: Component integration, words: how parts work together, shows: 'The date field, with an arrow to the price field.' }
      - { name: System, words: the whole app, shows: 'The Book a visit form, with the date field, the price field and the Book button.' }
      - { name: System integration, words: how two systems connect, shows: 'The Book a visit form, with an arrow to its email provider, shown as an email that says Visit booked.' }
    apart: { name: Acceptance, words: whether it meets user needs, person: Reception staff, question: 'Can I manage a full day’s schedule?' }
sources:
  - { label: "ISTQB: Foundation Level syllabus, section 2.2", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "Google Testing Blog: Test sizes", url: "https://testing.googleblog.com/2010/12/test-sizes.html", type: practitioner }
  - { label: "Software Engineering at Google: Testing overview", url: "https://abseil.io/resources/swe-book/html/ch11.html", type: practitioner }
  - { label: "Martin Fowler: Unit test", url: "https://martinfowler.com/bliki/UnitTest.html", type: practitioner }
  - { label: "Martin Fowler: Integration test", url: "https://martinfowler.com/bliki/IntegrationTest.html", type: practitioner }
---
## What it is

A test level groups checks by what they target and why. A test type describes what a check evaluates or how you designed it. Test size describes the resources a check can use.

## How it works

ISTQB, the International Software Testing Qualifications Board, describes five levels. A booking app gives each level a different target. ISTQB keeps the levels distinct, so a bigger drawing does not include a smaller one's checks.

```diagram
levels
```

One check at each level:

1. Component, also called unit: the price is correct.
2. Component integration: inside the same system, the price changes with the date.
3. System: a customer can make a booking and see it in their account.
4. System integration: the booking app can send a request to its email provider.
5. Acceptance: reception staff can manage a full day's schedule, one of the needs that decide if the product is ready to use. Having the staff try it is user acceptance testing (UAT), one form of acceptance testing.

ISTQB covers four types:

- Functional: whether a booking succeeds.
- Non-functional: how well it works. For performance, measure how long confirmation takes. For security, check that a customer can see only their own bookings. For usability, see whether a customer can find where to change a booking.
- Black-box: cases come from the rules users see or other specifications.
- White-box: cases come from the internals, for example by exercising both paths of a code decision.

Google's small tests run in one process with no network or separate database. Medium tests can use multiple processes on one machine, including a local database. Large tests can reach other machines.

A check can verify how the date and price code work together and stay small by running in one process without network or disk access.

## Why it helps

Try a booking through the complete app with a separate browser process. Keep the browser, app and every dependency on one machine. If you use the written booking rules, that's a black-box functional system test. Under Google's size rules it is medium.

## When not to use it

Fowler credits Jay Fields for two terms: sociable unit tests use real collaborators and solitary unit tests replace them. Fowler's narrow integration tests exercise a single connection with a stand-in. His broad integration tests run through multiple live services. In an interview, name the parts that run and the behaviour you check.

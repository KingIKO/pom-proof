---
title: Stubs and real service dependencies
module: api-and-data
order: 6
level: extended
summary: Run the dependency when its behaviour matters to the test. Use a stub when you need a controlled reply.
minutes: 2
prerequisites: [automation-fundamentals/test-doubles]
outcomes:
  - Choose a real dependency or a stub based on what the test must prove.
  - Explain how to check whether a service stub still agrees with its provider.
useWhen:
  - You need to test a database write or force an external service error on demand.
avoidWhen:
  - The suite would depend on a shared service it cannot reset or control.
questionTopics: [api]
practiceTopics: [test-isolation]
sources:
  - { label: "Testcontainers: Real dependencies in tests", url: "https://testcontainers.com/", type: primary }
  - { label: "WireMock: Documentation", url: "https://wiremock.org/docs/", type: primary }
  - { label: "WireMock: Stubbing HTTP replies", url: "https://wiremock.org/docs/stubbing/", type: primary }
  - { label: "Selenium: Mock external services", url: "https://www.selenium.dev/documentation/test_practices/encouraged/mock_external_services/", type: primary }
  - { label: "Playwright: Best practices", url: "https://playwright.dev/docs/best-practices", type: primary }
  - { label: "Martin Fowler: Integration test", url: "https://martinfowler.com/bliki/IntegrationTest.html", type: practitioner }
  - { label: "Martin Fowler: Mocks are not stubs", url: "https://martinfowler.com/articles/mocksArentStubs.html", type: practitioner }
  - { label: "Software Engineering at Google: Test doubles", url: "https://abseil.io/resources/swe-book/html/ch13.html", type: practitioner }
expertsDisagree:
  - question: Should a test use a real dependency?
    positions:
      - view: Google recommends the real implementation when practical because it runs the same behaviour as production.
        holdsWhen: The real dependency is fast, gives the same result every run and has simple dependencies.
        source: [https://abseil.io/resources/swe-book/html/ch13.html]
      - view: Playwright recommends testing only what you control. Selenium also recommends replacing external services in its test practices.
        holdsWhen: A third party controls the server and can change its data or availability.
        source: [https://playwright.dev/docs/best-practices, https://www.selenium.dev/documentation/test_practices/encouraged/mock_external_services/]
---
## What it is

A service can depend on a database it owns and an API someone else runs. A test can use the real dependency or replace it with a stub that gives a prepared answer.

## How it works

Start with who owns the dependency. Run your own for real if the test can do it quickly and repeatably. Stub a service you do not control.

Suppose checkout stores orders in PostgreSQL and gets delivery rates from an external carrier.

| What to prove | What to connect | Expected result |
| --- | --- | --- |
| The order write obeys database rules. | A real PostgreSQL test database. | The stored order matches the request. |
| Checkout handles a carrier error. | A stub that returns `503` for the rate request. | Checkout reports the failure in the way its contract specifies. |

Testcontainers can create a throwaway database in a container. WireMock can match an HTTP request and return a reply you provide. This lets a test choose when the carrier error occurs.

## Why it helps

A test database with the app's schema rejects the same invalid writes. A stub makes a hard-to-trigger reply predictable. Martin Fowler pairs tests against a double with a separate contract check against the real interface.

Fowler describes classical test-driven development as using real objects when practical. In the mockist style, tests use mocks for objects with behaviour worth checking.

## When not to use it

The carrier stub cannot show that the carrier still sends the same fields. When the provider supports verification, check the message format separately against the real service. A real dependency can also be a poor fit if tests share its state or cannot control its data.

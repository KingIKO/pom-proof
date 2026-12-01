---
title: Consumer-driven contract testing
module: api-and-data
order: 5
level: extended
summary: Turn a caller's required request and reply into a check the service can run on its own.
minutes: 3
prerequisites: [api-and-data/api-test-design, automation-fundamentals/test-doubles]
outcomes:
  - Explain how a consumer test creates a Pact contract.
  - Tell a provider contract check apart from a check of what the provider stored.
useWhen:
  - You need to catch a message change before two services run together.
avoidWhen:
  - The provider cannot run verification or prepare the states the contract needs.
questionTopics: [api]
diagrams:
  - id: one-field
    type: blocks
    title: One field from mock to real service
    note: The checkout-delivery.json file holds the contract. Each reply shows one example delivery option.
    description: Each step leads to the next one. All three hold the label field.
    mark: label
    steps:
      - { name: Consumer test, where: Mock, shows: '"label": "Next day"', words: Checkout can read this reply }
      - { name: Contract, where: File, shows: A text label, words: Checkout uses this field }
      - { name: Provider check, where: Service, shows: '"label": "Next day", "id": 7', words: An extra field passes }
examples:
  - title: Test checkout against a mock delivery service
    variants:
      - lang: ts
        label: Pact with Playwright Test
        code: |
          import { expect, test } from '@playwright/test';
          import { MatchersV3, PactV4 } from '@pact-foundation/pact';

          const pact = new PactV4({
            consumer: 'checkout',
            provider: 'delivery',
            dir: './pacts',
          });

          async function deliveryLabels(baseUrl: string) {
            const reply = await fetch(`${baseUrl}/delivery-options`);
            const options = await reply.json();
            return options.map((option: { label: string }) => option.label);
          }

          test('checkout reads the delivery labels', async () => {
            await pact
              .addInteraction()
              .given('one delivery option exists')
              .uponReceiving('a request for delivery options')
              .withRequest('GET', '/delivery-options')
              .willRespondWith(200, (reply) => {
                reply.jsonBody(MatchersV3.eachLike({ label: 'Next day' }));
              })
              .executeTest(async (mock) => {
                expect(await deliveryLabels(mock.url)).toEqual(['Next day']);
              });
          });
  - title: Verify the saved contract against the provider
    variants:
      - lang: ts
        label: Pact with Playwright Test
        code: |
          import { test } from '@playwright/test';
          import { Verifier } from '@pact-foundation/pact';

          test('delivery keeps its promise to checkout', async () => {
            await new Verifier({
              provider: 'delivery',
              providerBaseUrl: process.env.DELIVERY_URL!,
              pactUrls: ['./pacts/checkout-delivery.json'],
              stateHandlers: {
                'one delivery option exists': async () => {
                  // Save one delivery option in the test database here.
                },
              },
            }).verifyProvider();
          });
sources:
  - { label: "Pact: Contract testing", url: "https://docs.pact.io/", type: primary }
  - { label: "Pact: How it works", url: "https://docs.pact.io/getting_started/how_pact_works", type: primary }
  - { label: "Pact: What it is good for", url: "https://docs.pact.io/getting_started/what_is_pact_good_for", type: primary }
  - { label: "Pact: Contract tests and functional tests", url: "https://docs.pact.io/consumer/contract_tests_not_functional_tests", type: primary }
  - { label: "Pact: Pact Broker", url: "https://docs.pact.io/pact_broker", type: primary }
  - { label: "Pact JS: Consumer tests", url: "https://docs.pact.io/implementation_guides/javascript/docs/consumer", type: primary }
  - { label: "Pact JS: Matchers", url: "https://docs.pact.io/implementation_guides/javascript/docs/matching", type: primary }
  - { label: "Pact JS: Provider verification", url: "https://docs.pact.io/implementation_guides/javascript/docs/provider", type: primary }
  - { label: "Martin Fowler: Contract test", url: "https://martinfowler.com/bliki/ContractTest.html", type: practitioner }
---
## What it is

The consumer is the code that calls a service. The provider is the code that answers. A consumer-driven contract records the requests and replies the consumer depends on.

## How it works

Take a checkout that reads delivery choices. It sends `GET /delivery-options` and uses a text field called `label` to display each option.

1. Run the checkout's API client against a mock provider made by Pact. Check that the client sends the expected request and can read the example reply.
2. Pact writes the tested interaction to `pacts/checkout-delivery.json`, with only the parts of the reply the checkout needs. The `eachLike` matcher accepts a list of one or more items, each with a text `label`.
3. Set up the provider state, the data the interaction needs. Pact sends the recorded request to the real provider and checks the reply against the contract.

Result: if the provider renames `label` to `title`, verification fails while the checkout still expects `label`. An extra field would pass because the checkout does not use it. The test can catch the rename without launching the checkout and provider together.

```diagram
one-field
```

Run the consumer test first. Point `DELIVERY_URL` at a running test provider with one delivery option or add setup to the state handler.

## Why it helps

Provider verification checks the real service against what the consumer tested with its mock. Martin Fowler recommends checking the real interface so the mock does not silently stop matching the service.

A response schema describes what an API reply may contain. A Pact contract lists specific requests and replies that one consumer uses. Teams can share contracts and verification results through a Pact Broker.

## When not to use it

Pact recommends this approach when consumer and provider teams can work together and control the state needed for verification. A public API outside the team's control may be a poor fit.

For a request that creates an order, a contract can check the reply. Use a separate provider test to check whether the order was stored. Use a load test to measure performance.

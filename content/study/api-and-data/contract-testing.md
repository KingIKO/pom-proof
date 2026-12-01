---
title: Consumer-driven contract testing
module: api-and-data
order: 5
level: extended
summary: Turn a caller's required request and reply into a check the service can run on its own.
minutes: 2
prerequisites: [api-and-data/api-test-design, automation-fundamentals/test-doubles]
outcomes:
  - Explain how a consumer test creates a Pact contract.
  - Tell a provider contract check apart from a check of what the provider stored.
useWhen:
  - You need to catch a message change before two services run together.
avoidWhen:
  - The provider cannot run verification or prepare the states the contract needs.
questionTopics: [api]
sources:
  - { label: "Pact: Contract testing", url: "https://docs.pact.io/", type: primary }
  - { label: "Pact: How it works", url: "https://docs.pact.io/getting_started/how_pact_works", type: primary }
  - { label: "Pact: What it is good for", url: "https://docs.pact.io/getting_started/what_is_pact_good_for", type: primary }
  - { label: "Pact: Contract tests and functional tests", url: "https://docs.pact.io/consumer/contract_tests_not_functional_tests", type: primary }
  - { label: "Martin Fowler: Contract test", url: "https://martinfowler.com/bliki/ContractTest.html", type: practitioner }
---
## What it is

The consumer is the code that calls a service. The provider is the code that answers. A consumer-driven contract records the requests and replies the consumer depends on.

## How it works

Take a checkout that reads delivery choices. It sends `GET /delivery-options` and uses a text field called `label` to display each option.

1. Run the checkout's API client against a mock provider made by Pact. Check that the client sends the expected request and can read the example reply.
2. Write the tested interaction to a contract file. Include the promised fields the consumer actually uses.
3. On the provider side, set up the state the interaction needs. Pact sends the recorded request to the provider and compares the response with the contract.

Result: if the provider renames `label` to `title`, verification fails while the checkout still expects `label`. The test can catch that change without launching the checkout and provider together.

## Why it helps

Provider verification checks the real service against what the consumer tested with its mock. Martin Fowler recommends checking the real interface so a double does not silently stop matching the service it stands in for.

## When not to use it

Pact recommends this approach when consumer and provider teams can work together and control the state needed for verification. A public API outside the team's control may be a poor fit.

For a request that creates an order, a contract can check the reply. Use a separate provider test to check whether the order was stored. Use a load test to measure performance.

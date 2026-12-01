---
title: Hermetic test environments
module: ci-and-scale
order: 5
level: extended
summary: Start the app and its test dependencies together. Give the run known data and keep it independent of shared services.
minutes: 2
prerequisites: [api-and-data/mocks-or-real-dependencies, automation-fundamentals/test-doubles]
outcomes:
  - Choose which dependencies to run locally and which to replace.
  - Explain what a self-contained run proves about the app and what still needs a deployment test.
useWhen:
  - A shared database or remote provider makes test results hard to trust.
avoidWhen:
  - You need proof that the deployed app works with its real external services.
practiceTopics: [test-isolation]
questionTopics: [containers]
sources:
  - { label: "Testcontainers: Disposable test dependencies", url: "https://testcontainers.com/", type: primary }
  - { label: "Google Testing Blog: Hermetic servers", url: "https://testing.googleblog.com/2012/10/hermetic-servers.html", type: practitioner }
  - { label: "Software Engineering at Google: Larger testing", url: "https://abseil.io/resources/swe-book/html/ch14.html", type: practitioner }
---
## What it is

You need to test order creation even when the shared database and mail service are unavailable. A hermetic environment gives the run its own app, dependencies and data. It can run without outside services.

## How it works

For an order test that needs a real database but only needs to observe an email request:

1. Start a disposable database and apply the app's database setup. Add a known product and test customer. Supplying known records before the test is called seeding.
2. Start the app with that database's address. Point email at a local stand-in that records requests. Block outside network calls, so a forgotten dependency fails the run.
3. Wait for the app to report that it's ready. Place the test order. Read the saved order back. Then keep checking the stand-in until the email request appears or a time limit passes.
4. Remove the app, database and stand-in when the run ends, even after a failure. The next run can start with the same known data.

Testcontainers can start disposable dependencies in Docker containers, which run services in isolated environments. Running the database in a container won't make the test hermetic if the app still calls a shared mail service.

## Why it helps

The run controls which data exists and what its dependencies do. A teammate's changes on a shared server can't make a product disappear from this database. Google calls a server hermetic if it starts on one machine with no network connection and works as expected. Other hermetic systems can use several machines.

## When not to use it

The email stand-in can't prove the real provider delivers mail. Use a production-like deployment to check the real connection and its configuration. Starting every dependency also costs time and machine resources. Keep the larger tests for behaviour that needs those parts working together.

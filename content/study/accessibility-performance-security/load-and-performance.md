---
title: Load and performance testing
module: accessibility-performance-security
order: 2
level: extended
summary: Load tests check expected traffic. Stress tests check heavier traffic, and breakpoint tests raise traffic to find a limit.
minutes: 3
prerequisites: [api-and-data/http-semantics]
outcomes:
  - Match load, stress and breakpoint tests to the question you want to answer.
  - Set pass limits for an expected traffic level.
useWhen:
  - You need evidence that a service can handle demand before a launch or after an infrastructure change.
avoidWhen:
  - You would increase demand on a shared system without agreeing on the test first.
questionTopics: [performance]
sources:
  - { label: "ISTQB Glossary: Performance testing", url: "https://glossary.istqb.org/en_US/term/performance-testing", type: primary }
  - { label: "ISTQB Glossary: Load testing", url: "https://glossary.istqb.org/en_US/term/load-testing", type: primary }
  - { label: "ISTQB Glossary: Stress testing", url: "https://glossary.istqb.org/en_US/term/stress-testing", type: primary }
  - { label: "Grafana k6: Test types", url: "https://grafana.com/docs/k6/latest/testing-guides/test-types/", type: primary }
  - { label: "Grafana k6: Average-load testing", url: "https://grafana.com/docs/k6/latest/testing-guides/test-types/load-testing/", type: primary }
  - { label: "Grafana k6: Stress testing", url: "https://grafana.com/docs/k6/latest/testing-guides/test-types/stress-testing/", type: primary }
  - { label: "Grafana k6: Breakpoint testing", url: "https://grafana.com/docs/k6/latest/testing-guides/test-types/breakpoint-testing/", type: primary }
  - { label: "Grafana k6: Thresholds", url: "https://grafana.com/docs/k6/latest/using-k6/thresholds/", type: primary }
  - { label: "Selenium: Discouraged practices", url: "https://www.selenium.dev/documentation/test_practices/discouraged/", type: primary }
---
## What it is

Performance testing measures how efficiently a system works. Load and stress tests are types of performance test, and so is the breakpoint test in k6. Load means how much work the system gets, such as requests per second or users active at the same time.

## How it works

A load test checks whether the service meets its targets at the traffic you expect. ISTQB says it usually covers low, typical and peak use. Grafana k6, a performance testing tool, calls the test at typical traffic an average-load test.

A stress test checks how performance holds up under harder conditions. A crash isn't required. ISTQB puts it at or beyond the limits of expected load, or with fewer resources, such as less memory. In k6, heavier than usual traffic counts, so a busy peak can qualify.

In k6, a breakpoint test keeps raising traffic to find a limit. That limit could be where response times first miss a target, even if the service keeps running. A load test checks a known demand instead of looking for that limit.

Suppose a ticket site expects a sale peak of 300 requests per second:

1. Load: at 300 requests per second, does the service meet its targets?
2. Stress: at 500 requests per second, how far does performance drop, and does the service stay up?
3. Breakpoint: as traffic rises gradually, when does the service first miss a target?

There is no consensus on these names, as k6 notes. In an answer, name the traffic and the question. For example, check expected traffic against the targets, then find the limit in a separate breakpoint test.

In k6, start with a smoke test at minimal traffic to check the script. Run load before stress, and breakpoint last. A soak test checks how the service holds up over a long run. A spike test checks a sudden, short jump in traffic.

## Why it helps

Set thresholds, the limits that decide whether a result passes, before you run. For example, require a 95th percentile response time under 400 milliseconds and an error rate under 1%. The percentile target asks whether roughly 95% of requests finish in under that time.

After a change, use the same traffic and targets to compare results. If 300 passes and 500 misses the targets, report both.

## When not to use it

Agree on the environment and traffic before testing a shared system. Grafana k6 advises against breakpoint tests in cloud environments that grow with traffic. You may find only the limit of your budget. Selenium discourages using its browser automation for performance testing. Use a tool that can generate your target request rate.

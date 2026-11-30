---
title: Load and performance testing
module: accessibility-performance-security
order: 2
level: extended
summary: Load tests check expected traffic. Stress tests check heavier traffic, and breakpoint tests raise traffic to find a limit.
minutes: 2
prerequisites: [api-and-data/http-semantics]
outcomes:
  - Match load, stress and breakpoint tests to the question you want to answer.
  - Set pass limits for an expected traffic level.
useWhen:
  - You need evidence that a service can handle demand before a launch or after an infrastructure change.
avoidWhen:
  - You would increase demand on a shared system without agreeing on the test first.
questionTopics: [performance]
diagrams:
  - id: load-goals
    type: matrix
    kind: answers
    title: Load, stress and breakpoint
    note: BP means breakpoint. Yes marks the goal of each test.
    columns: ["Check expected load?", "Check a higher load?", "Find the limit?"]
    entries:
      - { head: Load, cells: ["Yes", "No", "No"] }
      - { head: Stress, cells: ["No", "Yes", "No"] }
      - { head: BP, cells: ["No", "No", "Yes"] }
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

Performance testing measures how efficiently a system works. Load is the work you give it, such as requests per second or users active at the same time. Load, stress and breakpoint testing ask different questions about that work.

## How it works

Start with the traffic you expect. ISTQB's load testing definition covers expected traffic from quiet times to peaks. Grafana k6 calls a test at typical traffic an average-load test. In k6, a stress test checks heavier than usual traffic. ISTQB also includes tests with fewer resources, such as less memory, under stress testing.

A breakpoint test gradually increases traffic to find a limit. It can tell you where response times first miss a target, even if the service keeps running.

```diagram
load-goals
```

For a ticket site, suppose the expected sale peak is 300 requests per second. Run a load test at the expected peak and compare it with your targets. Try 500 requests per second in a stress test to see how it handles demand above that forecast. If you need to find when it misses the targets, raise demand in steps in a separate breakpoint run.

Start with a smoke test at minimal traffic to check that your test works. Use a soak test to see how the service holds up over a long run. Use a spike test to check what happens when traffic suddenly jumps for a short time.

## Why it helps

Agree on thresholds, the limits that decide whether a result passes, before the run. For example, require a 95th percentile response time under 300 milliseconds and an error rate under 1%. That percentile target asks whether roughly 95% of requests finish in under that time. An average can hide those slower requests.

Compare the same load against the same targets after changing how the service runs. If the expected peak passes but the run at 500 misses the targets, report both results. Each result answers a different question.

## When not to use it

Agree on the environment and traffic before running a load test against a shared system. Use a separate test environment to look for a breaking point. Selenium lists performance testing among its discouraged browser automation practices. For the ticket example, use a tool that can generate the agreed request rate.

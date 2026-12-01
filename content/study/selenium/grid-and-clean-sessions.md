---
title: Selenium Grid and clean browser sessions
module: selenium
order: 5
level: extended
summary: Send sessions to remote browsers and give each test its own session and data.
minutes: 2
prerequisites: [automation-fundamentals/test-independence]
outcomes:
  - Explain what Grid routes and what the test runner schedules.
  - Show how two parallel tests can avoid sharing browser or server state.
useWhen:
  - You need several browser or operating system combinations for the same suite.
avoidWhen:
  - A fast local suite already covers the browsers the team supports.
questionTopics: [selenium]
practiceTopics: [selenium]
sources:
  - { label: "Selenium: Grid", url: "https://www.selenium.dev/documentation/grid/", type: primary }
  - { label: "Selenium: Grid components", url: "https://www.selenium.dev/documentation/grid/components/", type: primary }
  - { label: "Selenium: Fresh browser per test", url: "https://www.selenium.dev/documentation/test_practices/encouraged/fresh_browser_per_test/", type: primary }
  - { label: "Selenium: Avoid sharing state", url: "https://www.selenium.dev/documentation/test_practices/encouraged/avoid_sharing_state/", type: primary }
---
## What it is

Selenium Grid routes WebDriver commands to browsers on other machines. The test runner decides which tests run together. Grid finds a browser that matches each request when a slot is available.

## How it works

Suppose two tests update a cart at the same time. They ask for different browsers and use different test records.

| Case | Requests | Owns |
| --- | --- | --- |
| Cart in Chrome | A new Chrome session. | Account A and cart A. |
| Cart in Firefox | A new Firefox session. | Account B and cart B. |

1. Point the tests at Grid and send the browser options. A Grid node runs browser sessions.
2. Let Grid match the request to a free browser slot on a node. A request may have to wait for a slot.
3. Quit the driver after each case, even if a check fails. Selenium recommends starting a new driver for every test.

Result: each test uses its own browser session and can change its own cart. The order the two tests run in does not decide which cart they see.

## Why it helps

Grid can run a suite across browser versions and platforms without putting them all on the test runner's machine. Separate sessions and records keep a parallel run from turning two independent tests into a race for the same data.

## When not to use it

Fix tests that share mutable records before adding parallel runs. A new browser does not give the app a new database. A small suite can stay local if remote browsers do not add coverage or save enough time.

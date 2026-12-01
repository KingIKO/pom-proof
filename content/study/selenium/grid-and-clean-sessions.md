---
title: Selenium Grid and clean browser sessions
module: selenium
order: 6
level: extended
summary: Send sessions to remote browsers and give each test its own session and data.
minutes: 3
prerequisites: [automation-fundamentals/test-independence, selenium/pytest-and-junit-runners]
outcomes:
  - Explain what Grid routes and what the test runner schedules.
  - Show how two parallel tests can avoid sharing browser or server state.
useWhen:
  - You need several browser or operating system combinations for the same suite.
avoidWhen:
  - A fast local suite already covers the browsers the team supports.
questionTopics: [selenium]
practiceTopics: [selenium, test-isolation]
diagrams:
  - id: hub-and-nodes
    type: blocks
    title: Grid matches each request to a slot
    note: In hub and node mode, each test here gets the slot below it. A slot holds one session.
    description: The hub routes Cart in Chrome to the Chrome slot and Cart in Firefox to the Firefox slot.
    tiers:
      - - { title: Cart in Chrome, linkTo: { label: asks, target: hub } }
        - { title: Cart in Firefox, linkTo: { label: asks, target: hub } }
      - - { id: hub, title: Hub, linkTo: { label: routes to, target: nodes } }
      - - { id: nodes, title: Nodes, parts: [{ name: Chrome slot }, { name: Firefox slot }] }
examples:
  - title: Open a remote Chrome session and check the cart title
    variants:
      - lang: java
        label: Selenium with JUnit
        code: |
          import static org.junit.jupiter.api.Assertions.assertEquals;
          import java.net.URI;
          import org.junit.jupiter.api.AfterEach;
          import org.junit.jupiter.api.BeforeEach;
          import org.junit.jupiter.api.Test;
          import org.openqa.selenium.WebDriver;
          import org.openqa.selenium.chrome.ChromeOptions;
          import org.openqa.selenium.remote.RemoteWebDriver;

          class GridTitleTest {
            private WebDriver driver;

            @BeforeEach
            void openSession() throws Exception {
              var options = new ChromeOptions();
              options.addArguments("--headless");
              var grid = URI.create(System.getenv("GRID_URL")).toURL();
              driver = new RemoteWebDriver(grid, options);
            }

            @AfterEach
            void closeSession() {
              if (driver != null) driver.quit();
            }

            @Test
            void cartTitle() {
              driver.get("data:text/html,<title>Cart</title>");
              assertEquals("Cart", driver.getTitle());
            }
          }
      - lang: python
        label: Selenium with pytest
        code: |
          import os
          import pytest
          from selenium import webdriver

          @pytest.fixture
          def driver():
              options = webdriver.ChromeOptions()
              options.add_argument("--headless")
              browser = webdriver.Remote(
                  command_executor=os.environ["GRID_URL"], options=options
              )
              yield browser
              browser.quit()

          def test_cart_title(driver):
              driver.get("data:text/html,<title>Cart</title>")
              assert driver.title == "Cart"
sources:
  - { label: "Selenium: Grid", url: "https://www.selenium.dev/documentation/grid/", type: primary }
  - { label: "Selenium: Grid components", url: "https://www.selenium.dev/documentation/grid/components/", type: primary }
  - { label: "Selenium: Fresh browser per test", url: "https://www.selenium.dev/documentation/test_practices/encouraged/fresh_browser_per_test/", type: primary }
  - { label: "Selenium: Avoid sharing state", url: "https://www.selenium.dev/documentation/test_practices/encouraged/avoid_sharing_state/", type: primary }
  - { label: "Selenium: Get started with Grid", url: "https://www.selenium.dev/documentation/grid/getting_started/", type: primary }
  - { label: "Selenium: Remote WebDriver", url: "https://www.selenium.dev/documentation/webdriver/drivers/remote_webdriver/", type: primary }
  - { label: "JUnit: Parallel execution", url: "https://docs.junit.org/current/writing-tests/parallel-execution.html", type: primary }
  - { label: "pytest-xdist: Distribute tests across workers", url: "https://pytest-xdist.readthedocs.io/en/stable/distribution.html", type: primary }
---
## What it is

Selenium Grid routes WebDriver commands to browsers on other machines. The test runner decides which tests run together. Grid finds a browser that matches each request when a slot is available.

## How it works

Suppose two tests update a cart at the same time. They ask for different browsers and use different test records.

| Case | Requests | Owns |
| --- | --- | --- |
| Cart in Chrome | A new Chrome session | Account A and cart A |
| Cart in Firefox | A new Firefox session | Account B and cart B |

In hub and node mode, the hub takes requests and nodes run browsers on other machines. In standalone mode, one command runs all of Grid on one machine.

```diagram
hub-and-nodes
```

1. Start Grid and set `GRID_URL` to its address, such as `http://localhost:4444`. Create the driver with `RemoteWebDriver` in Java or `webdriver.Remote` in Python, and pass the browser options.
2. Let Grid match the request to a free slot on a node, which manages the browsers on its machine. A slot holds one session. If every matching slot is busy, the request waits in a queue and can time out.
3. Turn on parallel running in the test runner, for example with `pytest -n auto` from pytest-xdist. JUnit runs tests one after another by default.
4. Quit the driver after each case, even if a check fails. Selenium recommends starting a new driver for every test.

Result: each test gets its own browser and cart regardless of run order. The code example checks for the title `Cart`, then closes the remote Chrome session.

## Why it helps

Grid can run a suite across browser versions and platforms without putting them all on the test runner's machine. Separate sessions and records keep a parallel run from turning two independent tests into a race for the same data.

## When not to use it

Fix tests that share mutable records before adding parallel runs. A new browser does not give the app a new database. Selenium says to protect Grid with a firewall, because an open Grid can let outsiders reach internal apps. A small suite can stay local if remote browsers do not add coverage or save enough time.

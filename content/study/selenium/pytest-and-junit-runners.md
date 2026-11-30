---
title: pytest and JUnit test runners
module: selenium
order: 6
level: extended
summary: Selenium drives the browser. pytest and JUnit run the tests, set up each case and report its result.
minutes: 3
prerequisites: [framework-design/fixtures-and-setup, framework-design/parameterised-tests]
outcomes:
  - Read the assertion and the test cases in a pytest or JUnit example.
  - Set up and close a browser for each case.
  - Use a pytest mark or a JUnit tag to select a group of tests.
useWhen:
  - A browser suite needs repeatable setup or several examples of the same rule.
avoidWhen:
  - Parallel cases would use a shared browser session.
practiceTopics: [selenium]
questionTopics: [python, framework-design]
examples:
  - title: Check two page titles in separate browser sessions
    variants:
      - lang: python
        label: Selenium with pytest
        code: |
          import pytest
          from selenium import webdriver

          @pytest.fixture
          def driver():
              options = webdriver.ChromeOptions()
              options.add_argument("--headless")
              browser = webdriver.Chrome(options=options)
              yield browser
              browser.quit()

          @pytest.mark.smoke
          @pytest.mark.parametrize("html, expected", [
              pytest.param("<title>Cart</title>", "Cart", id="cart"),
              pytest.param("<title>Checkout</title>", "Checkout", id="checkout"),
          ])
          def test_page_title(driver, html, expected):
              driver.get("data:text/html," + html)
              assert driver.title == expected
      - lang: java
        label: Selenium with JUnit 5 and later
        code: |
          import static org.junit.jupiter.api.Assertions.assertEquals;
          import org.junit.jupiter.api.AfterEach;
          import org.junit.jupiter.api.BeforeEach;
          import org.junit.jupiter.api.Tag;
          import org.junit.jupiter.params.ParameterizedTest;
          import org.junit.jupiter.params.provider.CsvSource;
          import org.openqa.selenium.chrome.ChromeDriver;
          import org.openqa.selenium.chrome.ChromeOptions;

          class PageTitleTest {
            private ChromeDriver driver;

            @BeforeEach
            void openBrowser() {
              var options = new ChromeOptions();
              options.addArguments("--headless");
              driver = new ChromeDriver(options);
            }

            @AfterEach
            void closeBrowser() {
              if (driver != null) driver.quit();
            }

            @Tag("smoke")
            @ParameterizedTest(name = "{1}")
            @CsvSource({
                "<title>Cart</title>, Cart",
                "<title>Checkout</title>, Checkout"
            })
            void pageTitle(String html, String expected) {
              driver.get("data:text/html," + html);
              assertEquals(expected, driver.getTitle());
            }
          }
sources:
  - { label: "pytest: How to use fixtures", url: "https://docs.pytest.org/en/stable/how-to/fixtures.html", type: primary }
  - { label: "pytest: How to parametrize", url: "https://docs.pytest.org/en/stable/how-to/parametrize.html", type: primary }
  - { label: "JUnit: Parameterized classes and tests", url: "https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html", type: primary }
  - { label: "JUnit: Tagging and filtering", url: "https://docs.junit.org/current/writing-tests/tagging-and-filtering.html", type: primary }
  - { label: "pytest: How to write and report assertions", url: "https://docs.pytest.org/en/stable/how-to/assert.html", type: primary }
  - { label: "pytest: How to mark tests", url: "https://docs.pytest.org/en/stable/how-to/mark.html", type: primary }
---
## What it is

Selenium sends commands to the browser. A test runner executes your test code and reports which checks passed or failed. You can use pytest for Python tests and JUnit for Java tests.

## How it works

An assertion checks whether the actual value matches the expected one. Use plain Python `assert` with pytest, or JUnit’s `assertEquals` with the expected value first. When an error is the expected result, use `pytest.raises`.

A parameterised test runs the same code with different inputs. In pytest, `@pytest.mark.parametrize` supplies those inputs. In JUnit, `@ParameterizedTest` declares the test and `@CsvSource` supplies comma-separated values. Each example runs two cases, one for Cart and one for Checkout.

A fixture supplies something a test needs, such as a browser driver. The pytest test asks for `driver` by name. Its fixture creates the browser, passes it to the test with `yield` and quits it afterwards. A fixture runs for each test unless you give it a wider scope, such as `session` for one copy per run. JUnit uses `@BeforeEach` to open the browser and `@AfterEach` to quit it after each case.

A pytest mark labels a test. For example, put `@pytest.mark.smoke` on quick checks you want to select together. Register `smoke` in the `markers` setting in `pytest.ini`, then run `pytest -m smoke` to select those tests. In JUnit, `@Tag("smoke")` labels a test or a class, and you can filter a run by that tag.

## Why it helps

If only Cart fails, the runner reports that case separately from Checkout. Pytest shows the values involved in common comparisons when an `assert` fails. The test still closes its browser when a comparison fails.

## When not to use it

Avoid reusing a session-scoped pytest browser across parallel tests. Avoid a `static` JUnit driver too, because every test in the class would share it. With a shared browser, one test can change the page another test is reading. Give each case its own driver.

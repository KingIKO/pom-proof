---
title: pytest and JUnit test runners
module: selenium
order: 5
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
  - A shared driver would let one test affect another.
practiceTopics: [selenium]
questionTopics: [python, java, framework-design]
examples:
  - title: Check two page titles in separate browser sessions
    variants:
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

An assertion checks an actual value against what you expect. A parameterised test runs the same code with different inputs. A fixture supplies something the test needs, such as a browser driver.

| Job | pytest | JUnit |
| --- | --- | --- |
| Check | Use plain `assert`. | Use `assertEquals` with the expected value first. |
| Cases | Use `parametrize`. | Use `@CsvSource` for inputs. |
| Browser | Open and quit in a fixture with `yield`. | Open with `@BeforeEach`. Quit with `@AfterEach`. |
| Group | Mark tests. Filter with `pytest -m smoke`. | Tag tests or classes. Filter by tag. |

Use `pytest.raises` when a test expects an error. The examples run Cart and Checkout as separate cases. In pytest, `@pytest.mark.parametrize` provides the inputs. In JUnit, `@ParameterizedTest` declares the test and `@CsvSource` provides comma-separated inputs.

The pytest test asks for `driver` by name. The fixture opens the browser, passes it to the test with `yield` and quits it afterwards. Each test gets its own fixture unless you widen its scope, such as `session` for one copy per run.

For quick checks grouped with `@pytest.mark.smoke`, register `smoke` under `markers` in `pytest.ini`. In JUnit, use `@Tag("smoke")`.

## Why it helps

If only Cart fails, the runner reports that case separately from Checkout. Pytest shows the values involved in common comparisons when an `assert` fails. The test still closes its browser when a comparison fails.

## When not to use it

Avoid a browser that several tests share, such as a session-scoped pytest fixture or a `static` JUnit driver. One test can change the page another test reads. Give each case its own driver.

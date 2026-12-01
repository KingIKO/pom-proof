---
title: Page objects and LoadableComponent in Selenium
module: selenium
order: 4
level: extended
summary: Give a Selenium page object a way to open its page and check that it is ready to use.
minutes: 3
prerequisites: [framework-design/page-object-model]
outcomes:
  - Explain what `get`, `load` and `isLoaded` do in Java's `LoadableComponent`.
  - Tell a page readiness check apart from a test's business assertion.
useWhen:
  - You need several tests to open the same page and check that it loaded.
avoidWhen:
  - The page object would expose raw browser elements to its callers.
questionTopics: [selenium, framework-design]
examples:
  - title: Open the catalog if it is not loaded yet
    variants:
      - lang: java
        label: Selenium with JUnit
        code: |
          import static org.junit.jupiter.api.Assertions.assertEquals;

          import java.time.Duration;
          import org.junit.jupiter.api.Test;
          import org.openqa.selenium.By;
          import org.openqa.selenium.WebDriver;
          import org.openqa.selenium.chrome.ChromeDriver;
          import org.openqa.selenium.chrome.ChromeOptions;
          import org.openqa.selenium.support.ui.ExpectedConditions;
          import org.openqa.selenium.support.ui.LoadableComponent;
          import org.openqa.selenium.support.ui.WebDriverWait;

          class CatalogPage extends LoadableComponent<CatalogPage> {
            private final WebDriver driver;
            private final String url;
            private final By heading = By.id("catalog-heading");

            CatalogPage(WebDriver driver, String url) {
              this.driver = driver;
              this.url = url;
            }

            protected void load() {
              driver.get(url);
              new WebDriverWait(driver, Duration.ofSeconds(5)).until(
                  ExpectedConditions.presenceOfElementLocated(heading));
            }

            protected void isLoaded() {
              if (driver.findElements(heading).isEmpty()) {
                throw new AssertionError("Catalog heading is missing");
              }
            }

            String headingText() {
              return driver.findElement(heading).getText();
            }
          }

          class CatalogPageTest {
            @Test
            void showsCatalogHeading() {
              var options = new ChromeOptions().addArguments("--headless");
              var driver = new ChromeDriver(options);
              try {
                String url = System.getenv("CATALOG_URL");
                var catalog = new CatalogPage(driver, url).get();
                assertEquals("Catalog", catalog.headingText());
              } finally {
                driver.quit();
              }
            }
          }
sources:
  - { label: "Selenium: Page object models", url: "https://www.selenium.dev/documentation/test_practices/encouraged/page_object_models/", type: primary }
  - { label: "Selenium: Loadable component design", url: "https://www.selenium.dev/documentation/test_practices/design_strategies/", type: primary }
  - { label: "Selenium Java: LoadableComponent", url: "https://www.selenium.dev/selenium/docs/api/java/org/openqa/selenium/support/ui/LoadableComponent.html", type: primary }
---
## What it is

Selenium's Java `LoadableComponent` gives a page object a standard way to get its page ready. It separates opening the page from deciding whether the page loaded.

## How it works

Set `CATALOG_URL` to a test page with a heading named Catalog and the unique ID `catalog-heading`. The test calls `get()` on its page object.

| Method | Job |
| --- | --- |
| `get()` | Check whether the page is ready. If that check fails, load the page and check again. |
| `load()` | Open the catalog URL and wait for its marker. |
| `isLoaded()` | Throw an `Error` if the catalog marker is missing. |

Result: from a blank browser, `get()` opens the catalog. If the marker never appears, the test gets a timeout.

The example ends `load()` with a [condition-based wait](../selenium-waits/) for the marker. `load()` returns once the marker is present.

Keep that wait out of `isLoaded()`, which `get()` calls before it opens the page. In Java, `Error` and `Exception` are separate types. A timeout throws an exception, but `get()` only handles an `Error` from that first readiness check. The page would never open.

If clicking a catalog item opens a product page, Selenium's guide suggests returning that page object from the action. A repeated part, such as a product card, can have its own component object.

## Why it helps

If the wait in `load()` fails, its error names the marker, so you can tell which page failed to load. Tests can ask the page object for data such as its heading text without accessing the underlying browser element.

## When not to use it

Selenium's guide allows the page object to check that it loaded. Keep checks such as whether a discount was applied in the test.

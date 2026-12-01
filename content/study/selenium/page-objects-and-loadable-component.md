---
title: Load a page object in Selenium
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
        label: Selenium with Java
        code: |
          import org.openqa.selenium.By;
          import org.openqa.selenium.WebDriver;
          import org.openqa.selenium.support.ui.LoadableComponent;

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
sources:
  - { label: "Selenium: Page object models", url: "https://www.selenium.dev/documentation/test_practices/encouraged/page_object_models/", type: primary }
  - { label: "Selenium: Loadable component design", url: "https://www.selenium.dev/documentation/test_practices/design_strategies/", type: primary }
  - { label: "Selenium Java: LoadableComponent", url: "https://www.selenium.dev/selenium/docs/api/java/org/openqa/selenium/support/ui/LoadableComponent.html", type: primary }
---
## What it is

Selenium's Java `LoadableComponent` gives a page object a standard way to get its page ready. It separates opening the page from deciding whether the page loaded.

## How it works

The catalog example expects a heading with the unique ID `catalog-heading`. The test asks for the page by calling `get()` on its page object.

| Method | Job |
| --- | --- |
| `get()` | Check whether the page is ready. If that check fails, load the page and check again. |
| `load()` | Open the catalog URL. |
| `isLoaded()` | Throw an `Error` if the catalog marker is missing. |

Result: from a blank browser, `get()` opens the catalog. If the marker is still missing, the test gets an error instead of a page object it cannot use.

If clicking a catalog item opens a product page, Selenium's guide suggests returning that page object from the action. A repeated part, such as a product card, can have its own component object.

## Why it helps

The readiness check tells you which page failed to load. Tests can ask the page object for data such as its heading text without accessing the underlying browser element.

## When not to use it

Selenium's guide allows the page object to check that it loaded. Keep checks such as whether a discount was applied in the test. If the page loads its marker later, use a [condition-based wait](../selenium-waits/) in the readiness check. `get()` does not poll your marker for you.

---
title: Choose Selenium locators
module: selenium
order: 2
level: extended
summary: Use a stable ID or CSS selector first. Limit a lookup to the part of the page that owns the element.
minutes: 3
prerequisites: [automation-fundamentals/locator-strategy]
outcomes:
  - Pick a Selenium lookup based on the markup the page provides.
  - Find a repeated button inside the order that owns it.
  - Explain what makes a relative locator sensitive to layout changes.
useWhen:
  - You need to find one control among several that have the same label.
avoidWhen:
  - A selector would depend on a row's position even though the row has a stable identifier.
practiceTopics: [playwright]
questionTopics: [selenium, locators-waits]
examples:
  - title: Find Open inside order 42
    variants:
      - lang: java
        label: Selenium with Java
        code: |
          import org.openqa.selenium.By;
          import org.openqa.selenium.WebDriver;

          class OrderControls {
            static String openLabel(WebDriver driver) {
              var order = driver.findElement(By.id("order-42"));
              var button = order.findElement(By.cssSelector("[data-qa='open']"));
              return button.getText();
            }
          }
      - lang: python
        label: Selenium with Python
        code: |
          from selenium.webdriver.common.by import By

          def open_label(driver):
              order = driver.find_element(By.ID, "order-42")
              button = order.find_element(By.CSS_SELECTOR, "[data-qa='open']")
              return button.text
sources:
  - { label: "Selenium: Locator strategies", url: "https://www.selenium.dev/documentation/webdriver/elements/locators/", type: primary }
  - { label: "Selenium: Tips for working with locators", url: "https://www.selenium.dev/documentation/test_practices/encouraged/locators/", type: primary }
  - { label: "Selenium: Finding elements", url: "https://www.selenium.dev/documentation/webdriver/elements/finders/", type: primary }
  - { label: "W3C: XPath axes", url: "https://www.w3.org/TR/1999/REC-xpath-19991116/", type: primary }
---
## What it is

A locator tells Selenium which element to find. Java's `By` and Python's `By` name the rules the driver can use, such as matching an ID or a CSS selector.

| If the page provides | Use | Example |
| --- | --- | --- |
| A unique, predictable ID | An ID lookup, Selenium's first choice | `By.id("order-42")` |
| A stable attribute or class | A CSS selector, such as an attribute match | `[data-qa='open']` |
| Element text or a relationship up the element tree | XPath if a simpler lookup is unavailable | `//td[normalize-space()='42']/ancestor::tr//button` |

## How it works

Two orders each have an Open button. Find the row with the ID `order-42`, then look for the button inside that row. The example assumes the page is already open and the button has a `data-qa` attribute.

Result: the example reads `Open` from order 42 even if another order appears first. On its own, `findElement` returns the first match on the page, even if others match too.

The table's XPath finds the cell whose text is `42` after normalising spaces. It goes up to that cell's row, then finds a button inside the row. Inside an element, start an XPath with `.//`, because `//` searches the whole page.

The table shows three of Selenium's eight traditional locators. The others are class name, the name attribute, tag name, link text and partial link text. Relative locators find elements above, below, to the left of, to the right of or near another element.

## Why it helps

Limiting the search to the order row avoids matching a button on another order. If the page lacks stable attributes, ask the team to agree on one for the control.

## When not to use it

Avoid an absolute XPath that starts at the page root and depends on every level in between. A change to the surrounding markup can break it. A relative locator depends on where Selenium measures the elements on the page. Its match can change when the layout moves, so use it only when that position matters.

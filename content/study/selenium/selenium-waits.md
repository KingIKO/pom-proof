---
title: Selenium waits
module: selenium
order: 3
level: core
summary: Wait for the state your test needs. If the page replaces an element, look it up again inside the wait.
minutes: 3
prerequisites: [automation-fundamentals/waiting-and-synchronisation]
outcomes:
  - Tell what an implicit wait does and why it can interfere with an explicit wait.
  - Wait for the text of an element the page may replace.
useWhen:
  - The app may finish its work after the command returns.
avoidWhen:
  - If the driver already has a nonzero implicit wait, avoid adding an explicit wait.
mistakes:
  - mistake: Treat the presence of the status element as proof that Save finished.
    instead: If the next step needs a completed save, wait until the status reads `Saved`.
  - mistake: Keep the element reference from before clicking Save and read it during the wait.
    instead: If the page can replace the status, keep its locator. Find the status again on each poll.
practiceTopics: [selenium, test-code-review]
questionTopics: [locators-waits, selenium]
examples:
  - title: Check the current status after clicking Save
    variants:
      - lang: java
        label: Selenium with Java
        code: |
          import java.time.Duration;
          import org.openqa.selenium.By;
          import org.openqa.selenium.WebDriver;
          import org.openqa.selenium.support.ui.ExpectedConditions;
          import org.openqa.selenium.support.ui.WebDriverWait;

          class WaitForSave {
            static void waitForSaved(WebDriver driver) {
              By status = By.id("status");
              var wait = new WebDriverWait(driver, Duration.ofSeconds(5));
              wait.until(ExpectedConditions.textToBe(status, "Saved"));
            }
          }
      - lang: python
        label: Selenium with Python
        code: |
          from selenium.common.exceptions import StaleElementReferenceException
          from selenium.webdriver.common.by import By
          from selenium.webdriver.support.ui import WebDriverWait

          def wait_for_saved(driver):
              wait = WebDriverWait(
                  driver, 5, ignored_exceptions=(StaleElementReferenceException,)
              )
              wait.until(
                  lambda browser: browser.find_element(By.ID, "status").text
                  == "Saved"
              )
sources:
  - { label: "Selenium: Waiting strategies", url: "https://www.selenium.dev/documentation/webdriver/waits/", type: primary }
  - { label: "Selenium: Stale element errors", url: "https://www.selenium.dev/documentation/webdriver/troubleshooting/errors/", type: primary }
---
## What it is

An explicit wait checks one condition again and again. For example, wait for the status to say Saved after clicking Save. This repeated check is called polling. If the condition stays false until the time limit, Selenium raises a timeout error.

An implicit wait applies to every element lookup in the browser session. Its default is zero, so a lookup for a missing element fails immediately. An implicit wait helps find an element, but finding it does not tell you whether it shows the result you want.

## How it works

1. Leave the implicit wait at zero.
2. Click Save once.
3. Use `WebDriverWait` to check whether the status text equals Saved.
4. Look up the current element inside each check. Keep its locator, which tells Selenium how to find it. If the page replaces the element, the old reference becomes stale, so Selenium can no longer read it.

The page can also replace the element between the lookup and the text read. The examples let the wait try the lookup again after that stale element error.

Selenium also has ready-made conditions, such as an element being visible or clickable. A fluent wait is an explicit wait you customise. You can set its polling interval, time limit, timeout message and the errors it ignores.

## Why it helps

The test can move on as soon as it observes Saved. If the app never shows that result, the wait fails instead of passing because a status element happens to exist.

## When not to use it

Never use a fixed pause, such as `Thread.sleep` in Java or `time.sleep` in Python. It wastes time when the app is ready sooner and still fails when the app takes longer.

Do not mix implicit and explicit waits. If the condition looks up a missing element, each check can spend time in the implicit wait. Selenium warns that the total wait can then be unpredictable.

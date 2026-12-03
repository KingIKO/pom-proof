---
title: WebDriver Classic and BiDi
module: selenium
order: 1
level: core
summary: Classic sends commands and gets replies. BiDi also lets the browser send events as they happen.
minutes: 3
prerequisites: [automation-fundamentals/waiting-and-synchronisation]
outcomes:
  - Explain when a browser event tells you something a command reply cannot.
  - Request a BiDi connection when starting a Selenium session.
useWhen:
  - You need evidence from the browser console or from a network request.
avoidWhen:
  - A standard browser command and a check of the page give you all the evidence you need.
habits:
  - habit: "Treating BiDi as a setting you can switch on mid-session."
    ask: "What does this session need to support before I start it?"
    why: "BiDi lets a test listen for browser events. In Selenium, set the BiDi option before creating the driver so the startup request includes it."
questionTopics: [selenium]
examples:
  - title: Receive a browser console message
    variants:
      - lang: java
        label: Selenium with Java
        code: |
          import java.util.concurrent.CompletableFuture;
          import java.util.concurrent.TimeUnit;
          import org.openqa.selenium.By;
          import org.openqa.selenium.bidi.log.ConsoleLogEntry;
          import org.openqa.selenium.chrome.ChromeDriver;
          import org.openqa.selenium.chrome.ChromeOptions;

          class BidiSession {
            public static void main(String[] args) throws Exception {
              var options = new ChromeOptions();
              options.addArguments("--headless");
              options.setCapability("webSocketUrl", true);

              var driver = new ChromeDriver(options);
              try {
                var message = new CompletableFuture<ConsoleLogEntry>();
                driver.script().addConsoleMessageHandler(message::complete);
                driver.get("data:text/html,<button onclick=\""
                    + "console.log('Preview failed')\">Preview</button>");
                driver.findElement(By.tagName("button")).click();
                // Prints Preview failed
                System.out.println(message.get(5, TimeUnit.SECONDS).getText());
              } finally {
                driver.quit();
              }
            }
          }
      - lang: python
        label: Selenium with Python
        code: |
          from selenium import webdriver
          from selenium.webdriver.common.by import By
          from selenium.webdriver.support.ui import WebDriverWait

          options = webdriver.ChromeOptions()
          options.add_argument("--headless")
          options.enable_bidi = True

          with webdriver.Chrome(options=options) as driver:
              messages = []
              driver.script.add_console_message_handler(messages.append)
              driver.get("data:text/html,<button onclick=\""
                         "console.log('Preview failed')\">Preview</button>")
              driver.find_element(By.TAG_NAME, "button").click()
              WebDriverWait(driver, 5).until(lambda _: messages)
              # Prints Preview failed
              print(messages[0].text)
sources:
  - { label: "Selenium: WebDriver BiDi", url: "https://www.selenium.dev/documentation/webdriver/bidi/", type: primary }
  - { label: "Selenium: WebDriver BiDi logging", url: "https://www.selenium.dev/documentation/webdriver/bidi/logging/", type: primary }
  - { label: "W3C: WebDriver BiDi Editor’s Draft", url: "https://w3c.github.io/webdriver-bidi/", type: primary }
  - { label: "Mozilla: Deprecating CDP support in Firefox", url: "https://fxdx.dev/deprecating-cdp-support-in-firefox-embracing-the-future-with-webdriver-bidi/", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - The W3C specification is an Editor’s Draft. Selenium says it is moving its implementation from Classic towards BiDi.
    - Mozilla announced in May 2024 that Firefox would stop enabling CDP by default from version 129.
---
## What it is

A protocol sets the rules for how programs send messages. WebDriver Classic replies to commands. WebDriver BiDi also lets the browser send events, such as console messages, as they happen.

## How it works

| Topic | Classic | BiDi |
| --- | --- | --- |
| Sends first | The test sends a command. | The test sends commands. Browser events need no new command. |
| Link | One HTTP request and reply per command | A WebSocket stays open for messages both ways. |
| Use | Click and check the page. | Watch logs or network events. Control matching requests. |

When starting the browser session, request the `webSocketUrl` capability, a setting the driver receives at startup. In Python, the `enable_bidi` option sets it for you. A session that accepts the request returns the address of its WebSocket.

Suppose a checkout preview fails to display. Subscribe to console messages before opening the preview. A subscription asks the browser to send events of a chosen kind. Keep the check that the preview appears, and use the console messages to investigate if it fails. The examples add a handler, which is code that receives each message, then wait for the first one.

## Why it helps

A reply to a click tells you how that command ended. With BiDi, your test can also hear about a request the page starts after the click. Selenium calls pausing and controlling a matching request network interception.

## When not to use it

If the test only needs to click a button and read the page, Classic can do that. For new cross-browser event code, Selenium points to BiDi. It describes its support for Chrome DevTools Protocol (CDP), the protocol for Chrome’s developer tools, as temporary until BiDi has been implemented.

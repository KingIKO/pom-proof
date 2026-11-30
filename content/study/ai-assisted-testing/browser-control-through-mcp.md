---
title: Browser control through MCP
module: ai-assisted-testing
order: 2
level: extended
summary: Playwright MCP lets an agent drive a browser from text descriptions of page controls. The separate Playwright CLI saves those descriptions to files.
minutes: 2
prerequisites: [playwright/locators-and-auto-waiting]
outcomes:
  - Explain how an agent uses a snapshot to choose its next browser action.
  - Choose between Playwright MCP and the Playwright agent CLI for a task.
useWhen:
  - You want to explore an unfamiliar screen or gather steps for a bug report.
avoidWhen:
  - You need a repeatable check with a fixed expected result.
questionTopics: [ai-testing]
sources:
  - { label: "Playwright: MCP introduction", url: "https://playwright.dev/mcp/introduction", type: primary }
  - { label: "Microsoft: Playwright MCP", url: "https://github.com/microsoft/playwright-mcp", type: primary }
  - { label: "Playwright: ARIA snapshots", url: "https://playwright.dev/docs/aria-snapshots", type: primary }
  - { label: "Playwright: Agent CLI introduction", url: "https://playwright.dev/agent-cli/introduction", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - Playwright documents both MCP and a separate command-line tool for coding agents. Both use accessibility snapshots.
---
## What it is

The Model Context Protocol, or MCP, gives an AI client a standard way to call tools. The Playwright MCP server provides tools to navigate a real browser and interact with its pages. It describes the page to the model through an accessibility snapshot, a structured text view of controls and their names. Screenshots are available separately. Reading the snapshot does not require a model that can interpret images.

## How it works

A snapshot describes the page's accessibility tree, which groups elements by roles such as heading, button or link. An accessible name is what identifies an element to assistive tools such as screen readers. Playwright MCP also returns references, short identifiers the model can pass to the next tool call.

Say a report claims the language filter disappears on page two of a catalog. Ask the agent to record the selected filter and results from the first page. It can use the reference for a button named Next, then look at the new snapshot. Ask for both page states so a tester can repeat the steps.

## Why it helps

A named control gives the agent something to act on without guessing where it is on screen. Playwright recommends its MCP server for loops such as exploring an app, where the agent repeatedly inspects the page before choosing an action.

Playwright recommends its CLI, or command-line interface, for coding agents. It writes snapshots to files and returns a reference to the file. The agent can read the file as needed. Playwright describes this as using fewer tokens, the pieces of text a model processes. Both tools can keep a browser open between calls.

## When not to use it

If a tester confirms the filter bug, write a regression test with fixed steps and an explicit check for the chosen language. Keep the exploratory session as evidence for the test.

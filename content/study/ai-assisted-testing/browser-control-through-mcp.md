---
title: Browser control through MCP
module: ai-assisted-testing
order: 2
level: extended
summary: Playwright MCP lets an agent drive a browser from text descriptions of page controls. Playwright's separate CLI is designed to use fewer tokens.
minutes: 3
prerequisites: [playwright/locators-and-auto-waiting]
outcomes:
  - Explain how an agent uses a snapshot to choose its next browser action.
  - Choose between Playwright MCP and the Playwright agent CLI for a task.
useWhen:
  - You want to explore an unfamiliar screen or gather steps for a bug report.
avoidWhen:
  - You need a repeatable check with a fixed expected result.
questionTopics: [ai-testing]
examples:
  - title: The language filter across two pages
    variants:
      - lang: yaml
        label: Playwright MCP snapshot
        code: |
          # Page 1: click Next (e7).
          - combobox "Language" [ref=e4]:
              - option "All"
              - option "Spanish" [selected]
          - button "Next" [ref=e7]
          ---
          # Page 2: the filter reset.
          - combobox "Language" [ref=f1e4]:
              - option "All" [selected]
              - option "Spanish"
          - button "Next" [ref=f1e7]
sources:
  - { label: "Playwright: MCP introduction", url: "https://playwright.dev/mcp/introduction", type: primary }
  - { label: "Microsoft: Playwright MCP", url: "https://github.com/microsoft/playwright-mcp", type: primary }
  - { label: "Playwright: ARIA snapshots", url: "https://playwright.dev/docs/aria-snapshots", type: primary }
  - { label: "Playwright: Agent CLI introduction", url: "https://playwright.dev/agent-cli/introduction", type: primary }
  - { label: "Playwright: Agent CLI v0.1.0 release", url: "https://github.com/microsoft/playwright-cli/releases/tag/v0.1.0", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - Playwright released a separate command-line tool for coding agents in 2026. Its short output and on-demand skills help limit token use.
---
## What it is

The Model Context Protocol, or MCP, gives an AI client a standard way to call tools. Playwright MCP opens and interacts with pages in a real browser. It returns an accessibility snapshot, a text view of controls and their names. A model can read it without interpreting images. It can request screenshots separately.

## How it works

A snapshot describes the accessibility tree. It shows roles, such as button, and names a screen reader can announce. Playwright MCP adds references, short identifiers the model can use in its next tool call.

Say a report claims a catalog forgets its language filter. Record the selected filter and results on page one. Click Next using its reference and take a fresh snapshot. Spanish is selected before the click and All is selected after it.

The example shows both snapshots. Report both states so someone else can repeat the check.

## Why it helps

A named control lets the agent act without guessing where it is on screen. Playwright also offers a CLI, or command-line interface, that an agent runs as shell commands. Playwright compares the tools by token use. Tokens are pieces of text a model processes.

- Playwright recommends MCP for exploration, where the agent looks at the page before choosing an action. Tool descriptions and snapshots can use more tokens.
- Playwright recommends the CLI for coding agents in large codebases. Short output can use fewer tokens, and so can skills, saved instructions that load on demand.

Both can keep a browser open between calls. Either can return a link to a snapshot file. Playwright's comparison gives no speed measurements.

## When not to use it

If a tester confirms the filter bug, write a regression test with fixed steps and an explicit check for the chosen language. Keep the exploratory session as evidence for the test.

---
title: Workflows, agents and guardrails
module: ai-assisted-testing
order: 5
level: extended
summary: Use a workflow for steps you can write down in advance. Give a model control of the next step only when the task needs it.
minutes: 3
prerequisites: [ai-assisted-testing/ai-test-agents]
outcomes:
  - Choose a workflow or an agent for a given test task and explain why.
  - Set limits on what the model may do and when it must stop.
  - Explain why bigger inputs and extra model calls can raise cost.
useWhen:
  - You are deciding how much of a test process to delegate to a model.
avoidWhen:
  - A plain script can do the whole job from known rules.
questionTopics: [ai-testing]
examples:
  - title: Permission rules for the repair agent in Claude Code
    variants:
      - lang: json
        label: .claude/settings.json
        code: |
          {
            "permissions": {
              "ask": ["Edit(/tests/shared/**)"],
              "deny": [
                "Edit(/.github/**)",
                "Read(/.env)"
              ]
            }
          }
sources:
  - { label: "Anthropic: Building effective agents", url: "https://www.anthropic.com/research/building-effective-agents", type: primary }
  - { label: "OWASP: Excessive agency", url: "https://genai.owasp.org/llm2026/llm032026-excessive-agency/", type: primary }
  - { label: "OWASP: Unbounded consumption", url: "https://genai.owasp.org/llm2026/llm062026-unbounded-consumption/", type: primary }
  - { label: "Claude Code: Permissions", url: "https://code.claude.com/docs/en/permissions", type: primary }
  - { label: "Claude Code: Cost and token usage", url: "https://code.claude.com/docs/en/costs", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - OWASP's 2026 list asks for step limits and a cost ceiling on each agent run.
    - Anthropic's article dates from December 2024, and a note on it says much of the tooling has changed.
---
## What it is

Teams use the word agent in different ways. In Anthropic's terms, a workflow follows steps set by code and may call a model along the way. An agent lets the model choose its next step from what its tools return. Here, a guardrail is a limit that code or permissions enforce outside the model.

## How it works

| Task | Who picks the next step? |
| --- | --- |
| Workflow: test a known ticket | Code sets the steps. |
| Agent: investigate a new failure | The model follows the clues. |

For the ticket, code reads it, calls a model once to draft a test, checks the draft, runs it and reports. To investigate a failure, the model chooses what to read first: the test, its log or the browser trace, a record of the run. What it learns can change what it does next.

OWASP gives three reasons an agent can do too much:

- Too much functionality: let the agent read logs and edit tests. Leave out the deploy tool.
- Too much permission: use a test account that cannot read secrets.
- Too much autonomy: ask a person to approve edits to shared test files.

Set the maximum number of attempts in code. Claude Code checks deny rules first, then ask rules, then allow rules. In the example, its file tools ask before shared test edits, deny edits to `.github` files and deny reads of `.env`.

An allowed script with filesystem access can still open those files. Use a sandbox, an isolated environment, to enforce file access. Test what is allowed, blocked or sent for approval.

## Why it helps

The ticket workflow takes the same steps even when the draft varies. The repair agent can follow different clues, but one bad guess can throw off later steps.

Tokens are pieces of text a model processes, and using more of them costs more. Each repair attempt can add calls, and long logs can add tokens to each call. Claude Code's guide shows how returning only error lines from a 10,000-line log can cut tens of thousands of tokens to hundreds. Use a request quota to cap usage too.

## When not to use it

Use a plain script if you only need to run a known suite and report its results. In an interview, explain which decision you gave the model, what you kept in code, and how you checked the limits.

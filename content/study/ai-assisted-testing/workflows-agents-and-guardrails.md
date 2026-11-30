---
title: Workflows, agents and guardrails
module: ai-assisted-testing
order: 6
level: extended
summary: Use a workflow for steps you can write down in advance. Give a model control of the next step only when the task needs it.
minutes: 2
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
diagrams:
  - id: workflow-or-agent
    type: matrix
    kind: answers
    title: Ticket workflow and repair agent
    note: These answers apply to the examples here. Another repair attempt can add a model call and cost.
    columns: [Model picks next step?, Extra model calls possible?]
    entries:
      - { head: Workflow, cells: ['No', 'No'] }
      - { head: Agent, cells: ['Yes', 'Yes'] }
sources:
  - { label: "Anthropic: Building effective agents", url: "https://www.anthropic.com/research/building-effective-agents", type: primary }
  - { label: "OWASP: Excessive agency", url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/", type: primary }
  - { label: "OWASP: Unbounded consumption", url: "https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/", type: primary }
  - { label: "Claude Code: Permissions", url: "https://code.claude.com/docs/en/permissions", type: primary }
  - { label: "Claude Code: Cost and token usage", url: "https://code.claude.com/docs/en/costs", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - Claude Code checks deny rules before ask and allow rules.
---
## What it is

In a workflow, code decides the path and may call a model at a specific step. In an agent, the model chooses what to do next based on what its tools return. A guardrail is a rule that code or permissions enforce outside the model.

## How it works

For a known ticket process, write a workflow that reads the ticket, calls a model once to draft a test, runs that test and reports. For an unfamiliar failure, an agent can choose between reading the browser trace, the log and the test before trying a repair. The result of each attempt can change its next step.

```diagram
workflow-or-agent
```

Give each tool only the permissions it needs. For example, let the repair agent read test logs but require a person to approve changes to shared test files. Set a maximum number of attempts in code. Try the agent in a sandbox, an isolated test environment, and check that the approval and stopping rules work.

## Why it helps

The fixed path makes the ticket process predictable even if the text drafted by the model varies. The repair agent can investigate different causes, but a bad guess can send later steps in the wrong direction.

Tokens are the units of text a model processes. Long logs and more calls may use more tokens. Send only the relevant part of a log and cap usage, for example with a quota on model requests.

## When not to use it

Use a plain script if you only need to run a known suite and report its results. In an interview, explain which decision you gave the model, what you kept in code, and how you checked the limits.

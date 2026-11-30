---
title: Agent instructions and skills
module: ai-assisted-testing
order: 5
level: extended
summary: Give an agent short project rules and load longer procedures when needed. Use checks outside the model for rules it must follow.
minutes: 2
prerequisites: [ai-assisted-testing/ai-test-agents]
outcomes:
  - Tell an instruction file, a skill and an agent definition apart.
  - Write a project rule that someone can verify in a test change.
  - Choose a control that can block a forbidden action.
useWhen:
  - Your team keeps making the same corrections to tests drafted by an agent.
avoidWhen:
  - You need to prevent an action and the only safeguard is an instruction.
questionTopics: [ai-testing]
sources:
  - { label: "Claude Code: Instructions and memory", url: "https://code.claude.com/docs/en/memory", type: primary }
  - { label: "Claude Code: Subagents", url: "https://code.claude.com/docs/en/sub-agents", type: primary }
  - { label: "Claude Code: Skills", url: "https://code.claude.com/docs/en/skills", type: primary }
  - { label: "Claude Code: Hooks", url: "https://code.claude.com/docs/en/hooks-guide", type: primary }
  - { label: "AGENTS.md: Open instruction file format", url: "https://agents.md/", type: primary }
  - { label: "GitHub: Push protection", url: "https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - By default, Claude Code reads `AGENTS.md` only if there is no `CLAUDE.md` in the working directory or above it.
---
## What it is

An instruction file gives a coding agent standing directions, such as how this project names tests. Claude Code loads `CLAUDE.md` into the information the model sees. `AGENTS.md` is an open format for giving project instructions to coding agents that support it. Loading a rule gives the model guidance without making the rule compulsory.

## How it works

A skill packages a procedure, such as how to review a failing checkout test. In a regular Claude Code session, the description helps Claude choose a skill. The body loads when the skill runs. A subagent with a preloaded skill receives its body at startup instead.

An agent definition sets the instructions and tools for a role. Claude Code supplies built-in subagents and lets you define one for your project. A subagent works with its own set of messages and can have different tool permissions.

## Why it helps

Put a checkable rule in the instruction file: "In new checkout tests, find buttons by role and name." A role locator finds a control by what it is, such as a button, and by its name. Keep the checkout review steps in a skill, so unrelated tasks do not need to load them.

## When not to use it

If a rule must hold, enforce it outside the model. A hook is a check the tool runs at a defined event, such as before an edit. Use a hook that checks the proposed locator and blocks a noncompliant edit. Keep credentials out of test code, and use GitHub push protection to block detected secrets on covered pushes. Its coverage and bypass rules still matter.

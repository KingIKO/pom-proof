---
title: Agent instructions and skills
module: ai-assisted-testing
order: 4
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
  - { label: "GitHub: Push protection", url: "https://docs.github.com/en/code-security/concepts/secret-security/push-protection", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - Claude Code added direct `AGENTS.md` support in version 2.1.277. By default, it skips `AGENTS.md` if a project or local Claude instruction file is in or above the working directory.
---
## What it is

An instruction file gives a coding agent rules you would otherwise repeat in each prompt. Claude Code normally reads `CLAUDE.md` at the start of each session. `AGENTS.md` is an open format for project instructions that other coding agents can support too. The model sees the rules, but it can still break them.

## How it works

Keep each rule short and checkable. The project's `CLAUDE.md` might say:

```md
- Run `npx playwright test checkout`.
- Find buttons by role and name.
- Keep credentials out of tests.
- Add results to tickets. Keep the existing text.
```

A skill holds a procedure, such as reviewing a failed checkout test. Call it by name or let Claude choose it from its description. The full instructions load when the skill runs, unless a subagent preloads them.

An agent definition sets a role's instructions and tools. Claude Code has built-in subagents, which work with their own messages and tools. Its docs suggest making your own when you repeat the same instructions for a role.

For a reviewer with no edit tool, create `test-reviewer.md` in the project's `.claude/agents/` directory. Start with this front matter, the settings at the top of the file:

```yaml
---
name: test-reviewer
description: Reviews changed tests.
tools: Read, Grep, Glob
---
```

Below those settings, give the reviewer its instruction:

> List each locator not based on a role.

## Why it helps

A role locator can find a control by what it is and what it's called, such as the Pay button. A reviewer can check that rule in the code changes. Keep the longer review steps in a skill so unrelated tasks don't load them.

## When not to use it

If a rule must hold, enforce it outside the model. A hook runs a command at a set point, such as before an edit. It can block an edit that adds an XPath locator, which uses a query to find elements in a page. Claude Code warns that shell commands can still change the file. Check the final code changes too.

GitHub push protection can block a push when it detects a secret. By default, anyone with repository write access can bypass that block by giving a reason.

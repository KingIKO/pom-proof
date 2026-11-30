---
title: Testing LLM features
module: ai-assisted-testing
order: 4
level: extended
summary: When the model is part of the product, run the same tasks more than once. Grade the result and check what the system actually did.
minutes: 2
prerequisites: [accessibility-performance-security/security-testing-basics]
outcomes:
  - Explain the difference between using AI in testing and testing an AI feature.
  - Design a repeated evaluation with a dataset and a clear passing rule.
  - Check the final result separately from the model's report of what happened.
useWhen:
  - A product answer or action depends on a language model.
avoidWhen:
  - Several answers would be correct but your check allows only one wording.
questionTopics: [ai-testing]
sources:
  - { label: "Anthropic: Evaluations for AI agents", url: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents", type: primary }
  - { label: "OpenAI: Evaluate agent workflows", url: "https://developers.openai.com/api/docs/guides/agent-evals", type: primary }
  - { label: "OWASP: Top 10 for LLM applications", url: "https://genai.owasp.org/llm-top-10/", type: primary }
  - { label: "NIST: AI Risk Management Framework core", url: "https://airc.nist.gov/airmf-resources/airmf/5-sec-core/", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - Anthropic's 2026 guide covers repeated trials and grading of both the final state and the record of actions taken.
---
## What it is

Using AI to test means asking a model to help with work such as drafting cases. Testing AI means checking a feature whose behaviour depends on a large language model, or LLM. The same input can produce different answers or actions. An evaluation, or eval, measures whether those results meet your criteria across runs.

## How it works

1. Build a dataset, a collection of tasks and their success criteria. For a booking assistant, ask it to reserve a specific slot for a fictional customer.
2. Run each task several times. Each run is a trial. Start each trial with the same clean test data.
3. Grade the outcome, the final state the trial leaves behind. Code can check whether exactly one booking exists for the right customer and slot. Use a model grader for judgements such as clarity, and compare its scores with human reviews.
4. Set a threshold, the minimum result you will accept. For example, require at least nine successful trials out of ten for this booking case. Keep separate rules for critical failures, such as any disclosure of another customer's data.

## Why it helps

An assistant can claim it booked a slot when no booking exists. The outcome check catches that. A trace, the record of actions during one trial, helps you find where it went wrong. For example, check whether it called the booking tool and whether that call returned an error.

Include cases for OWASP risks such as prompt injection, where untrusted input changes the model's behaviour, and excessive agency, where it can do too much. NIST recommends involving assessors who were not front-line developers, independent assessors, or both.

## When not to use it

Avoid an exact wording check when several replies convey the right answer. Keep exact checks for fixed rules, such as the booking count. A good average score cannot excuse a critical failure.

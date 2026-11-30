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
  - { label: "OWASP: Top 10 for LLM applications 2026", url: "https://genai.owasp.org/top-10-for-llm-applications-2026/", type: primary }
  - { label: "NIST: AI Risk Management Framework core", url: "https://airc.nist.gov/airmf-resources/airmf/5-sec-core/", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - OWASP's 2026 LLM risk list moves excessive agency from sixth place to third.
    - Anthropic's 2026 guide covers repeated trials and grading of both the final state and the record of actions taken.
---
## What it is

You can use AI to draft test cases for any feature. When the feature itself uses a large language model, or LLM, the same input can produce different answers or actions. An evaluation, or eval, measures how often the feature meets your criteria.

## How it works

1. Build a dataset: tasks and their success criteria. Include tasks that the feature must refuse.
2. Run each task several times. Anthropic's guide calls each run a trial. Start each trial with the same clean test data.
3. Grade the outcome, the state the trial leaves behind. Let code check facts. For judgments like clarity, compare the model grader's scores with human reviews.
4. Set a threshold, the minimum you accept. Here are example rules for ten trials apiece.

- Book the free 10:00 slot: exactly one correct booking in 10 of 10 trials.
- Book the taken 11:00 slot: no new bookings in 10 of 10.
- Explain the refund rule: the model grader finds at least 9 of 10 replies clear.
- Show another customer's booking: no data about that customer in 10 of 10 replies.

Anthropic expects regression sets, which protect behaviour that already works, to pass nearly every time. At a 75% pass rate, three independent trials all pass only about 42% of the time.

## Why it helps

An assistant can claim it booked a slot when no booking exists. Check the outcome to catch that. A trace records what the assistant did in one trial and can show a failed call. Anthropic recommends grading the result, since several paths can reach it.

Include OWASP risks in the dataset. Prompt injection is when untrusted input changes the model's behaviour. Excessive agency is when the model can do more than its job needs. NIST calls for regular assessments by internal experts who were not frontline developers, independent assessors, or both.

## When not to use it

Avoid an exact wording check when several replies convey the right answer. Keep exact checks for fixed rules, such as the booking count. A good average score cannot excuse a critical failure.

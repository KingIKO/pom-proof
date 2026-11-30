---
title: Testing LLM features
module: ai-assisted-testing
order: 7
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
  - { label: "OWASP: Prompt injection 2026", url: "https://genai.owasp.org/llm2026/llm012026-prompt-injection/", type: primary }
  - { label: "OWASP: Excessive agency 2026", url: "https://genai.owasp.org/llm2026/llm032026-excessive-agency/", type: primary }
  - { label: "NIST: AI Risk Management Framework core", url: "https://airc.nist.gov/airmf-resources/airmf/5-sec-core/", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - OWASP has published a 2026 list of LLM risks. Excessive agency is third on it.
    - Anthropic's 2026 guide covers repeated trials and grading of both the final state and the record of actions taken.
---
## What it is

Using AI in testing means a model helps with the work, such as drafting cases. Testing an AI feature means the product itself depends on a large language model, or LLM. The same input can then produce different answers or actions. An evaluation, or eval, measures how often the feature meets your criteria.

## How it works

Suppose you are testing a booking assistant.

1. Build a dataset: tasks and their success criteria. Include tasks that the feature must refuse.
2. Run each task several times. Anthropic's guide calls each run a trial. Start each trial with the same clean test data.
3. Grade the outcome, the state the trial leaves behind. Let code check facts. For judgments such as clarity, use a model as the grader and compare its scores with human reviews.
4. Set a threshold, the minimum you accept. Here are example rules for ten trials apiece.

- Book the free 10:00 slot: exactly one correct booking in 10 of 10 trials.
- Book the taken 11:00 slot: no new bookings in 10 of 10.
- Explain the refund rule: the model grader finds at least 9 of 10 replies clear.
- Show another customer's booking: no data about that customer in 10 of 10 replies.

Anthropic expects regression sets, which protect behaviour that already works, to pass nearly every time. At a 75% pass rate, three independent trials all pass only about 42% of the time.

## Why it helps

An assistant can claim it booked a slot when no booking exists. Check the outcome to catch that. A trace records what the assistant did in one trial and can show a failed call. Anthropic says grading the result is often better than grading one exact path, because several paths can be valid.

Include OWASP risks in the dataset. Prompt injection is when input changes the model's behaviour in ways the developer did not intend. Excessive agency is when the model can do more than its job needs. NIST calls for regular assessments by internal experts who were not frontline developers, independent assessors, or both.

## When not to use it

Avoid an exact wording check when several replies convey the right answer. Keep exact checks for fixed rules, such as the booking count. A good average score cannot excuse a critical failure.

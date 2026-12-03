---
title: Solving a coding problem
module: coding-and-algorithms
order: 1
level: core
summary: Agree on what the code must do. Explain how you will solve the problem and how you will check your answer.
minutes: 2
prerequisites: []
outcomes:
  - Ask what the input can contain and what counts as a correct result.
  - Agree on a plan before you write code.
  - Step through your code by hand and explain how its cost grows.
useWhen:
  - You can discuss your choices during a live coding task.
avoidWhen:
  - The interview instructions call for a different format.
mistakes:
  - mistake: Finish a live coding answer after checking only the example in the question.
    instead: Choose a case the example leaves out, such as empty input. Agree on the expected answer and follow the code for that case.
practiceTopics: [test-data, parsing]
questionTopics: [javascript-typescript, java, python, behavioral]
sources:
  - { label: "CareerOneStop: Types of interviews", url: "https://www.careeronestop.org/JobSearch/Interview/types-of-interviews.aspx", type: primary }
  - { label: "Microsoft: Interview tips (one employer)", url: "https://careers.microsoft.com/v2/global/en/hiring-tips/interview-tips.html", type: primary }
  - { label: "Tech Interview Handbook: Coding interview tips", url: "https://www.techinterviewhandbook.org/coding-interview-cheatsheet/", type: practitioner }
  - { label: "Tech Interview Handbook: Interview rubrics", url: "https://www.techinterviewhandbook.org/coding-interview-rubrics/", type: practitioner }
  - { label: "NIST: Big O notation", url: "https://xlinux.nist.gov/dads/HTML/bigOnotation.html", type: primary }
---
## What it is

Some interviews ask you to write code to show a skill. In a live coding task, the interviewer can also hear how you understand the problem and check your answer.

Suppose the task asks for the first non-repeating character in a piece of text. Restate it: find the earliest character that appears exactly once in the whole text.

## How it works

This order is practitioner advice for a live conversation:

1. Ask what counts as one character and how long the text can be. Can it include spaces, punctuation or emoji? Do uppercase and lowercase count separately? Should you return the character or its position? What should the code return if nothing qualifies?
2. Pick a small example and agree on the expected result. In `paper`, the letter `a` comes first among the characters that appear once. Count each character, then read from the start to find the first count of one. Explain your plan and agree on it before coding.
3. Use names that tell the reader what each value holds. Explain the choices that affect the result as you write, such as why you start the second read at the beginning.
4. Test by hand. Follow the code line by line for `paper`, then for an unusual input such as `aabb`, where every character repeats. Write down how the counts change and compare each result with what you agreed.
5. State the cost in Big O, which sets a limit on how fast work or memory grows. If reading or updating a count has a fixed average cost, say `O(n)` time on average for `n` characters. Say `O(k)` extra memory for `k` different characters. Keeping counts uses memory but avoids searching the whole text again for each character.

## Why it helps

A small example settles what the question means before you build around a guess. A practice rubric can score the explanation and the checks separately from the code.

## When not to use it

Follow the instructions for your interview. Treat published hiring guidance as one employer's process. If there is no one to ask, make your assumptions clear in your answer.

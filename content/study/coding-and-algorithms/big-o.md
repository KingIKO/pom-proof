---
title: Big O and how work grows
module: coding-and-algorithms
order: 3
level: core
summary: Big O puts an upper bound on how fast time or memory needs grow as the input gets larger.
minutes: 2
prerequisites: [coding-and-algorithms/counting-with-a-map]
outcomes:
  - Compare what doubling the input does to linear and quadratic work.
  - State the time and extra memory used by the counting solution.
  - Explain why two methods with the same Big O can take different times.
useWhen:
  - You want to compare how correct solutions handle much larger inputs.
avoidWhen:
  - You need an exact operation count or a measured running time.
questionTopics: [javascript-typescript, java, python]
sources:
  - { label: "NIST: Big O notation", url: "https://xlinux.nist.gov/dads/HTML/bigOnotation.html", type: primary }
---
## What it is

Big O describes how fast a solution's cost can grow as the input gets larger. It gives an upper bound, which means the cost stays within that growth rate times a fixed number after some input size. Big O drops constant factors, which are multipliers that stay the same as the input grows.

## How it works

Say what you count and which case you mean. For finding the first character that appears once, let `n` be the number of characters. If every character repeats, the nested scan compares each character against all `n` positions. That worst case takes `n × n` comparisons, so its time is `O(n²)`, called quadratic.

Two passes visit at most `2n` characters. Suppose the map takes constant time on average to read and write entries, meaning each read or write has a fixed average cost bound. Then the two-pass solution takes `O(n)` time on average. This is called linear time.

For a simple comparison, double the input from 10 to 20 characters. The growth example `n` goes from 10 to 20. The growth example `n²` goes from 100 to 400. These numbers show the doubling and quadrupling in the two formulas. They do not measure the running time of either solution.

## Why it helps

You can also describe the extra memory. The map stores one entry per distinct character, so it needs `O(k)` extra space for `k` distinct characters. If the alphabet is fixed, the number of different characters has a fixed ceiling. With that assumption, the map also has an `O(1)` extra space bound, meaning the bound does not grow with the input.

## When not to use it

Two methods with linear growth can do different amounts of work per item. Big O also allows a loose bound, so even linear work fits under a quadratic ceiling. Pick a bound that describes the growth closely, and say whether it describes the worst case or the average. To find which solution runs faster at the sizes you care about, measure both.

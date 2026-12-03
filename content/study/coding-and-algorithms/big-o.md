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
mistakes:
  - mistake: Call two full reads of the same text quadratic because there are two loops.
    instead: Add the work of loops that run one after another. Two full reads do `2n` visits, so their work grows at `O(n)`.
questionTopics: [java]
practiceTopics: [test-data]
sources:
  - { label: "NIST: Big O notation", url: "https://xlinux.nist.gov/dads/HTML/bigOnotation.html", type: primary }
---
## What it is

Take a text of 10 characters. Reading it twice takes up to 20 visits. Checking each character against all 10 takes 100 comparisons. In the table, `n` is the number of characters.

<div class="dg-scroll" role="group" aria-label="Work at each input size" tabindex="0">

| `n` | <span class="dg-word">Two</span> <span class="dg-word">passes</span> <span class="dg-word">(<code>2n</code>)</span> | <span class="dg-word">Nested</span> <span class="dg-word">scan</span> <span class="dg-word">(<code>n²</code>)</span> |
| ---: | ---: | ---: |
| <span class="dg-word">10</span> | <span class="dg-word">20</span> | <span class="dg-word">100</span> |
| <span class="dg-word">20</span> | <span class="dg-word">40</span> | <span class="dg-word">400</span> |
| <span class="dg-word">40</span> | <span class="dg-word">80</span> | <span class="dg-word">1,600</span> |

</div>

When the text doubles, two passes do twice the work. The nested scan's worst case does four times as much. Big O drops the `2` in `2n` because it multiplies the work by the same factor at every input size. These numbers show growth, not running time.

## How it works

Big O gives an upper bound. That means once the input is large enough, the work stays below the formula times some fixed number.

If every character repeats, the nested scan makes `n` times `n` comparisons. Its worst-case time is `O(n²)`, called quadratic. The two-pass map takes `O(n)` time on average if each map read or update takes constant time on average. That means each access has a fixed bound on its average cost. `O(n)` is called linear time.

## Why it helps

Big O also describes extra memory. Apart from any copy of the text, the nested scan keeps one count at a time. Its extra space is `O(1)`, a bound that does not grow with the input. The map spends memory to save time. It stores one entry per different character, or `O(k)` extra space for `k` different characters.

If the set of possible characters is fixed, `k` has a fixed limit. Under that assumption the map's own extra space is also `O(1)`. In Java, the examples copy the input, so that copy still grows with `n`.

## When not to use it

Two linear methods can do different amounts of work per item. Big O also allows a loose bound: linear work fits under a quadratic bound. Pick a bound that describes the growth closely. Say whether you mean the worst case or the average. To find which solution runs faster at the sizes you care about, measure both.

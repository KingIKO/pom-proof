---
title: Strict and loose equality in JavaScript
module: coding-and-algorithms
order: 7
level: extended
summary: Strict equality compares values without type conversion. Loose equality can convert a value for the comparison.
minutes: 3
prerequisites: []
outcomes:
  - Predict what each equality operator returns for a number and a string.
  - Give one loose comparison that converts a value and one that does not.
  - Choose a strict check when the type matters.
useWhen:
  - A page value or a response field needs to match your expectation exactly.
avoidWhen:
  - The value may correctly arrive as text or as a number.
questionTopics: [javascript-typescript]
examples:
  - title: Compare the same inputs both ways
    variants:
      - lang: ts
        label: TypeScript
        code: |
          // TypeScript rejects 5 == '5'.
          function compare(actual: unknown, expected: unknown) {
            return {
              loose: actual == expected,
              strict: actual === expected,
            };
          }

          console.log(compare(5, '5'));
          // {loose: true, strict: false}
          console.log(compare(5, 5));
          // {loose: true, strict: true}
          console.log(compare(null, undefined));
          // {loose: true, strict: false}
          console.log(compare(NaN, NaN));
          // {loose: false, strict: false}
          console.log(compare(0, ''));
          // {loose: true, strict: false}
sources:
  - { label: "ECMAScript: Rules for both equality operators", url: "https://tc39.es/ecma262/multipage/abstract-operations.html", type: primary }
  - { label: "MDN: Equality comparisons", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness", type: primary }
  - { label: "Playwright: Generic assertions", url: "https://playwright.dev/docs/api/class-genericassertions", type: primary }
---
## What it is

JavaScript's strict equality operator `===` compares two values without changing their types. A type tells you what kind of value you have, such as a number or a string. A string is a piece of text. The loose equality operator `==` can convert some types before comparing their values.

## How it works

Try the same two values with each operator:

<div class="dg-scroll" role="group" aria-label="Results of each comparison" tabindex="0">

| <span class="dg-word">Values</span> | <code class="dg-word">==</code> | <code class="dg-word">===</code> |
| --- | --- | --- |
| `5` and <span class="dg-word">`"5"`</span> | <span class="dg-word">true</span> | <span class="dg-word">false</span> |
| `5` and `5` | <span class="dg-word">true</span> | <span class="dg-word">true</span> |
| <code class="dg-word">null</code> and <code class="dg-word">undefined</code> | <span class="dg-word">true</span> | <span class="dg-word">false</span> |
| <code class="dg-word">NaN</code> and <code class="dg-word">NaN</code> | <span class="dg-word">false</span> | <span class="dg-word">false</span> |
| `0` and <span class="dg-word">`""`</span> | <span class="dg-word">true</span> | <span class="dg-word">false</span> |

</div>

Loose equality converts `"5"` to a number. Strict equality returns false because the types differ. When both types match, the operators use the same rule.

The values `null` and `undefined` both signal absence. Loose equality treats them as equal by a special rule without converting either one. `NaN`, the value for an invalid numeric result, compares unequal to itself with either operator.

## Why it helps

Suppose a response should return the number `5` for an item count. If it sends the string `"5"` instead, a strict comparison catches the wrong type. A loose comparison would pass and hide the change from the test.

In Playwright, `expect(count).toBe(5)` compares with `Object.is`, which does no type conversion. With either `==` or `===`, two objects are equal only if both values refer to the same object. Two separate objects can have identical fields and still compare unequal.

## When not to use it

If the task accepts numbers written as text, decide which text counts and convert it before comparing. In the table, loose equality treats the empty string as zero. That could hide a missing value.

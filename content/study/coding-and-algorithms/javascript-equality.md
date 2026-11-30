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
  - You expect every loose comparison to convert one of its inputs.
questionTopics: [javascript-typescript]
examples:
  - title: Compare the same inputs both ways
    variants:
      - lang: ts
        label: TypeScript
        code: |
          function compare(actual: unknown, expected: unknown) {
            return {
              loose: actual == expected,
              strict: actual === expected,
            };
          }

          console.log(compare(5, '5'));           // true, false
          console.log(compare(5, 5));             // true, true
          console.log(compare(null, undefined));  // true, false
          console.log(compare(NaN, NaN));         // false, false
          console.log(compare(0, ''));            // true, false
sources:
  - { label: "ECMAScript: Rules for both equality operators", url: "https://tc39.es/ecma262/multipage/abstract-operations.html", type: primary }
  - { label: "MDN: Equality comparisons", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness", type: primary }
---
## What it is

JavaScript's strict equality operator `===` compares two values without changing their types. A type tells you what kind of value you have, such as a number or a string. A string is a piece of text. The loose equality operator `==` can convert some types before comparing their values.

## How it works

For example, `5 == "5"` is true because JavaScript turns the string `"5"` into the number `5` for that comparison. The expression `5 === "5"` is false because the types differ. When the types already match, loose and strict equality use the same rule.

Some outcomes need no conversion. For example, `null == undefined` is true by a special rule for those two values, which both signal absence. Strict equality treats them as different types. `NaN`, the number value for an invalid numeric result, compares unequal to itself with either operator.

## Why it helps

Suppose a response should return the number `5` for an item count. If it sends the string `"5"` instead, a strict comparison catches the wrong type. A loose comparison would pass and hide the change from the test.

## When not to use it

If the task accepts numbers written as text, decide which text counts and convert it before comparing. Loose equality makes choices you may not want. For example, `0 == ""` is true because it treats the empty string as zero in that comparison.

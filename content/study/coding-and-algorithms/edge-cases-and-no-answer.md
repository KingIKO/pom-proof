---
title: Edge cases and the no-answer result
module: coding-and-algorithms
order: 4
level: extended
summary: Check inputs at the limits of the problem. Choose a no-answer value that a correct answer could never match.
minutes: 2
prerequisites: [coding-and-algorithms/solving-a-coding-problem]
outcomes:
  - Name the unusual inputs worth checking before you write the code.
  - Pick a marker that cannot be confused with a correct result.
  - Say what counts as a character when walking a string.
useWhen:
  - A function may finish without finding a match.
avoidWhen:
  - Your chosen marker could also come from the input.
questionTopics: [javascript-typescript, java, python]
sources:
  - { label: "MDN: String indexOf", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/indexOf", type: primary }
  - { label: "MDN: String charCodeAt", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/charCodeAt", type: primary }
  - { label: "MDN: Iterating a string", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator", type: primary }
  - { label: "Java: String", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html", type: primary }
---
## What it is

An edge case is an input at a limit of the problem, such as a piece of text with no characters. A sentinel is a special return value that can mean the search found nothing. Decide what each edge case should return before you write the code.

## How it works

For the first character that appears once, start with these cases:

- An empty string, `""`, has no answer. If the caller supplied no text at all, decide separately whether that is an error.
- One character, `z`, returns `z`. If every character repeats, as in `aabb`, there is no answer.
- Try text outside the allowed characters. For example, try `éaa` if the code expects only unaccented letters. Decide whether it should reject this input or support it.
- If punctuation counts, `a-a` returns `-`. A dash would make a poor sentinel because it could also be a correct result.

Use `null`, a value separate from text, if your function returns either a character or no answer. If the function returns a position instead, JavaScript's `indexOf` shows another option. This search method returns `-1` when it finds no match. Real positions start at zero.

## Why it helps

These cases check the rules your caller relies on. For example, a caller can compare the result with `null` without treating a dash as a failed search.

## When not to use it

Avoid assuming that one string position always holds a whole character. JavaScript and Java number their string positions in UTF-16 code units, which are pieces used to store text. The letter `𐐀` takes two such units. JavaScript's `for...of` loop walks by Unicode code point, a numbered value that can represent the whole letter. State which unit your answer uses.

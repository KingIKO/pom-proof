---
title: Edge cases and the no-answer result
module: coding-and-algorithms
order: 4
level: extended
summary: Check inputs at the limits of the problem. Choose a sentinel, a special return value that means the search found nothing.
minutes: 2
prerequisites: [coding-and-algorithms/solving-a-coding-problem]
outcomes:
  - Name the unusual inputs worth checking before you write the code.
  - Pick a sentinel that cannot be confused with a correct result.
  - Say what counts as a character when walking a string.
useWhen:
  - A function may finish without finding a match.
avoidWhen:
  - Your sentinel could also come from the input.
practiceTopics: [validation, parsing, reporting]
questionTopics: [javascript-typescript, java, python]
sources:
  - { label: "MDN: String indexOf", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/indexOf", type: primary }
  - { label: "MDN: String charCodeAt", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/charCodeAt", type: primary }
  - { label: "MDN: Iterating a string", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator", type: primary }
  - { label: "Java: String", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html", type: primary }
  - { label: "Python: Strings and built-in types", url: "https://docs.python.org/3/library/stdtypes.html", type: primary }
---
## What it is

An edge case is an input at a limit of the problem, such as a piece of text with no characters. Decide before coding which cases should return the sentinel and which should report an error.

## How it works

For the first character that appears once, start with these cases:

- An empty string, `""`, has no answer. If the caller supplied no text at all, decide separately whether that is an error.
- One character, `z`, returns `z`. If every character repeats, as in `aabb`, there is no answer.
- Try text outside the allowed characters. For example, try `éaa` if the code expects only unaccented letters. Decide whether it should reject this input or support it.
- If punctuation counts, `a-a` returns `-`. A dash would make a poor sentinel because it could also be a correct result.
- Agree on case and spaces. If case matters, `aA` returns the letter `a`. If it does not, there is no answer. If spaces count, `a a` returns the space.

When a search can return a character, use `null` as the sentinel, or `None` in Python. Neither is text, so a real answer can never match it. If the search returns a position, JavaScript's `indexOf` shows another option. This search method uses `-1` as its sentinel. Real positions start at zero.

## Why it helps

These cases check the rules your caller relies on. For example, a caller can compare the result with `null` without treating a dash as a failed search.

## When not to use it

Avoid assuming that one position in a string, or piece of text, holds a whole character. JavaScript and Java number those positions in UTF-16 code units, small pieces used to store text. The grinning face emoji (`U+1F600`) takes two such units but is one Unicode code point, a numbered value for a piece of text.

JavaScript's `for...of` loop and Java's `codePoints()` walk the text by code point. A Python string is a sequence of code points. One visible character can still use several code points. For example, the letter `e` followed by a separate accent mark looks like one letter but uses two code points. State which unit your answer uses.

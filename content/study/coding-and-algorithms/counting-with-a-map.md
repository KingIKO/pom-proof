---
title: Counting with a map
module: coding-and-algorithms
order: 2
level: core
summary: Store a count for each character. Read the text again to find the earliest character that appears once.
minutes: 4
prerequisites: [coding-and-algorithms/solving-a-coding-problem]
outcomes:
  - Write a nested scan and a version that stores the counts.
  - Explain why reading the original text again keeps its order.
  - Say what your language promises about the speed of a map lookup.
useWhen:
  - You need to find repeats, find the most common item or compare counts across two lists.
avoidWhen:
  - You are relying on every lookup to take constant time.
habits:
  - habit: "Relying on the order a count map happens to return."
    ask: "Where does the order I need come from?"
    why: "A count map tells you how often each key appeared. When the answer depends on input order, take it from the input, unless your map's documentation guarantees the order you need."
practiceTopics: [test-data, reporting]
questionTopics: [javascript-typescript, java, python]
examples:
  - title: Search again for each character
    variants:
      - lang: ts
        label: TypeScript
        code: |
          function firstByScanning(text: string): string | null {
            for (const candidate of text) {
              let count = 0;
              for (const item of text) {
                if (item === candidate) count++;
              }
              if (count === 1) return candidate;
            }
            return null;
          }
          // firstByScanning('paper') returns 'a'.
      - lang: python
        label: Python
        code: |
          def first_by_scanning(text: str) -> str | None:
              for candidate in text:
                  count = 0
                  for item in text:
                      if item == candidate:
                          count += 1
                  if count == 1:
                      return candidate
              return None
          # first_by_scanning("paper") returns "a".
      - lang: java
        label: Java
        code: |
          class NestedScan {
              static String firstByScanning(String text) {
                  int[] items = text.codePoints().toArray();
                  for (int candidate : items) {
                      int count = 0;
                      for (int item : items) {
                          if (item == candidate) count++;
                      }
                      if (count == 1) return Character.toString(candidate);
                  }
                  return null;
              }
          }
          // NestedScan.firstByScanning("paper") returns "a".
  - title: Count once and reuse the counts
    variants:
      - lang: ts
        label: TypeScript
        code: |
          function firstByCounting(text: string): string | null {
            const counts = new Map<string, number>();
            for (const item of text) {
              counts.set(item, (counts.get(item) ?? 0) + 1);
            }
            for (const item of text) {
              if (counts.get(item) === 1) return item;
            }
            return null;
          }
          // firstByCounting('paper') returns 'a'.
      - lang: python
        label: Python
        code: |
          from collections import Counter

          def first_by_counting(text: str) -> str | None:
              counts = Counter(text)
              for item in text:
                  if counts[item] == 1:
                      return item
              return None
          # first_by_counting("paper") returns "a".
      - lang: java
        label: Java
        code: |
          import java.util.HashMap;

          class CountAndScan {
              static String firstByCounting(String text) {
                  int[] items = text.codePoints().toArray();
                  var counts = new HashMap<Integer, Integer>();
                  for (int item : items) {
                      counts.put(item, counts.getOrDefault(item, 0) + 1);
                  }
                  for (int item : items) {
                      if (counts.get(item) == 1) return Character.toString(item);
                  }
                  return null;
              }
          }
          // CountAndScan.firstByCounting("paper") returns "a".
sources:
  - { label: "Java: HashMap", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html", type: primary }
  - { label: "Java: Map", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html", type: primary }
  - { label: "MDN: JavaScript Map", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map", type: primary }
  - { label: "ECMAScript: Keyed collections", url: "https://tc39.es/ecma262/multipage/keyed-collections.html", type: primary }
  - { label: "Python: Counter and other collections", url: "https://docs.python.org/3/library/collections.html", type: primary }
  - { label: "Python: Dictionary implementation", url: "https://docs.python.org/3/faq/design.html", type: primary }
  - { label: "Python: Glossary", url: "https://docs.python.org/3/glossary.html", type: primary }
  - { label: "NIST: Hash table", url: "https://xlinux.nist.gov/dads/HTML/hashtab.html", type: primary }
  - { label: "MDN: Iterating a string", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator", type: primary }
  - { label: "Java: String", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html", type: primary }
---
## What it is

A map links a key to a value so you can look up the value by its key. For character counting, the key is the character and the value is how many times you saw it.

## How it works

Start with a nested scan, which means one loop runs inside another. For each character in `paper`, search the whole text and count its matches. The letter `p` has two matches, so keep looking. The letter `a` has one match, so return it.

The map version does the work in two passes, or reads through the text. In the first pass, look up each character's count, using zero if it has no entry. Add one and save the new count. Java's `getOrDefault` supplies the zero. Python's `Counter` does the count for you.

The first pass over `paper` leaves these counts:

<div class="dg-scroll" role="group" aria-label="Character counts for paper" tabindex="0">

| <span class="dg-word">Character</span> | <span class="dg-word">Count</span> |
| --- | --- |
| `p` | 2 |
| `a` | 1 |
| `e` | 1 |
| `r` | 1 |

</div>

In the second pass, look up the counts in the order the characters appear in the text. Return the first one with a count of one. If none qualifies, return `null` in TypeScript and Java, or `None` in Python.

The Java examples use `codePoints().toArray()` to copy the text into an array, or list of numbered slots. Each slot holds a code point, a number that represents a piece of text. The copy grows with the text.

## Why it helps

When no character qualifies, the nested scan reads the whole text once for each character. Counting once avoids that repeated work. If map reads and writes take constant time on average, meaning their average cost stays flat, the work grows in proportion to text length. The map's memory grows with the number of different characters.

## When not to use it

Do not depend on the order of a map that offers none, such as Java's `HashMap`. It is a hash table. A rule turns each key into a number called a hash value, which picks where to store it. A collision happens when two keys land in the same place.

Java documents constant-time reads and writes when keys spread well. Many keys with the same hash value can slow lookups. CPython, the standard Python from python.org, describes constant-time map lookup for keys with different hash values.

JavaScript only requires sublinear average access, meaning the average access time grows more slowly than the number of keys.

---
title: Counting with a map
module: coding-and-algorithms
order: 2
level: core
summary: Store a count for each character. Read the text again to find the earliest character that appears once.
minutes: 3
prerequisites: [coding-and-algorithms/solving-a-coding-problem]
outcomes:
  - Write a nested scan and a version that stores the counts.
  - Explain why reading the original text again keeps its order.
  - Say what your language promises about the speed of a map lookup.
useWhen:
  - You need to find repeats, find the most common item or compare counts across two lists.
avoidWhen:
  - You are relying on every lookup to take constant time.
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
      - lang: java
        label: Java
        code: |
          class NestedScan {
              static String firstByScanning(String text) {
                  var candidates = text.codePoints().iterator();
                  while (candidates.hasNext()) {
                      int candidate = candidates.nextInt();
                      int count = 0;
                      var items = text.codePoints().iterator();
                      while (items.hasNext()) {
                          if (items.nextInt() == candidate) count++;
                      }
                      if (count == 1) {
                          return Character.toString(candidate);
                      }
                  }
                  return null;
              }
          }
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
      - lang: java
        label: Java
        code: |
          import java.util.HashMap;

          class CountAndScan {
              static String firstByCounting(String text) {
                  var counts = new HashMap<Integer, Integer>();
                  var items = text.codePoints().iterator();
                  while (items.hasNext()) {
                      int item = items.nextInt();
                      counts.put(item, counts.getOrDefault(item, 0) + 1);
                  }
                  items = text.codePoints().iterator();
                  while (items.hasNext()) {
                      int item = items.nextInt();
                      if (counts.get(item) == 1) {
                          return Character.toString(item);
                      }
                  }
                  return null;
              }
          }
sources:
  - { label: "Java: HashMap", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html", type: primary }
  - { label: "Java: Map", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html", type: primary }
  - { label: "MDN: JavaScript Map", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map", type: primary }
  - { label: "ECMAScript: Keyed collections", url: "https://tc39.es/ecma262/multipage/keyed-collections.html", type: primary }
  - { label: "Python: Counter and other collections", url: "https://docs.python.org/3/library/collections.html", type: primary }
  - { label: "Python: Dictionary implementation", url: "https://docs.python.org/3/faq/design.html", type: primary }
  - { label: "NIST: Hash table", url: "https://xlinux.nist.gov/dads/HTML/hashtab.html", type: primary }
---
## What it is

A map links a key to a value so you can look up the value by its key. For character counting, the key is the character and the value is how many times you saw it.

## How it works

Start with a nested scan, which means one loop runs inside another. For each character in `paper`, search the entire text and count its matches. The first `p` has two matches, so keep looking. When you reach `a`, its count is one, so return it.

The map version does the work in two passes, or reads through the text. In the first pass, look up each character's current count. Use zero if it has no entry, add one and save the new count. Java's `getOrDefault` supplies the zero when a key is missing. Python's `Counter` does the count for you.

In the second pass, look up the counts in the order the characters appear in the original text. Return the first character with a count of one. If none qualifies, the examples return `null` in TypeScript and Java, or `None` in Python. Both values stand for no answer here.

## Why it helps

When no character qualifies, the nested scan reads the whole text once for each character. Counting once avoids that repeated work. If reads and writes take constant time on average, meaning their average cost stays flat, the work grows in proportion to the text length. The extra memory grows with the number of different characters.

## When not to use it

Do not depend on the order of a map that offers none, such as Java's `HashMap`. It is a hash table, so a rule turns each key into a storage position. Java documents constant-time reads and writes when that rule spreads the keys well. CPython, the main Python implementation, describes constant-time dictionary lookup when the keys have different hash values.

Map lookups can be fast on average, but each language or library sets its own limits. JavaScript only requires sublinear average access. That means the average time for one access grows more slowly than the number of keys.

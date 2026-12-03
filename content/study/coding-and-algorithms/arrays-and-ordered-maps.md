---
title: Counting with arrays and ordered maps
module: coding-and-algorithms
order: 5
level: extended
summary: Use an array with a slot for each allowed character, or a map that keeps the order characters first appeared in.
minutes: 3
prerequisites: [coding-and-algorithms/counting-with-a-map, coding-and-algorithms/big-o]
outcomes:
  - Explain why an ASCII count table has 128 slots.
  - Explain why the ordered-map version still scans the map.
  - Show how a later repeat can change the first answer.
useWhen:
  - The allowed characters are known, or you only get one read of the input.
avoidWhen:
  - You must return a character before all the input arrives.
practiceTopics: [test-data, reporting, ci]
questionTopics: [javascript-typescript, java, python]
examples:
  - title: One slot for each ASCII character
    variants:
      - lang: ts
        label: TypeScript
        code: |
          function firstAscii(text: string): string | null {
            const counts = new Array<number>(128).fill(0);
            for (let i = 0; i < text.length; i++) {
              const code = text.charCodeAt(i);
              if (code >= counts.length) {
                throw new RangeError('Expected ASCII text');
              }
              counts[code] = (counts[code] ?? 0) + 1;
            }
            for (let i = 0; i < text.length; i++) {
              if (counts[text.charCodeAt(i)] === 1) return text.charAt(i);
            }
            return null;
          }
          // firstAscii('paper') returns 'a'.
      - lang: python
        label: Python
        code: |
          def first_ascii(text: str) -> str | None:
              counts = [0] * 128
              for item in text:
                  code = ord(item)
                  if code >= len(counts):
                      raise ValueError("Expected ASCII text")
                  counts[code] += 1
              for item in text:
                  if counts[ord(item)] == 1:
                      return item
              return None
          # first_ascii("paper") returns "a".
      - lang: java
        label: Java
        code: |
          class AsciiCounts {
              static String firstAscii(String text) {
                  int[] counts = new int[128];
                  for (int i = 0; i < text.length(); i++) {
                      int code = text.charAt(i);
                      if (code >= counts.length) {
                          throw new IllegalArgumentException("Expected ASCII text");
                      }
                      counts[code]++;
                  }
                  for (int i = 0; i < text.length(); i++) {
                      if (counts[text.charAt(i)] == 1) {
                          return String.valueOf(text.charAt(i));
                      }
                  }
                  return null;
              }
          }
          // AsciiCounts.firstAscii("paper") returns "a".
  - title: Read the text once and scan the map
    variants:
      - lang: ts
        label: TypeScript
        code: |
          function firstInOrder(text: string): string | null {
            const counts = new Map<string, number>();
            for (const item of text) {
              counts.set(item, (counts.get(item) ?? 0) + 1);
            }
            for (const [item, count] of counts) {
              if (count === 1) return item;
            }
            return null;
          }
          // firstInOrder('abca') returns 'b'.
      - lang: python
        label: Python
        code: |
          def first_in_order(text: str) -> str | None:
              counts: dict[str, int] = {}
              for item in text:
                  counts[item] = counts.get(item, 0) + 1
              for item, count in counts.items():
                  if count == 1:
                      return item
              return None
          # first_in_order("abca") returns "b".
      - lang: java
        label: Java
        code: |
          import java.util.LinkedHashMap;

          class OrderedCounts {
              static String firstInOrder(String text) {
                  var counts = new LinkedHashMap<Integer, Integer>();
                  for (int item : text.codePoints().toArray()) {
                      counts.put(item, counts.getOrDefault(item, 0) + 1);
                  }
                  for (var entry : counts.entrySet()) {
                      if (entry.getValue() == 1) {
                          return Character.toString(entry.getKey());
                      }
                  }
                  return null;
              }
          }
          // OrderedCounts.firstInOrder("abca") returns "b".
sources:
  - { label: "Unicode glossary: ASCII", url: "https://www.unicode.org/glossary/", type: primary }
  - { label: "RFC 20: ASCII format", url: "https://www.rfc-editor.org/rfc/rfc20.html", type: primary }
  - { label: "Java: LinkedHashMap", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html", type: primary }
  - { label: "MDN: JavaScript Map", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map", type: primary }
  - { label: "Python: Dictionary order", url: "https://docs.python.org/3/library/stdtypes.html", type: primary }
  - { label: "MDN: String charCodeAt", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/charCodeAt", type: primary }
  - { label: "MDN: Iterating a string", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator", type: primary }
  - { label: "Java: String", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html", type: primary }
---
## What it is

An alphabet is the set of characters your input may contain. If that set is small and known, an array, or list of numbered slots, can hold one count per character. An insertion-ordered map stores counts and keeps each character in the order it first appeared.

## How it works

ASCII has 128 characters numbered from 0 to 127. Those numbers fit in seven bits, or seven binary digits. Use a table of 128 slots, all set to zero. Read each character's number, check it fits and add one to that slot.

Then read the text again in its original order, because the slots are in number order. The first character whose slot holds one is the answer.

With an ordered map, count the text once. Updating an existing count leaves that character in its original position. Java's `LinkedHashMap` keeps that order by default. JavaScript's `Map` and Python's `dict` from version 3.7 keep it too. At the end, read the map in order and return the first character with a count of one.

## Why it helps

The ASCII array always uses the same 128 slots, so its extra space is `O(1)`. The ordered map saves the counts and their order, so you do not need to read the text again. That suits a stream, which is input that arrives in pieces and may be available only once. The Java example starts with text in memory and copies it to make it easier to loop over.

A later character can change a count, so the ordered map still needs a scan after the input ends. The array takes `O(n)` time for `n` characters. With constant-time map access on average, the ordered version also takes `O(n)` time on average. Like the two-pass map, the map itself uses `O(k)` extra space for `k` different characters.

## When not to use it

An ASCII table cannot count text outside ASCII. The array example rejects such text. Measure before saying the fixed array is faster.

Avoid returning a character before the input ends. After `abc`, the answer so far is the letter `a`. If another `a` arrives, as in `abca`, the answer changes to `b`. If the input can only use a known alphabet, you can return no answer once every allowed character has appeared at least twice.

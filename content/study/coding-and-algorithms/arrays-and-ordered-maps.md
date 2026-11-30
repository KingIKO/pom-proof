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
  - Tell which data the ordered-map version reads after the input ends.
  - Show how a later repeat can change the first answer.
useWhen:
  - The allowed characters are known, or you only get one read of the input.
avoidWhen:
  - You need to give a final positive result before reading the whole input.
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
              counts[code]++;
            }
            for (let i = 0; i < text.length; i++) {
              if (counts[text.charCodeAt(i)] === 1) return text[i];
            }
            return null;
          }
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
      - lang: java
        label: Java
        code: |
          import java.util.LinkedHashMap;

          class OrderedCounts {
              static String firstInOrder(String text) {
                  var counts = new LinkedHashMap<Integer, Integer>();
                  var items = text.codePoints().iterator();
                  while (items.hasNext()) {
                      int item = items.nextInt();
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
sources:
  - { label: "Unicode glossary: ASCII", url: "https://www.unicode.org/glossary/", type: primary }
  - { label: "RFC 20: ASCII format", url: "https://www.rfc-editor.org/rfc/rfc20.html", type: primary }
  - { label: "Java: LinkedHashMap", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html", type: primary }
  - { label: "MDN: JavaScript Map", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map", type: primary }
  - { label: "Python: Dictionary order", url: "https://docs.python.org/3/library/stdtypes.html", type: primary }
---
## What it is

An alphabet is the set of characters your input may contain. If that set is small and known, an array, or list of numbered slots, can hold one count per character. An insertion-ordered map stores counts and keeps each character in the order it first appeared.

## How it works

ASCII has 128 characters numbered from 0 to 127. Those numbers fit in seven bits, or seven binary digits. Use a table of 128 slots, all set to zero. Read each character's number, check it fits and add one to that slot.

Then read the text again in its original order. The first character whose slot holds one is the answer.

With an ordered map, count the text once. Updating an existing count leaves that character in its original position. Java's `LinkedHashMap` keeps that order by default, and JavaScript `Map` and Python `dict` keep it too. At the end, read the map in order and return the first key with a count of one.

## Why it helps

The ASCII array always uses the same number of slots. The ordered map stores only characters it finds. That lets it read a stream, which is input that arrives in pieces and may be available only once. It still reads the map after the input ends. So it makes one pass over the text and another over the distinct keys.

## When not to use it

An ASCII table cannot count text outside ASCII. The array example rejects such text. Measure before saying the fixed array is faster.

Avoid returning a character before the input ends. After `abc`, the answer so far is `a`. If another `a` arrives, as in `abca`, the answer changes to `b`. If the input can only use a known alphabet, you can return no answer once every allowed character has appeared at least twice.

---
title: Localisation testing
module: test-design
order: 9
level: extended
summary: Check what changes with language or region, including text fit and how the product shows dates and numbers.
minutes: 2
prerequisites: [test-design/equivalence-and-boundaries]
outcomes:
  - Choose which checks to repeat for each locale.
  - Explain how translation can break the layout of a short label.
  - Use simulated translation to find text that gets cut off.
useWhen:
  - The product adapts its screens for users in different languages or regions.
avoidWhen:
  - You are repeating checks for a rule that never varies by locale.
questionTopics: [test-design]
sources:
  - { label: "ISTQB glossary: Localisation", url: "https://glossary.istqb.org/en_US/term/localization", type: primary }
  - { label: "W3C: Localisation and internationalisation", url: "https://www.w3.org/International/questions/qa-i18n", type: primary }
  - { label: "W3C: Text size in translation", url: "https://www.w3.org/International/articles/article-text-size", type: primary }
  - { label: "Microsoft Learn: Pseudolocalisation", url: "https://learn.microsoft.com/en-us/globalization/methodology/pseudolocalization", type: primary }
---
## What it is

Localisation adapts a product to a locale, a target language or region with its own conventions. Localisation testing checks those differences. A date, an amount and the text around them can all change on the same screen.

## How it works

An account page saves an address and shows when it was last saved. Here is what to test once and what to repeat:

| Check | Run it |
| --- | --- |
| Save a valid address and reload | Once if the rule is shared |
| Read the Save label and errors | Each locale |
| Check the full label on a narrow screen | Each locale |
| Compare date and number formats | Each locale |
| Test an address rule that differs | Each market with that rule |

After reloading, the new address should still be there. In each locale, expect the right language on the button and in errors. Use the agreed date and number formats as your reference.

Before real translations arrive, try pseudolocalisation, which simulates translated text. For example, pad the Save label so it takes more space. If the longer label gets cut off, fix the layout before checking the real translated label.

## Why it helps

The W3C notes that shorter text tends to grow by a greater proportion in translation. In its example, “views” becomes “visualizzazioni” in Italian, three times as long. A one-word button can get cut off even when the rest of the page looks fine.

## When not to use it

Running every shared check in every locale repeats work. Focus on what varies. Simulated translation can expose layout problems, but check the real translation too. A label can fit and still mean the wrong thing.

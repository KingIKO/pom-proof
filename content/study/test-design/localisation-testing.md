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

Suppose an account page stores one address and shows when it was last saved. Make two sets of checks:

1. Check the shared rule once if it works the same across locales. Save a valid address and reload to confirm the new address remains. Run a separate case if an address rule changes in another market.
2. For each locale, check that the Save button and error messages use the right language. On a narrow screen, check that the full button label fits. Compare the saved date and any displayed numbers with the agreed formats for that locale.

Before real translations arrive, try pseudolocalisation, which simulates translated text. For example, pad the Save label so it takes more space. If the longer label gets cut off, fix the layout before checking the real translated label.

## Why it helps

The W3C notes that short strings can grow by a larger proportion in translation. A one-word button can lose text even when the rest of the page looks fine.

## When not to use it

Running every shared check in every locale repeats work. Focus on what varies. Simulated translation can expose layout problems, but check the real translation too. A label can fit and still mean the wrong thing.

# Decision note: One fixture at a time on locator problems

Status: implemented locally on branch `locator-variants`, not pushed. Grading, hidden tests, hints and result wording are unchanged.

## Problem

After a submit, a locator problem showed two narrow variant cards. Each preview was a cramped iframe, and "Show fixture HTML" wrapped the markup in the middle of tags and words, so a learner could not see why a variant failed. Two variants were measured at 1280 px: the original preview started about 706 px down the page and the variants about 1261 px down.

## Decision

One full-width card shows one fixture at a time.

- Before a submit it shows the original with live matches, as before.
- After a submit it becomes tabs: the original and each variant, with Pass or Fail and the match count. The first fixture that failed opens. A fixture that still fails after a resubmit stays open.
- The preview takes its content's height, so a fixture never scrolls inside its frame. One iframe is mounted at a time, still `sandbox="allow-same-origin"`.
- The HTML is always visible under the preview. `src/engines/locator/markup.ts` indents it and breaks only where the source has whitespace or a block boundary. Text stays exactly as written, so a text locator matches what the learner reads. Joining the lines without their indentation gives the same document, also for `pre`, `textarea`, `template` and SVG.
- Markup scrolls sideways inside its block and never wraps. The 2026-11-27 readable-code rule gains this exception.
- Colours are the app's own Light+ palette (`src/components/editor/light-plus.mjs`), checked against Shiki's HTML output.
- After a submit the preview and the HTML mark what the locator hit: matched target (solid), missed target (dashed), wrong match (double). Before a submit only live matches show. A variant shows its submitted locator, so an edited input reads "Last submit: N matches".
- A "Compare with original" toggle (off by default) puts the original's lines beside the variant's, marked `-` and `+`. The gutter always shows `+` on the lines that changed or moved.
- Submit sits beside the field and keeps focus while it grades (`aria-disabled`, not `disabled`), because a disabled focused button sends focus to the page body.

## Alternatives considered

- A two-column grid with smaller previews: the complaint. Two columns leave too little width for the markup, so the HTML still wrapped.
- Keeping the "Show fixture HTML" disclosure: hides the one thing a learner needs to compare.
- Grading variants while the learner types: changes the hidden-test contract. Grading runs only on submit.
- Showing every fixture stacked: keeps both variants visible but pushes the preview off the first screen and mounts every iframe at once.
- Wrapping the markup with a hanging indent like the code samples: wrapping inside a tag hides which attribute belongs to which element.
- Showing the diff by default: the variant's own HTML is the first thing to read, and the diff is one click away.

## Consequences

- Variants are only visible after a submit, as before. The learner must submit once to see the tabs.
- `tests/e2e/locator-variants.spec.ts` opens every locator problem (30 problems, 91 fixtures) and checks that the HTML on show parses to the same document as the fixture.
- Tab labels are plain words ("Nested status caption") while the result panel still names the variant by its content id (`nested-status-caption`). Results were kept unchanged on purpose; making them match would change the grading output.
- On a phone the tabs and the preview are below the first screen after a failing submit, because the result panel comes first. Below 48rem the result panel of a fail has a link, "See what failed", which goes to the tabs and focuses the open one. Nothing scrolls by itself.
- The reading adds "N is hidden in the preview" for marked elements that the preview does not draw, and the original says "Not submitted: " while the input differs from the submitted locator.
- Copied HTML keeps its indentation: it is text in `.locator-indent`, which is no part of the fixture's source.
- At 320 and 360 px the tabs stack into rows, and Compare is 44 px tall. Submit and the input keep the app's 36 px control height.

Run `npx playwright test tests/e2e/locator-variants.spec.ts` and `npx vitest run tests/unit/locator-markup.test.ts` for the focused checks. The full suite runs them through `npm run verify`.

# Decisions

## Locator resolution

Status: implemented

Locator exercises resolve against the original fixture and layout variants. The grade compares sets of elements within each sandboxed iframe document.

Use the installed ivya 1.8.2 package for Playwright-style chains. `Ivya.create({ browser: 'chromium', testIdAttribute: 'data-testid' })` and `queryLocatorSelectorAll(selector, iframe.contentDocument)` resolved the correct named refund button in Chromium. The same test matched an associated label, test ID and placeholder; found the inner `SPAN` for exact text; supported `css=button >> internal:has-text="Refund"i >> nth=1`; and resolved an XPath in the same document. Use `queryLocatorSelectorAll` because grading needs all matches, including ambiguous answers. Native DOM CSS and XPath handle raw selectors.

Grading frames are transparent and noninteractive but have a layout. A frame with `display: none` returned no role matches for visible buttons in Chromium.

An expression is parsed as a literal chain, never run as JavaScript. Supported methods are `locator`, `getByRole`, `getByText`, `getByLabel`, `getByTestId`, `getByPlaceholder`, `filter({ hasText })`, and `nth`. The expression subset uses string literals for matchers. Regexes, variables, other locator methods and Playwright action behavior such as auto-waiting are outside this exercise.

Alternatives considered: a local DOM resolver would duplicate ivya's accessible-name and deepest-text matching. Evaluating arbitrary Playwright-style JavaScript would accept unrelated browser code to perform a read-only query.

## Mutation answer formats

Status: implemented

Test-design problems may provide `params`, which enables the table as the default entry mode. A grader accepts `{ source }` or `{ rows: [{ args, expected }] }`. Existing code samples keep their `reference: { source }`. `rowsReference: { rows }` holds the alternate table reference when a problem supplies both, and is passed unchanged as the grade answer's `value`. A table-only `reference: { rows }` is valid when there is no alternate reference.

The worker checks the real implementation before grading faulty versions. It loads fresh Blob modules for each run so module-local test state does not affect the next version. The worker timeout and shadowed network globals limit ordinary mistakes in self-authored exercises; they do not provide a security boundary for running third-party code.

Alternatives considered: a reference envelope containing both formats would change the established `reference` and grade-hook contract. Raw string table inputs would blur values like `false` and `"false"`; typed inputs and JSON expected values keep them distinct.

## Study core path and the read rule

Status: implemented

The 39 core lessons are the default path through Study. Start, Continue, Next and every progress count follow them: the landing, the module cards, the left nav's stages and the Progress page. The 45 extended lessons keep their place in each module, say "extended lesson" in their meta, and are offered under Next as "Optional, extended: <title>". A reader whose marks are all on extended lessons sees "0 of 39 core lessons read"; Kingsley accepted that on 2026-12-02. The functions are in `src/lib/study-path.ts`.

Continue (`resumeLesson`) takes as its anchor the lesson furthest along in reading order among the marks with the latest date. It opens the first unread core lesson after the anchor, else the first unread core lesson anywhere, else the first unread extended lesson, as "Continue: <title> (extended)". With everything read the Progress link is Open Study and the landing says so.

The pager stays inside the module (`pagerOf`). Previous is the lesson before in file order. On a core lesson Next is the next core lesson, with the extended lessons between listed under it; on an extended lesson Next is the next lesson in file order. With no next lesson the forward link is "Finish <module>", which opens the module page; a fragment for a finished section waits for the module page redesign, because the link check fails on a fragment the page lacks.

A plain left click on Next, an optional extended lesson or Finish marks the current lesson read before the browser leaves, only when it is unread, so the first date stays. A click with a modifier key, which opens a new tab or window, marks nothing. A failed write (blocked storage, or marks from a newer version) is caught and the link still opens. Without JavaScript nothing is marked. Mark as read stays, as an outline button, so Next is the one filled button on a lesson page.

The stored value does not change: `pom-proof:study` stays `{ version: 1, read: { <id>: <YYYY-MM-DD> } }`, so exports and imports from before still work.

Alternatives considered: marking a lesson read when the reader scrolls to its end would mark lessons nobody read, because readers scroll to the pager to move around. Counting every lesson made the course 232 minutes where the core is 115, and no core lesson needs an extended one first. Continue from the first gap sent a reader who started at stage E back to stage A every time. A pager that ran across modules gave a module no end. Storing a separate "last opened" key would change the stored format and the export.

## Study habits in place of mistake pairs

Status: implemented

Study lessons use `habits: [{ habit, ask, why }]` to teach judgment that carries over to other situations. Each entry names a common habit, gives the reader a question, and explains the purpose and the better action that follows.

Alternatives considered: each `{ mistake, instead }` pair gave one scenario and prescribed one action. Adding a question to the pair would keep that prescription. During the rewrite, lessons can use either field, and the content tests reject a lesson that uses both.

## Study common mistakes and the best practices page

Status: implemented

A lesson may list 1 to 3 `mistakes` pairs, `{ mistake, instead }`, checked against its sources (content test). The pairs show in three places, all from that one field: the lesson's "Common mistakes" section, the last before Sources; its module page, for core lessons only, after the lesson list; and `/study/best-practices/`, every lesson's pairs by stage and module in course order, with a jump list of modules. On the module page and the best practices page each pair links to its lesson. A lesson, module or stage without pairs shows no heading. The landing links to the page under its title and from the Experienced engineer and Interview soon boxes. The functions are `mistakesOf` and `moduleMistakes` in `src/components/study/study.ts`, and `MistakeList.astro` draws the pairs.

The page owns the URL `/study/best-practices/`, so `studyCatalog` fails the build if a module file is named `best-practices`; that module's page would have the same URL.

"Use it when" and "Avoid it when" stay in the lesson's top box. Moving them to an "In short" section with Common mistakes (Study redesign plan, D9) waits for Kingsley; the section already sits where "In short" would.

Alternatives considered: the question `trap` as the source has no "do instead" half and describes interview answers rather than work habits (D8). A table of mistakes and fixes per module would wrap into narrow cells at 1024 and with large text. Listing the pairs in the module page's side column would push the Practice box down, which ended 12px above the text on Automation fundamentals at 1280.

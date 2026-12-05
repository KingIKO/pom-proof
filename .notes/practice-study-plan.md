# Practice context, Practice sets and Study: plan

Owner's requests (2026-11-27, condensed):
1. "When I click a question, work on it, and go back to Practice, the state is never saved, so I have to refilter."
2. "I can't build my own practice curriculum. I'm focused on Playwright, so I keep filtering to Playwright. I should be able to build my own, say Playwright plus another thing, and everything moves to that, so when I click Next it goes to the next question in that curriculum."
3. A Study section: "proper information on all things QA... best practices, framework designs, data handling, how to set up a test, page object models, fixtures... digestible chunks... explain what data-driven development is, how to implement it, why it's good, why it's not... organization is going to be huge, I don't want to be overwhelmed... a lot more will be added."

Owner defaults accepted: all 31 core Study pages, landing module by module; opening a problem from a Track does not change Next in v1; header order Practice, Study, Questions, Tracks, Progress.

Research behind this plan (iko-scout, 2026-11-27): `C:\Users\Owner\AppData\Local\Temp\opencode\study-ux\notes.md` (navigation and organisation, with screenshots) and `C:\Users\Owner\AppData\Local\Temp\opencode\study-research\topic-map.json` plus `brief.md` (Study topic map). Key facts: browser Back already restores Practice filters and scroll; the in-app "Back to practice" link, the header Practice link and Previous/Next ignore filters (Previous/Next are build-time neighbours in the full catalog order, `src/pages/practice/[kind]/[id].astro`). `PracticeList.tsx` writes filters to the URL with `replaceState`. The Questions section already carries filter params on links and keeps an ordered id list in sessionStorage (`src/components/questions/questions.ts`): reuse that pattern.

Design system: `.notes/redesign-plan.md` (palette A, Figtree, title band, cards, one filled primary per view, radius by role, no icons, emoji or gradients; the slop guard in `tests/ui/slop-guard.spec.ts` enforces it). All new learner-facing text follows `.notes/plain-language-rules.md`; the plain-language check in `tests/content/plain-language.test.ts` is enforced on all of `content/` and `src/`.

## 1. Practice navigation fix (PR 1)

The URL stays the source of truth for filters. A stored context only feeds links.

New file `src/lib/practice-context.ts`, used by the list island and the workspace script.
- sessionStorage key `pom-proof:practice-context` holds `{ v: 1, query, label, items: [id, title][] }`. Per tab, so two tabs can hold different lists.
- `PracticeList.tsx` writes it whenever the visible rows change (beside `applyFilters`), in displayed order, and fires a `pomproof:practice-context` event.
- Each row gets `id="row-<kind>-<slug>"`. On load, the island scrolls a row named in the URL hash to the centre and marks it.

Workspace page (`src/pages/practice/[kind]/[id].astro`) reads the context at runtime:
- If the current id is in `items`, rewrite `a[rel=prev]` and `a[rel=next]` to the list neighbours; add or hide a side as needed.
- A new line in `nav.practice-neighbors` reads `Playwright, API: 21 of 33` and links back to the list.
- `a.practice-return` and the `Practice` breadcrumb get `/?<query>#row-<id>`. The text becomes `Back to Playwright, API`. With no filters it stays `Back to practice` (tests `smoke.spec.ts` and `flows.spec.ts` rely on it).
- `Base.astro` marks the header Practice link `data-practice-home`; a small script gives it the stored query. The brand link stays bare as the way to reach all problems.

Label rule: topic labels first, then kind, difficulty, role and status, comma-joined. More than two values become the first two plus `and 2 more`. Search alone reads `Search “login”`.

Continue: `PracticeProgress` listens for the event and picks the next unsolved problem inside the current view.

Fallbacks: no storage, a malformed value, or an id outside the list: the page stays as built (catalog order, bare links).

Tests: `tests/unit/practice-context.test.ts` (label rule, neighbours, malformed storage); `tests/e2e/practice-context.spec.ts` (filter by two topics, open row 2, see `2 of N`, Next opens row 3; Back restores the query, the checked boxes and the row in the viewport; the header link keeps the query; a fresh visit shows catalog neighbours; blocked sessionStorage still works; the last row has no Next).

## 2. Practice sets (PR 2, after PR 1)

A set is a saved filter (name plus query). Problem ids are recomputed on each render, so new problems join on their own. No hand-picked lists in v1.

New file `src/lib/practice-sets.ts`. localStorage key `pom-proof:practice-sets` holds `{ version: 1, activeId, sets: [{ id, name, query, createdAt }] }`. One set is active at a time.

UI, a row above the filters inside `PracticeList.tsx`:
- A `<select>` labelled `Practice set` lists `All problems` and then each set.
- `Save as set` (outline) shows when filters are on and match no saved set. It opens an inline form with a `Set name` field, `Save set` and `Cancel`.
- With a set active and filters changed: `Update set` and `Save as new set`.
- `Rename` and `Delete` are text buttons. Delete confirms inline: `Delete "Playwright and API"? Your progress stays.` with `Delete set` and `Keep set`.
- Every control is outline or text, so Continue stays the one filled primary. A `role="status"` line says `Set saved.`

Behaviour:
- Choosing a set applies its query to the URL and stores `activeId`.
- A bare `/` visit with an active set applies it; the picker shows the name, so the restored filter is visible.
- `All problems` clears the filters and `activeId`.
- Next, Previous, the position line and the back link come from PR 1 with the set name as label: `Playwright and API: 21 of 33`, `Back to Playwright and API`.
- Continue opens the first unsolved problem in the set. When all are solved it is replaced by `Set complete.`

Tracks stay as they are (an ordered plan including questions). No conversion in v1.

Edge states: no matches shows the existing empty state plus the picker; duplicate name: `A set with this name exists. Choose another name.`; storage unavailable hides the row; reread on the `storage` event; unknown values in a saved query are dropped by `readFilters`; names trimmed, 1 to 40 characters.

Export and import: optional `sets` field, decoded the way `review` is in `src/lib/progress.ts`. Version stays 1; old files still import.

Tests: `tests/unit/practice-sets.test.ts` (decode, duplicate names, export round trip) and `tests/e2e/practice-sets.spec.ts` (save, reload, Next follows the set, rename, delete, import).

## 3. Study section (PR 3 shell and two pilot pages, beside PR 2)

Purpose (owner, 2026-12-02): a course to read from start to finish, and also a guide to look things up in and a place for best practices.
- Audience: people with an interview soon, testers moving from manual work to automation, beginners, and experienced testers.
- Arrivals: about as many readers come from Study itself as from Practice and Questions.

Structure (Candidate B of the Study redesign, owner pick 2026-12-02): the 39 core lessons are the course, and the 45 extended lessons are optional depth inside each module.
- Start, Continue, Next and every count follow the core lessons. Continue names the lesson and goes on from the reader's latest mark.
- The pager stays inside a module and ends at "Finish <module>". Extended lessons between two core ones are offered under Next.
- A plain click on Next, an optional extended lesson or Finish marks the lesson read. Mark as read stays, as an outline button.
- Built in the redesign's PR 1; `docs/DECISIONS.md`, "Study core path and the read rule", has the rules. Later PRs add module outcomes and stage goals, landing rows, a module page with a "When you finish" section, links between lessons and questions or problems, and habits to question.
- Where the older text below differs, this structure wins.

Routes: `/study/`, `/study/<module>/`, `/study/<module>/<page>/`, and `/study/common-traps/`, so no module may be named `common-traps`, or `habits`, the page's old address, which redirects (the build fails). Word slugs, so reordering never breaks a URL or a read mark.

Content:
- `content/study-modules/<module>.yaml`: `title`, `stage` (A to E), `order`, `summary`.
- `content/study/<module>/<page>.md`: frontmatter as in the example in section 4, plus optional `expertsDisagree: [{ question, note, positions: [{ view, holdsWhen, source }] }]` with at least two positions. `source` is one URL or a list, and each URL must also be in the page's `sources`.
- Lessons can also have `habits`, a list of one to three `{ habit, ask, why }` entries. Name a habit that applies outside the lesson example, ask one question, and explain the purpose and what to do next. Follow the sourcing and review rules in `.notes/study/writer-brief.md`. During the rewrite a lesson may keep its `mistakes` pairs until it has `habits`. A lesson cannot have both.
- The file name is the concept's `slug` in `.notes/study/topic-map.json`, and the folder is the module's `slug`. A page beyond the 84 planned concepts first gets its own concept entry in the map.
- `examples` reuses `exampleSchema` (`src/content.config.ts`); `CodeExamples.astro` only needs its props type widened.

Page template, top to bottom: title band with module breadcrumb and minutes, summary, "Read first" (only prerequisites whose pages are written; hidden when none are), then "After this page, you can" beside a short recap ("Use it when" and "Avoid it when"), body, example, what changed (with the date checked), experts disagree, "Common traps to avoid" (only on a lesson with `habits`, each entry as "Common trap", "Ask yourself instead" and "Why it matters"), Sources, Practice this, `Mark as read`, pager (Previous, Next, Module overview). Decision (b) below. Moving the recap next to the traps in an "In short" section (Study redesign plan, D9) waits for the owner.
- "Practice this" links to `/?topic=a,b` with a build-time count (`Practice 6 problems`) and to `/questions/?topic=x`. The problems link is omitted when no problem matches; leave `practiceTopics` out when no problem is about the page's subject.
- `Mark as read` is an outline button; Next or Finish in the pager is the page's one filled primary (Study redesign, 2026-12-02). Once clicked: `Read on 27 Nov` with a `Mark as unread` text button.
- Read state: localStorage `pom-proof:study` as `{ version: 1, read: { "<module>/<page>": date } }`.

Landing: five stage headings, twelve module cards (one-line summary, core lessons and their minutes, the number of extended lessons, core lessons read), one `Start: <title>` link (`Continue: <title>` once a lesson is read, chosen by `resumeLesson`), a "N of 39 core lessons read" line, and one text link under the intro to stage E, shown once stage E has a page.
Module page: ordered page list with summary, minutes and read state, then one link, "Common traps to avoid in <module title>", to the module's section of the common traps page when its lessons have `habits` entries.
Common traps page (`/study/common-traps/`, "Common traps to avoid"): every lesson's `habits` entries by stage and module, a jump list of modules at the top, each entry linking to its lesson. The line under the title says these are common traps, not a full list. The landing links to it once, under its title.
Left nav: the five stages as native `<details>`, each row with its title and core lesson progress (`9 core lessons`, then `3 of 9 read`). Only the current stage starts open, with its modules and the pages of the current one; the landing keeps the full list. Stages keep their order on every page, so a learner finds a module in the same place (WCAG 3.2.3). From 60rem the list stays beside the text and scrolls itself when it is taller than the window has room for below the title band; a script that runs before the first paint scrolls it so the current module and page are on screen at load. At a window under about 600px tall a long module can push its own row out of the list, but never the page's. Rows are 28px tall, as in the Practice filters, and 44px on narrow or touch screens. Narrow screens: one `<details>` above the content, with the same stages inside.
Reading page: a page with examples has a `See the example` text link under its summary, which moves focus to that heading. A table in the body sits in a box of its own that scrolls sideways when the table is too wide, so no word is split; the build adds the box and names it after the column heads, so writers add plain Markdown tables. Below 36rem the pager stacks.
Header: five links, Practice, Study, Questions, Tracks, Progress, once `showStudyInNav` is on (decision (a) below). The header and the 404 page both read the section list in `src/lib/site-nav.ts`. The nav-count checks in `foundation.spec.ts` and `links.spec.ts` read the switch, so they expect 4 while it is off and 5 after. Check the header at 360px.

Launch scope: 31 core pages in stages A to D, with at least one per module. The expanded plan has 39 core pages, including 8 additions. Framework anatomy is extended because it brings together material from the existing framework pages. A module without a page shows "Coming soon". Extended pages appear only when written, with no placeholder pages. Each new page uses its concept's slug as the file name and an `order` value that sorts it within the module.

Decisions after the first review (owner, 2026-11-27):
- (a) Study stays out of the header until the first 18 core pages are written and reviewed: stages A and B, which are testing foundations, test design, automation fundamentals and framework design. The shell merges with the Study link hidden. `showStudyInNav` in `src/lib/site-nav.ts` is the one switch, and a later one-line PR flips it. The routes still build and work by URL for writers and reviewers. The 404 page follows the same switch.
- (b) "Use it when" and "Avoid it when" become a short recap at the top, beside "After this page, you can". The page ends with Sources, Practice this, `Mark as read` and the pager. The recap must not repeat the body's wording (section 4).

## 4. Study authoring

Body: four headings in order `What it is`, `How it works`, `Why it helps`, `When not to use it`. 200 to 450 words outside fenced code; the heading words count. `summary` at most 2 sentences. Each outcome 1 sentence, 2 to 4 per page. `minutes` = body words / 200 rounded up, plus 1 with an example. Original wording; sources only from `concepts[].sources` in the topic map (`.notes/study/topic-map.json`), with the type the map gives each one. `existing_guides` and other links in the map do not count.

Recap: each `useWhen` and `avoidWhen` item is one sentence that sums up the body in other words. Do not repeat the body's wording; the test rejects an item that shares more than four words in a row with the body. Write each item as a block list entry (`- item`), because a comma inside a `[flow, list]` splits one item into two.

Prerequisites: list the pages, as `<module slug>/<concept slug>`, for exactly the concepts the map gives as this concept's `prerequisites`. An unwritten prerequisite stays out of "Read first" until its page exists.

Example page `content/study/framework-design/parameterised-tests.md` (topic map m4-c5). This is the first draft; the committed file is the reference, because the accuracy review changed its wording and its example (whole cents instead of decimal money):

````md
---
title: Parameterised and data-driven tests
module: framework-design
order: 5
level: extended
summary: Run one test body against a table of inputs and expected results. Use it when only the data changes.
minutes: 3
prerequisites: [test-design/equivalence-and-boundaries, automation-fundamentals/test-anatomy]
outcomes:
  - Tell when a table of rows is clearer than separate tests.
  - Write a parameterised test that names each row.
useWhen:
  - Boundary and partition tables, role matrices and locale sets.
avoidWhen:
  - Rows that need different steps or different assertions.
practiceTopics: [boundary-testing, equivalence-partitioning, decision-tables]
questionTopics: [test-design, framework-design]
examples:
  - title: Delivery fee at the free limit
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          const rows = [
            { name: 'just under the free limit', total: 49.99, fee: 4.99 },
            { name: 'exactly at the free limit', total: 50, fee: 0 },
          ];
          for (const { name, total, fee } of rows) {
            test(`delivery fee: ${name}`, () => {
              expect(deliveryFee(total)).toBe(fee);
            });
          }
      - lang: python
        label: pytest
        code: |
          @pytest.mark.parametrize("total, fee", [
              pytest.param(49.99, 4.99, id="just under the free limit"),
              pytest.param(50, 0, id="exactly at the free limit"),
          ])
          def test_delivery_fee(total, fee):
              assert delivery_fee(total) == fee
sources:
  - { label: "Playwright: Parameterize tests", url: "https://playwright.dev/docs/test-parameterize", type: primary }
  - { label: "pytest: How to parametrize", url: "https://docs.pytest.org/en/stable/how-to/parametrize.html", type: primary }
  - { label: "JUnit: Parameterized classes and tests", url: "https://docs.junit.org/current/writing-tests/parameterized-classes-and-tests.html", type: primary }
  - { label: "Gherkin reference", url: "https://cucumber.io/docs/gherkin/reference/", type: primary }
whatChanged:
  checked: 2026-11-27
  items:
    - JUnit 5 added `@ParameterizedClass`, which runs a whole test class once per row. Its documentation marks it experimental.
---
## What it is

A parameterised test runs the same steps once for each row of data. Each row holds the inputs and the expected result. A test whose rows come from a table or a file is also called a data-driven test.

## How it works

You write the test body once. You then list the rows beside it, and the test runner creates one test per row. Give each row a name that says what it covers. The report then shows "exactly at the free limit" instead of "row 2".

Each tool has its own syntax. Playwright Test builds the tests in a loop. pytest uses the `@pytest.mark.parametrize` decorator. JUnit 5 uses the `@ParameterizedTest` annotation. Gherkin uses a `Scenario Outline` with an `Examples` table.

## Why it helps

Adding a case means adding one row. A reviewer can read the table and see which boundaries the test covers. When one row fails, the runner reports that row by name.

## When not to use it

If a row needs different steps or a different assertion, write a separate test for it. An `if` inside the test body shows this problem. The body then describes more than one behaviour, and a reader must trace each row separately.
````

Validation in `tests/content/study.test.ts` (discovery in `tests/support/study.ts`): headings present and in order, word limits, `minutes` formula; the file name is a planned concept slug, and the page's level matches the concept; prerequisites agree with the map's and have no cycles; the recap does not repeat the body; each `practiceTopics` value matches at least one problem topic; at least one primary source per page, and every URL is in a concept's `sources` with the same type; the map's slugs are unique and its prerequisites exist without cycles; plain-language check enforced on Study pages; `tests/content/examples.test.ts` parses Study snippets; `links.spec.ts` and `a11y.spec.ts` cover the new routes.

Writers (iko-bedrock, one per module) own only `content/study/<module>/**`. Accuracy review (iko-proof) against the cited sources: every page with `whatChanged` or `expertsDisagree` in full; every page whose topic-map `practice` has no named source in full (m10-c3, m8-c3, m7-c7); one page in two of the rest; one factual error extends the review to the whole module. The page objects page must give both sides on assertions inside page objects.

## 5. Build order

| PR | Change | Owner | Owns |
|---|---|---|---|
| 1 | Practice context | iko-flow | `practice-context.ts`, `PracticeList.tsx`, workspace page, `Base.astro`, new tests |
| 2 | Practice sets (after 1) | iko-flow | `practice-sets.ts`, `PracticeList.tsx`, `progress.ts`, `ProgressDashboard.tsx`, new tests |
| 3 | Study shell and 2 pilot pages (after 1, beside 2) | iko-flow | `Base.astro`, `content.config.ts`, `src/pages/study/**`, `src/components/study/**`, `CodeExamples.astro`, `tests/content/study.test.ts`, nav-count tests |
| 4 | Study progress line and export (after 2 and 3) | iko-flow | `progress.ts`, `ProgressDashboard.tsx`, `progress.spec.ts` |
| 5a-h | Study content per module (after 3) | iko-bedrock writes, iko-proof reviews | `content/study/<module>/**` |

Landing for each PR: `npm run verify`, PR to main as KingIKO, automatic Codex (Astra) review, fixes, merge, live check on GitHub Pages.

## 6. Risks and defaults

- Restored filters could surprise: only in-app links carry them, the picker and checked boxes show them. The brand link opens all problems, or the active practice set when one is active (owner decision, 2026-11-27). All problems in the picker clears the set.
- A set filtering on status shrinks as problems get solved, so positions shift: allowed.
- Five header links may wrap on phones: PR 3 checked 360px with five links, and below 36rem the links take their own row. While `showStudyInNav` is off the tests check four; the PR that flips it reruns the 360px checks with five.
- Study text can go stale: `whatChanged.checked` shows on the page; a re-check is a content PR.
- Scout-synthesised claims may be wrong: full iko-proof review of those pages.

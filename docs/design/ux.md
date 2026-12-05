# UX record: POM Proof

Users, tasks, and per screen the primary action, states, and decisions with their reasons. Look and feel live in `.notes/redesign-plan.md` and `src/styles/tokens.css`. Add a screen here when its flow changes.

## Users and top tasks

- A QA engineer practising for interviews (inferred from the role tabs and problem kinds in `.notes/redesign-plan.md`, not confirmed with users), working alone, on a laptop and sometimes on a phone.
- Top tasks: solve a practice problem and see why an answer fails; read a study page; review interview questions.

## Every workspace (`/practice/*`)

- Primary action: answer the problem and submit it.

### State inventory

| State | What shows |
|---|---|
| Before the workspace's script runs | Every control is disabled except a scenario's notes, which need no script. After one second "Loading… Reload if stuck." shows beside the Workspace heading. Nothing moves when it comes or goes at 320 to 1920 px at default text size. |
| A file of the script does not load | The same, and it stays. |
| Ready | The controls are enabled and the line is gone. |
| Without JavaScript | The same controls are disabled, with "The workspace needs JavaScript." beside the heading. |
| Back to a workspace | The controls show what will be graded, which is the starting answer. Scenario notes are not graded, so they come back. |

### Decisions

| Decision | Reason |
|---|---|
| Disabled until ready, not live and then corrected | A click before the script changed the control and not the answer: Code was checked beside the table, typed text was graded as empty, and Submit reloaded the page. A control must not look as if it worked (visibility of system status, Nielsen 1; error prevention, Nielsen 5). |
| One `fieldset` around each workspace, the `WorkspaceControls` component | One place covers every control, and one added later is covered too. |
| The line is plain text, not `role="status"` | Most screen readers do not announce a status that CSS reveals with its text already in it. The text is still read in order after the heading, and the controls say they are disabled. |
| The line waits one second | Feedback is due past one second; on a normal load it would only flash. |
| The line says to reload | The page cannot tell a slow file from a lost one, and reloading helps with both (help users recover, Nielsen 9). |
| `autocomplete="off"` on every graded control, not on the notes | On Back without the back-forward cache the browser put old values in the controls that the answer did not have. Nothing reads the notes, so bringing them back keeps what the reader typed. They sit outside the disabled `fieldset` because Chromium does not put old text back into a disabled field. |

## Locator problems (`/practice/locator/*`)

- Primary action: Submit a locator.
- Task: write one locator that finds exactly the target on the original page and on every variant, then see which variant failed and why, by comparing that variant's HTML with the target it expects.

### State inventory

| Component | Empty | Loading | Error | Success | Partial or long | Disabled |
|---|---|---|---|---|---|---|
| Locator input | No placeholder; hint says which syntax to use | n/a | Invalid syntax: the preview status shows the parse error | n/a | One line, scrolls inside the field | Until the workspace is ready |
| Submit | Enabled | "Checking…", `aria-disabled`, keeps focus, ignores repeats | Enabled | Enabled | n/a | Until the workspace is ready; never after that |
| Result panel | Nothing before a submit | "Checking…" status | Not graded (unparseable locator) | Pass or Fail per fixture with the count | Lists one line per fixture that missed; below 48rem a fail adds the link "See what failed" | n/a |
| Fixture viewer, before submit | "Enter a locator to see matches." | Preview frame loads | Parse error in words | "N matches", outlined in preview and HTML | HTML scrolls sideways, preview takes its content height | n/a |
| Fixture viewer, after submit | n/a | Frame loads per tab; the previous fixture's reading is dropped first | Tab says "Not graded", no marks | Tabs say Pass or Fail and count; marks: matched target, missed target, wrong match | A legend lists only the marks present | n/a |
| HTML block | Nothing until the frame loads | n/a | n/a | Indented, coloured, `+` on lines that differ | Scrolls sideways, keyboard focusable region | n/a |
| Compare toggle | Not on the original | n/a | n/a | `aria-pressed` on; `-` lines from the original | n/a | Never; absent on the original |

Forced colours: the open tab keeps a Highlight bar and the marks differ by border style (dashed, double) as well as colour.

### Decisions

| Decision | Reason |
|---|---|
| One fixture at a time in tabs, opening the first that failed | The learner needs one readable variant, not two cramped ones; the first failure is the one to fix (error prevention and recovery, Nielsen 9). Tabs follow the ARIA tabs pattern: arrow keys, Home, End. |
| HTML always visible under the preview, not behind a disclosure | Comparing the variant with the target is the task; hiding it is an extra click on the main path (recognition over recall, Nielsen 6). |
| Original stays live, variants keep the submitted locator | A variant's marks always describe the graded answer. If the input changed, the status says "Last submit" so the count is never mistaken for the current text. |
| Marks name each state in words and differ by line style | Colour alone does not carry meaning (WCAG 1.4.1). |
| Submit beside the input, not below it | Saves the height of a separate button row above the fixture. At 1280 x 800, after a failing submit, the open preview starts 603 to 697 px down across the 30 problems, with 76 to 197 px of it in view. At 1366 x 650 the tabs are in view and at most 47 px of the preview is. |
| Below 48rem, "See what failed" in the result goes to the tabs and focuses the open one | On a phone the result fills the screen and nothing says the fixtures are below it (visibility of system status, Nielsen 1). It is a link and not an automatic scroll, so the field the learner is typing in stays in view (WCAG 3.2.2). |
| The reading says how many marked elements are hidden in the preview | A hidden match has no outline to see, so the count and the preview would disagree. |
| "Not submitted: " before the original's count after an edit | The tab shows the grade of the submitted locator and the reading follows the input; the words say which is which. |
| Submit keeps focus while grading | A disabled focused button drops focus to the page body, which breaks the keyboard path (WCAG 2.4.3). |
| HTML never wraps; it scrolls sideways | A tag wrapped mid-token reads as two elements; owner's instruction, exception to the readable-code rule. |
| `translate="no"` on the HTML | Browser translation would change the text a text locator must match. |

### Walkthrough of the top task, 2026-11-30

`find-backup-status` with `//ul/li[1]/span`, fresh load, keyboard only, nothing scrolled by the script. The four questions are: will the user try this, will they notice the control, will they connect it with the effect, and will they see progress.

| Step | 1280 x 800 | 360 x 760 |
|---|---|---|
| Type a locator | Yes to all four: the field and the original's preview are both in view. | The field is in view, and the live matches in the preview are in view below it. |
| Submit | Yes to all four: the result, the tabs and the whole open preview are in view. | The result and its link "See what failed" are in view. The tabs and the preview are below the screen. |
| Find what failed | The open tab and its Fail text are in view. The HTML is off screen. | The link puts the tabs at the top of the screen with the whole preview under them, and focuses the open tab. |
| Compare the HTML | Tab goes to the open tab, Compare, then the HTML, and each scrolls into view. | The same. |

Nothing here has been tested with real users.

## Study landing (`/study/`)

- Users: people learning QA work, from new to testing to experienced engineers, and people with an interview coming up (Study redesign plan, D1).
- Primary action: Start or Continue beside the title, the one filled button on the page. It opens the next core lesson.
- Task: choose where to begin, or go on from the last lesson read, and see how much of each stage and module is read.
- Built from mockup B (`docs/design/study-ux/b-1-landing.html`). Checked at 1280 and 1024 px, with 200% text at 1280, by keyboard, with axe, in forced colors and without JavaScript. The phone checks that were there still pass; new phone work is out of scope (owner, 2026-12-01).

### State inventory

| Component | Empty | Loading | Error | Success | Partial or long | Disabled |
|---|---|---|---|---|---|---|
| Start or Continue | "Start: <first core lesson>" with nothing read | Built as Start; the script names the reader's lesson before or just after the first paint, and nothing moves | Storage blocked: as with nothing read | "Continue: <next core lesson>" and "4 of 39 core lessons read"; "(extended)" once every core lesson is read; "You have read every lesson." at the end | The label wraps to two lines inside the button | Never |
| Where to start | n/a, built from data | n/a | n/a | Four boxes with one link each; "Interview soon" only while stage E has a lesson | Titles and text wrap; fewer columns as the width shrinks | Never |
| Common traps link, under the title | n/a | n/a | n/a | "Common traps to avoid", a text link | Wraps under the meta line | Never |
| Stage head | n/a | n/a | Storage blocked: the built count | Name, goal line, and "9 core lessons, 19 min" until one is read, then "3 of 9 core lessons read" | The goal wraps; below 60rem the count goes under the goal | Never |
| Module row | "Coming soon" in place of the link and counts | n/a | Storage blocked: no progress shown | Bar and "2 of 5 core lessons read", in the pass color when all are read; "0 of 5 core lessons read" when only its extended lessons are read; "Not started" once the reader has read a lesson elsewhere; nothing for a new reader | The summary wraps; below 60rem, and with 200% text at 1280, the counts and progress go under the title | n/a |
| Next in a row | Not shown on a module with no core lesson read, or with all of them read | Shown by the script; the rows below move down by one line | n/a | "Next: <lesson>, N min", the lesson Continue would give for this module alone: the next core lesson after the latest mark in it | The title wraps | Never |

### Decisions

| Decision | Reason |
|---|---|
| Rows, not cards: one bordered list per stage, one row per module | Mockup B of the Study redesign plan. A row reads in one pass, left to right: what the module is, how long it takes, how far the reader is. Cards in a grid broke that order across columns (aesthetic and minimalist design, Nielsen 8). |
| The title link covers the row; Next is the one other link, above it | One large target per module (Fitts's law), and the lesson link still works by mouse and keyboard. Only the Next link sits above the row link, so the rest of its line still opens the module (the #52 review found that strip dead to clicks). The tests click both. |
| A row counts core lessons only, with a bar and words | Every Study count follows the core path (Study redesign plan, D1). The bar is hidden from screen readers and the words carry the number (WCAG 1.4.1). |
| "Not started" only once the reader has read a lesson, and never on a module with a lesson read | For a new reader every row would say it, and twelve copies of the same words tell nothing (Nielsen 8). A module with only extended lessons read says "0 of 5 core lessons read", which is true where "Not started" was not (Nielsen 1). |
| Four "where to start" boxes, with the copy drafted in the plan | Readers arrive at different levels (Study redesign plan, D1 and D6). Kingsley accepted the draft to edit once it is live. Numbers and links come from data, so the copy cannot drift from the course. Two changes from the #52 review: the manual-to-automation box says to read stage B, since the tool modules need Framework design as well as Automation fundamentals, and the Interview soon box says what stage E holds instead of repeating its link. |
| Common traps to avoid is linked once, under the title | Under the title it is found by a reader who came to look things up, which the Study purpose names (practice and study plan, section 3). It is a text link, so Start stays the one filled button. The plan also put it in the Experienced engineer and Interview soon boxes; the #65 review found the same link three times on the first screen, which broke the boxes' one-link pattern and pushed stage A down 35px, so the boxes keep their one link. |
| The stage goal line from `study.ts` under each stage name | It says what a reader can do after the stage (Study redesign plan, PR 2). |
| Box links and row Next links are at least 24px tall to click, 44px below 60rem or on touch | 24px is the WCAG 2.5.8 minimum and 44px the platform size for touch. Padding with a negative margin keeps the text where it was. |
| From 60rem the stage count sits at a fixed place, over the rows' progress column | Its words change when the script runs. At a fixed place they move nothing, which the tests check at 1280 and 1024. |
| Start or Continue sits beside the title in a block of fixed width (20rem) and height, fills that block, and wraps its label inside the button | A long lesson title made the block wrap under the title once the script named the reader's lesson, and the page jumped about 75px at 1024px (layout shift 0.57 for 6 of 39 lessons). At its own width on the right edge, the button then still moved left by up to 150px. With the block fixed and filled, the band and the button have one layout for every label, which the tests check for all 84 lessons, core and extended, at 1280 and 1024. |
| Each count in the line under the title stays whole | At 1024 the line wraps, and "45 extended lessons, 117 min." split across two lines. Kept whole from 30rem up; below that the line is too short for it. |
| No space is kept for a row's Next line | Keeping a line on every row adds empty space for every new reader and without JavaScript. Measured for a returning reader: layout shift 0.01 to 0.013, from the rows under a module in progress, and none in the title band. 0.1 is the "good" limit in Core Web Vitals. |

Nothing here has been tested with real users.
## Study module page (`/study/<module>/`)

- Primary action: Start or Continue, naming the module's next lesson. It is the one filled button on the page.
- Task: decide whether to read this module, see what it teaches and what comes first, then start or go on.
- Built from mockup B (`docs/design/study-ux/b-2-module-playwright.html`). The Practice box came with PR 6 of the Study redesign plan, as one row per lesson rather than the mockup's list of items; the link to the module's common traps came with PR 9, above "When you finish". Checked at 1280 and 1024 px, with 200% text at 1280, by keyboard, with axe, in forced colors and without JavaScript. The phone checks that were there still pass; new phone work is out of scope (owner, 2026-12-01).

### State inventory

| Component | Empty | Loading | Error | Success | Partial or long | Disabled |
|---|---|---|---|---|---|---|
| Start or Continue | "Start: <first core lesson of the module>" with nothing read in it | Built as Start; the script names the reader's lesson and nothing moves | Storage blocked: as with nothing read | "Continue: <lesson>" and "2 of 5 core lessons read"; "(extended)" once every core lesson is read; "You have read every lesson in this module." at the end | The label wraps to two lines inside the button, in a block that keeps room for two lines and the count | Never |
| Outcomes | n/a, every module has 2 to 5 (content test) | n/a | n/a | "After this module, you can" and the list | Each item wraps at the reading width | n/a |
| Lesson row | n/a, a module page exists only once a lesson is written | n/a | Storage blocked: no Read marks | Number, title, one line, minutes, "Extended" on an extended lesson, "Read" once marked | The title and line wrap; with 200% text the number goes above the text | n/a |
| Read first | Not shown when no core lesson needs another module | n/a | Storage blocked: the built counts | Each module with "8 core lessons, 25 min", then "1 of 8 core lessons read" | Titles wrap | n/a |
| Common traps link | Not shown when no lesson of the module has `habits` entries | n/a, built with the page | n/a | "Common traps to avoid in <module title>", one text link to the module's section of the common traps page | The text wraps; 2 of 12 modules have the link today | n/a |
| Practice | Not shown when no item names a lesson of the module and its lessons list no topic with questions or problems; the topic links alone, without "By topic", when no item names one | n/a, built with the page | n/a | "By lesson": each lesson that items name, in lesson order, as one link to the lesson's Practice this: its title, " (extended)" after an extended lesson's, and "2 questions, 5 problems" on the line under it; then "By topic": one link to the practice list over all the module's topics and one per question topic | 2 to 8 lesson rows today; 316 to 972px at 1280 by 720, and every box ends above the end of the text at 1280 and 1024 | n/a |
| Already know this? | Not shown on the last module | n/a | n/a | "Skip to <next module>" | The title wraps | n/a |
| When you finish | n/a | n/a | n/a | The extended lessons not read yet, then "Next module: <title>"; on the last module, "That is the end of the course." and Back to Study | No extended list on a module without one, or once they are all read | n/a |

### Decisions

| Decision | Reason |
|---|---|
| No left nav on the module page | The page itself lists the module's lessons, so the nav listed them a second time (Study redesign plan, D10). The nav stays on lesson pages, where a reader who arrives from a search or a question needs the other lessons of the module. |
| The lesson list is the landing's row list | The landing's rows lead here, and the page keeps their shape, so the click does not change the page's look on the way in (D10, consistency, Nielsen 4). |
| Start or Continue sits at the top of the side column, and comes first in the page | It is the page's next step and the one filled button. First in the page, it is the first stop after the title for Tab, and it stays above the text when the column goes under it, as with 200% text at 1280. |
| Read first comes right after Start in the page; Already know this? comes after the text | A box called Read first belongs before the lessons, so a screen reader and Tab reach it before them, and with 200% text at 1280 it sits above the text (PR 4 review: it had been 3942 px down a 4564 px page). Already know this? is for a reader who is leaving the module, so it comes after the text, with only Practice after it. Beside the text both sit in the column under Start. |
| Start or Continue uses the landing's words and block | "Start: <lesson>" names where the button goes, as on the landing (Nielsen 4). The block keeps room for a two-line label and the count, so the script moves nothing (measured layout shift 0 at 1280 and 1024). |
| The meta line gives the extended minutes: "5 core lessons, 18 min. 3 extended, 9 min." | The full count form for the module page (D10 item 4, as the plan's Changes log settles it). The landing rows keep the shorter form. |
| The stage is a breadcrumb between Study and the module, on the module page and on its lessons | A reader from a lesson or a search sees where the module sits and can go to its stage on the landing (Nielsen 1), and the path reads the same on both pages (Nielsen 4). |
| The skip rule is built from the counts | "Read the 5 core lessons in order, 18 min. The 3 extended lessons go deeper." stays true when lessons change. It repeats the landing's legend in this module's numbers. |
| Read first lists modules, not lessons | D6: the distinct modules that hold a prerequisite of this module's core lessons, each with its core progress. A list of the lessons themselves ran to seven links for Playwright in the mockup. |
| When you finish has the id `finished`, and Finish on a module's last lesson goes there | A module has an end the reader can see, with where to go next (D5, Nielsen 1). Only the extended lessons not read yet are listed, so the list shrinks as the reader goes. |
| The last module ends the course and names no next module | "That is the end of the course. Back to Study shows what you have left to read." ends it the same way for a reader who read everything and one who skipped half, and Back to Study is where their progress shows. A count of the course's lessons there stated a fact without ending anything (PR 4 review). |
| "Already know this?" links to the next module | D5: a reader who knows the module can pass it without reading the list. |
| One link to the module's section of the common traps page, after the lessons, and no entries | D8 (revised 2026-12-03) and the plan's open question 5. The #65 review measured the full pairs at up to 1,842px on a module page at 1024, and three parts are longer than two. One link keeps the module page about its lessons (aesthetic and minimalist design, Nielsen 8) and still leads to the habits. It sits where the list was, after the lessons and before When you finish, in the text column, so the side column is unchanged. |
| The link names its module: "Common traps to avoid in Playwright with TypeScript" | Read alone, in a screen reader's list of links, it still says where it goes (WCAG 2.4.4). A module whose lessons have no entries has no section on the common traps page, so it gets no link, and `links.spec.ts` fails on a link to a missing fragment. |
| Practice comes last, after Already know this? | Practice is what a reader does after the lessons, so a screen reader, Tab and the one-column layout reach it after the text. It is the longest box, up to 972px, so last it leaves Already know this? near the top of the column, at 500px on Playwright. |
| Practice has one row per lesson that items name, linking to that lesson's Practice this, with its counts | With every folder tagged, a flat list of the items ran 2,156 to 3,451px on the five busiest modules and ended up to 2,183px below the text, with nothing saying which lesson an item belongs to (review of #59). The lesson already lists its items, and D7 sends readers there, so the module page says where the practice is and how much: Test design went from 3,451 to 932px. "Show all" was dropped because it keeps a flat list with no lesson context and adds a control; grouping the items under each lesson made the box longer still. The plan's Changes records the new D7 wording. |
| The counts go on the line under the lesson title, inside the row's link, and name only the kinds the lesson has | The line under the title is the Read first box's pattern, so the column reads one way. Inside the link, they give it a name, "Defect reports, 4 questions, 12 problems", that differs from the lesson list's link to the same lesson, which opens it at the top; a screen reader's list of links showed the same title twice with two destinations (re-review of #59). A hidden comma separates title and counts when read aloud. "4 questions" alone says the lesson has no problems without a "0 problems" to read past. |
| A row for an extended lesson says " (extended)" after its title | The nav, the pager and the lesson list mark extended lessons, so a reader on the core path knows before following a row that it opens one (consistency, Nielsen 4). It was 5 of 8 rows on API and data. |
| "By lesson" and "By topic" head the two lists | The lesson rows are chosen for these lessons; the topic links are wider and repeat what each lesson's Practice this offers, so they come second. The two headings tell a screen reader and a scanning eye which list is which (WCAG 1.3.1). |
| A lesson's Practice this has no limit while it fits on one screen | The plan's PR 7 rule folds a list only once it passes one screen. The tallest is SQL joins and aggregates, 650 of the 664px below the header at 1280 by 720, so a test fails on the tag that takes any lesson past it. |
| The side column names no grid areas | With areas, a module without Read first kept an empty row whose gaps doubled the space between Start and the next box (PR 4 review, measured on `/study/testing-foundations/`). Rows in page order leave any empty row at the end, where it shows nothing; a test checks one gap between every two boxes. |
| Side, finish and pair lesson links are at least 24px tall, 44px below 60rem or on touch | WCAG 2.5.8 and the platform size for touch, as on the landing. |
| No `aside` for the side column | An `aside` inside `main` is a complementary landmark that axe's best-practice rules flag. Each box is a section named by its heading. |

Nothing here has been tested with real users.

## Lesson links (question, problem and solution pages, and each lesson's Practice this)

- Primary action: on a question, problem or solution page, answering or solving stays primary; "Study this" is the way out to the lesson for a reader who cannot. On a lesson, the items under Practice this are the way to check it.
- Task: get from an item you could not answer to the lesson that teaches it, and from a lesson to the items that test it (Study redesign plan, D7).
- Live path, checked by a test: the question `playwright/web-first-assertions`, Study this, the lesson's Practice this, and back to the question.
- Checked at 1280 and 1024 px, with 200% text at 1280, by keyboard, with axe, in forced colors and without JavaScript. Phones are out of scope (owner, 2026-12-01).

### State inventory

| Component | Empty | Loading | Error | Success | Partial or long | Disabled |
|---|---|---|---|---|---|---|
| Study this, on a question, problem or solution page | Not shown when the item names no lesson: 194 of 438 items today | n/a, built with the page | n/a: the build fails on a `lesson` that names no written lesson | "Study this: <lesson title>, N min, in <module title>", the title a link to the lesson | The line wraps under the title; long words break | n/a |
| Practice this, items, on a lesson | Not shown when no item names the lesson; the topic buttons stay as they were | n/a | n/a | "Questions" and "Problems", each by title, problems with ", N min", then "By topic" over the buttons | Titles wrap; SQL joins and aggregates lists the most, 17 items, 650 of the 664px below the header at 1280 by 720 | n/a |

### Decisions

| Decision | Reason |
|---|---|
| Study this sits under the title and its meta, in the title band, before Back to questions or Back to exercise | It is about the item, so it reads after the title; it is a way out, so it sits with the band's other way out. In the page it comes after the breadcrumb and before the band's button, so Tab reaches it there. The plan left the place to iko-flow. |
| It is a sentence with one link, not a button | One filled button per page stays the page's own action, and an outline button would compete with Back to questions. The link is in a sentence, so WCAG 2.5.8's inline exception covers its 17px height. |
| The line names the minutes and the module | A reader deciding whether to leave a question sees the cost (3 min) and where the lesson sits before they follow it (Nielsen 1). |
| An item without a lesson shows nothing | D7: no "No lesson yet" line. Topic matching would guess, and an empty promise is noise on 194 item pages. |
| The solution page shows its problem's line | A reader who opened the solution is the one most likely to need the lesson. |
| A lesson's items come before its topic buttons, under "By topic" once both show | D7. The items were chosen for this lesson; the buttons are the wider pool. The h3 headings keep the two apart for a screen reader (WCAG 1.3.1). |
| Items are listed by title, questions first | D7 says by title. Questions first, as the module page counts them, so the two pages agree (Nielsen 4). |
| No "From Practice" box or row marker | D7 leaves them out: Back and the lesson's own list give the way back. Add one only if a reader is seen to get lost. |

Nothing here has been tested with real users.

## Common traps to avoid (lessons, module pages and `/study/common-traps/`)

- Users: the Study readers above. On the common traps page, mostly experienced engineers checking how they work and people reviewing before an interview.
- Task: on a lesson, leave with a question to ask in work the lesson never mentions. On the common traps page, scan many traps and open the lesson behind one that rings a bell. On a module page, find the module's traps without them lengthening the page.
- Primary action: none on a lesson's section, which is reading. On the common traps page, an entry's lesson link. On a module page, its one link to the module's section of the common traps page.
- Source: each lesson's `habits` frontmatter, 1 to 3 `{ habit, ask, why }` entries (Study redesign plan, D8). The field names stay, and only the words on the page changed on 2026-12-05. Three core lessons have one entry each today, Kingsley's approved examples. The other lessons keep their old `mistakes` pairs, which show nowhere, until PR 13 and PR 14 rewrite them.
- Kingsley chose the framing on 2026-12-05, after #68 went live: "The habit" read as a habit to build, not something to avoid. The page title, the lesson's section heading and the landing link are "Common traps to avoid", at `/study/common-traps/`. The module page keeps its single link (open question 5).
- `/study/habits/`, the page's address for its first two days, is a static page in `public/study/habits/index.html`. A script sends a reader on with the `#module` fragment the module pages of those two days linked to. Without JavaScript a meta refresh sends them to the top of the page, and the link works where a browser blocks both.
- Checked at 1280 and 1024 px, with 200% text at 1280, at 320px for reflow, by keyboard, with axe, in forced colors and without JavaScript. Phones are otherwise out of scope (owner, 2026-12-01).
- The recap move (D9, "Use it when" and "Avoid it when" into an "In short" section beside the traps) waits for Kingsley's answer to the plan's open question 1. Until then the recap stays in the top box.

### State inventory

| Component | Empty | Loading | Error | Success | Partial or long | Disabled |
|---|---|---|---|---|---|---|
| Common traps to avoid, on a lesson | No heading or section when the lesson has no `habits`, as on every lesson still on `mistakes` and every extended lesson | n/a, built with the page | n/a: the content test fails on a lesson with 0 or more than 3 entries, or an entry without all three parts | "Common traps to avoid", then each entry as "Common trap" in the trap callout, "Ask yourself instead" in the plain callout, "Why it matters" | 1 to 3 entries. One entry today, 254px tall at 1280 by 720 and at 1024, 503px with 200% text. The parts stack in a lesson's column | n/a |
| Common traps page | "No lesson lists its common traps yet." with Back to Study | n/a | n/a: the build fails if a module is named `common-traps` or `habits` | The line "Not a full list. Each trap comes with a question to ask instead and why it matters.", the Modules jump list, then each stage with entries, each module with entries, its entries with "Lesson: <title>" | Only stages and modules with entries show: 2 stages, 2 modules and 3 entries today, 1,257px long (1.7 screens at 1280 by 720, 1.6 at 1024 by 768, 4.2 with 200% text). The question sits beside the trap at 1280 and 1024, with why it matters under both, and under the trap with 200% text and at 320px | n/a |
| Modules jump list | Not shown when no lesson has entries | n/a | n/a | One link per listed module, in course order, to its heading. Each module's entries end with "Back to modules", which returns to it | Three columns at 1280, fewer as the width shrinks | n/a |
| Old address `/study/habits/` | n/a | Sends the reader on at once | Script and refresh blocked: "This page moved to Common traps to avoid." with the link | Lands on `/study/common-traps/`, at the `#module` it was given when JavaScript runs, at the top without it | n/a | n/a |

### Decisions

| Decision | Reason |
|---|---|
| Each entry shows three labelled parts: "Common trap", "Ask yourself instead", "Why it matters" | Kingsley's labels of 2026-12-05. "The habit" read as something to build. "Common trap" says the first part is the thing to avoid, and "instead" ties the question to it. |
| "Common trap" is in the trap callout a question page uses for "The trap" | A reader who used Questions already knows that amber edge and tint as "this is the weak move" (consistency, Nielsen 4), so the trap reads as wrong at a glance. Kingsley asked for that tone. It replaces the plan's earlier advice to keep the trap look for interview answers, which the framing makes moot. No new colour or token. |
| "Ask yourself instead" is in the plain callout, in larger text | The question is the part a reader should leave with (D8), so it keeps the emphasis: the plain green callout that Questions and Progress use, with its text at `--type-20`. Green beside amber reads as the better move beside the trap. |
| The labels carry the meaning, not the colours | Forced colors drop both tints, and the two callouts then differ only by their words. "Common trap" still says which part is the trap, and each callout keeps its edge (WCAG 1.4.1). A test checks the edge in forced colors. |
| The labels are text, not headings | Three headings an entry would bury the page's outline of stages and modules. A screen reader reads each label and its text, in order, as one list item. |
| When the list is at least 48em wide, the question sits beside the trap and why it matters runs under both, no wider than `--prose`. Below that the parts stack | The eye meets trap, question, why, the order a screen reader and Tab read them (WCAG 1.3.2). Why it matters holds the better action, so it must not come before the question (review of #68). The two callouts share the row's height, so they read as a pair. The `--prose` cap keeps why it matters near 74 characters a line. In a lesson's 72ch column two columns would be about 330px each, so there it stacks. 48em follows the text size, so 200% text stacks it too. |
| On a lesson, the section is the last before Sources | D9 puts it in "In short" right before Sources, after the example, What changed and any dispute. Built there now, the recap move only adds Use it when and Avoid it when beside it under one heading. |
| Each entry on the common traps page ends with "Lesson: <title>", the title a link to the lesson's top | D8: every entry links back to its lesson, where the reason is explained. The label puts the link in context for a screen reader (WCAG 2.4.4). An extended lesson's link would say " (extended)", as the Practice rows do. |
| The page groups by stage, then module, in course order, with a jump list of modules at the top | D8 and the plan's PR 9. Course order keeps a module where the landing puts it (Nielsen 4). The jump list is short today and saves scrolling once every core lesson has entries. It is a nav named Modules, and each target heading lands below the sticky header. |
| The page lists every lesson's entries, not only core lessons' | When extended lessons get entries (open question 3) they show here with no change. |
| The page is "Common traps to avoid" at `/study/common-traps/`, and the build fails on a module named `common-traps` or `habits` | Kingsley's name (2026-12-05). The line under the title says plainly that the list is not complete, as he asked the heading to. A module with either name would have the URL of this page or its old address. |
| The old address is a static page with a script, a meta refresh and a link, not a server redirect | GitHub Pages serves only static files. The script runs first and keeps the `#module` fragment, which a meta refresh drops (review of #69). Astro's own `redirects` setting writes the same kind of page, but without the `/pom-proof` base in its target and without a language, so the page is written by hand with `lang="en"`, a title, `noindex` and a canonical link. The refresh has no delay, and axe's `meta-refresh` rule passes the page. |
| Each module's entries end with a "Back to modules" link to the jump list | #65's page ran about 12 screens at 1280 with 43 pairs, and three parts are longer, so without it the way back to the list was scrolling or Home (review of #65, user control and freedom, Nielsen 3). It lands the Modules heading below the sticky header, as the jump list's own links do. |

## Study module list (beside the text on `/study/<module>/<lesson>/` lesson pages)

- Primary action: go to another page or module of the course. The primary action of the page itself stays reading, so the list never takes the first screen on a phone.
- Task: see where this page sits in the course and how much is read, then open another one.

### State inventory

| Component | Empty | Loading | Error | Success | Partial or long | Disabled |
|---|---|---|---|---|---|---|
| Stage row | "Coming soon" when none of its modules has a page; "9 core lessons" when none is read | n/a, built with the page; the Read counts are set before DOMContentLoaded | Storage blocked: the number of core lessons | "3 of 9 read", core lessons only; an extended lesson's mark changes no count | The name wraps, with the count and chevron on its first line; on a phone with enlarged text the count goes below the name | Never |
| Stage row, closed, with the current module in it | n/a | n/a | n/a | Bar, tint and name in the current row's colors | As above | Never |
| Module row | "Coming soon" in place of a link when it has no lesson | n/a | n/a | Link; the current one has the bar and lists its lessons | The title wraps inside its own space | n/a |
| Lesson row | n/a | n/a | Storage blocked: no Read mark | "Read"; "(extended)" after the title of an extended lesson, as in the pager | Read goes below a title whose longest word cannot fit beside it | n/a |
| List | n/a | n/a | Without scripts: the whole list, unscrolled | The current module and page on screen at load | Scrolls itself from 60rem, and keeps to the room it has in the window | n/a |

Forced colors: the bar is a border, and only the current rows have one, so it is the one mark that stays.

### Decisions

| Decision | Reason |
|---|---|
| Stages fold, and only the one being read is open at load | The current module and page are on screen at every laptop size wherever they are in the course (visibility of system status, Nielsen 1). |
| Native `details` and `summary` | Keyboard, the expanded state and find in page work without a script, and so does the list itself. |
| A stage that opens scrolls the list just far enough to show its modules, with its own row still in view | Opening one near the list's edge otherwise showed nothing new (Nielsen 1). The row stays, so the pointer and focus keep their place. |
| The list grows into the room the page frees as it scrolls, up to the end of the text | A list sized for the title band left that space empty once the band had scrolled away. Past the end of the text it would be pushed up under the header and hide focused rows (WCAG 2.4.11). |
| A closed stage with the current module in it looks like a current row | Folding the list keeps the answer to "where am I" (Nielsen 1), by a bar as well as color (WCAG 1.4.1). |
| Stage names in normal case, bold, at the size of the links under them | The look is iko-palette's (2026-11-30). |
| Below 60rem the list is one closed disclosure above the text, and its rows are 44px tall | On a phone the text comes first; 44px is the platform size for touch, above the 24px of WCAG 2.5.8. |
| On a phone with enlarged text a stage's count goes below its name | Beside it, "Foundations" and "Automation" broke inside the word at 320px with 200% text (WCAG 1.4.4, 1.4.10). |
| A stage counts core lessons only, and once one is read says "1 of 9 read" without "core lessons" | Every Study count follows the core path (Study redesign plan, D1). The idle text already names the unit, and the long form pushed the stage name onto two lines in the rail. |

## Study lesson pager (`/study/<module>/<lesson>/`)

- Primary action: go on to the next core lesson. Next, or Finish on a module's last lesson, is the one filled button on the page.
- Task: read the lesson, then go on without first having to mark it read.
- Read rule: a plain click on Next, an optional extended lesson or Finish marks the lesson read before the browser leaves, unless it is read already, so the first date stays. Opening the link in a new tab or window marks nothing. Without JavaScript nothing is marked. Mark as read stays for a reader who stops here.
- Checked at 1280 and 1024 px, by keyboard, with axe, in forced colors and without JavaScript. The phone checks that were there still pass; new phone work is out of scope (owner, 2026-12-01).

### State inventory

| Component | Empty | Loading | Error | Success | Partial or long | Disabled |
|---|---|---|---|---|---|---|
| Previous | None on a module's first lesson; Next then takes the whole row | n/a, built with the page | n/a | The lesson before in the module, of either level; "<title> (extended)" when it is an extended lesson | The title wraps | Never |
| Next | n/a | n/a | Storage blocked or marks from a newer version: the link still opens the lesson, and nothing is marked | "Next: <title>", the next core lesson in the module; on an extended lesson, the next lesson in file order | The title wraps inside the button | Never |
| Finish | n/a | n/a | As Next | "Finish <module>", which opens the module page, when the module has no later lesson to go to | As Next | Never |
| Optional, extended | Not shown when no extended lesson comes before the next core one | n/a | As Next | "Optional, extended: <title>" under Next or Finish, one per lesson | Each title wraps | Never |
| Mark as read | n/a | n/a | "The browser could not save this." with what to check, as before | "Read on <day>" and Mark as unread | n/a | Never |

### Decisions

| Decision | Reason |
|---|---|
| Next is the core path, and the extended lessons between are offered under it | 39 of the 84 lessons make a course a reader can finish; the other 45 go deeper (Study redesign plan, D1). Listing them keeps them one click away without making them the default (progressive disclosure). |
| The pager stays inside the module, and its end is Finish | A module that ran on into the next one had no end a reader could see (visibility of system status, Nielsen 1). |
| Next marks the lesson read; Mark as read is an outline button | Readers who moved on with Next and never pressed Mark as read had no progress (Study redesign plan, D2). One filled button per page keeps the next step clear (consistency, Nielsen 4). |
| A failed write never stops the link | Losing a mark costs less than a link that does nothing (help users recover, Nielsen 9). |
| On a phone the button's side padding is the 8px step, not 12px | At 320px with 200% text the 12px padding broke "synchronisation" inside the word (WCAG 1.4.4, 1.4.10). |
| Previous says "(extended)" when it lands on an extended lesson | Next skips extended lessons and Previous does not, so without the word a reader on the core path lands somewhere Next never sent them (match to the real world, Nielsen 2). |

## Progress (`/progress/`)

- Primary action: start the next thing to do, a review or a Study lesson. Export, Import and Reset are beside and below, because they are rare and Reset cannot be undone.
- Task: see how far practice, reviews and Study reading have come, then go on with one of them.
- Phones are out of scope for further development (owner, 2026-12-01). The page is checked at 1280 and 1024 px.

### State inventory, Study line

| State | What shows |
|---|---|
| Before the script runs, and without JavaScript | "39 core lessons" and Open Study, which goes to `/study/`. The count is built with the page, so its line has the same height before and after. |
| Nothing read | "0 of 39 core lessons read" and "Start: <title>", which opens the first core lesson. |
| Some read | "2 of 39 core lessons read" and "Continue: <title>": the first unread core lesson after the latest core mark (the core lesson furthest along on that date), else the first unread core lesson. A reader who started at stage E stays in stage E. |
| Only extended lessons read | "0 of 39 core lessons read" and "Continue: <title>". Extended marks are kept and show as Read, but never count (Kingsley accepted this, 2026-12-02), and they never move Continue. |
| Every core lesson read | "39 of 39 core lessons read" and "Continue: <title> (extended)", the first unread extended lesson. |
| Everything read | "39 of 39 core lessons read" and Open Study. |
| Marks for lessons that no longer exist | They count for nothing and no link goes to them. They stay saved, travel in an export, and apply again if the lesson comes back. |
| A newer version of the site saved the marks | "39 core lessons" and Open Study, because this page cannot read them. Export leaves them out and says so. An import that would replace them is refused and says why. |
| The saved marks are damaged | "0 of 39 core lessons read" and "Start: <title>". Export leaves them out and says so. |
| The file holds marks from a newer version | Nothing is imported. The message says to reload and import again. |
| No written Study lessons, or Study out of the header | The line is not shown. |
| Storage blocked | "0 of 39 core lessons read", as the other numbers show 0. |

### Decisions

| Decision | Reason |
|---|---|
| Study is a second callout beside the review queue, in its style | Both answer "what next", so a reader finds them the same way (consistency, Nielsen 4; Jakob's law). Beside it, not below, so nothing under them moves down. |
| One short line and one link, no page title | Kingsley asked for a short line and no clutter. The page it opens shows its own title. |
| "Start: <title>", then "Continue: <title>", then Open Study | The label says what the link does now and names the lesson it opens (match to the real world, Nielsen 2; recognition rather than recall, Nielsen 6), and the link always goes to a lesson that exists. The Study landing uses the same words and the same rule for the same link (consistency, Nielsen 4). |
| Continue follows the latest mark, not the first gap | The first gap sent a reader who skipped ahead back to stage A every time (Study redesign plan, D4). The first unread core lesson is still where Continue goes once nothing is left after the latest mark. Limit: a mark stores only the day, so among marks made on the same day the lesson furthest along wins. A reader who reads in stage E and then lesson 1 of stage A on the same day is sent on in stage E; once they mark a lesson on a later day, Continue follows that one. A time of day would need a new stored format (D3 keeps version 1). |
| Only core marks move Continue | When you finish offers a module's extended lessons from the first visit. With extended marks as the anchor, a reader who read lessons 1 and 2 of Playwright and then opened an extended lesson from there got "Continue: Traces, reports and retries", skipping core lessons 3 and 4 (PR 4 review). |
| Read marks are an optional part of the file, and Import says how many it brought | The format stays version 1, so older files still import and keep the current marks. The count answers "did it work" (visibility of system status, Nielsen 1). |
| Import replaces marks, and Reset keeps them | Import replaces attempts, ratings and sets in the same way, and Reset never covered sets. The Reset dialog says what stays, and the message after it names what was deleted, because "Progress reset" beside a Study count that did not change would look like a fault (Nielsen 1, 5). |
| The message after Export, Import and Reset is under the buttons, and comes into view with them | Under the paragraph it was below an 800px window, so a click showed nothing (visibility of system status, Nielsen 1). Weak topics push the buttons down the page and Reset shortens it, so the place alone was not enough. The buttons come along so that the focused one is clear of the header (WCAG 2.4.11), and the heading above them so that it is not cut. A message said again is announced again. Nothing scrolls when both are on screen already. |
| One line is kept free under the buttons | A message of one line, such as "Progress exported.", then moves nothing. Longer ones move the paragraph down, because keeping four lines free would leave a hole. |
| Export says when the read marks are not in the file | "Progress exported" alone would let a reader rely on a backup without them (visibility of system status, Nielsen 1). It says what to do next (Nielsen 9). |
| An import is refused, not merged, when a newer version saved the marks | Replacing them would lose marks this version cannot read. Nothing else in the file is written, and the message says to reload (help users recover, Nielsen 9). |

Nothing here has been tested with real users.

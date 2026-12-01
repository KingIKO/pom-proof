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

## Study module list (beside the text on `/study/*` module and reading pages)

- Primary action: go to another page or module of the course. The primary action of the page itself stays reading, so the list never takes the first screen on a phone.
- Task: see where this page sits in the course and how much is read, then open another one.

### State inventory

| Component | Empty | Loading | Error | Success | Partial or long | Disabled |
|---|---|---|---|---|---|---|
| Stage row | "Coming soon" when none of its modules has a page; the number of pages when none is read | n/a, built with the page; the Read counts are set before DOMContentLoaded | Storage blocked: the number of pages | "3 of 12 read" | The name wraps, with the count and chevron on its first line; on a phone with enlarged text the count goes below the name | Never |
| Stage row, closed, with the current module in it | n/a | n/a | n/a | Bar, tint and name in the current row's colors | As above | Never |
| Module row | "Coming soon" in place of a link when it has no page | n/a | n/a | Link; the current one has the bar and lists its pages | The title wraps inside its own space | n/a |
| Page row | n/a | n/a | Storage blocked: no Read mark | "Read" | Read goes below a title whose longest word cannot fit beside it | n/a |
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

## Progress (`/progress/`)

- Primary action: start the next thing to do, a review or a Study page. Export, Import and Reset are beside and below, because they are rare and Reset cannot be undone.
- Task: see how far practice, reviews and Study reading have come, then go on with one of them.
- Phones are out of scope for further development (owner, 2026-12-01). The page is checked at 1280 and 1024 px.

### State inventory, Study line

| State | What shows |
|---|---|
| Before the script runs, and without JavaScript | "62 pages" and Open Study, which goes to `/study/`. The count is built with the page, so its line has the same height before and after. |
| Nothing read | "0 of 62 pages read" and Start reading, which opens the first page. |
| Some read | "2 of 62 pages read" and Continue reading, which opens the first unread page in reading order, so a gap comes before later pages. |
| Everything read | "62 of 62 pages read" and Open Study. |
| Marks for pages that no longer exist | They count for nothing and no link goes to them. They stay saved, travel in an export, and apply again if the page comes back. |
| A newer version of the site saved the marks | "62 pages" and Open Study, because this page cannot read them. Export leaves them out and says so. An import that would replace them is refused and says why. |
| The saved marks are damaged | "0 of 62 pages read" and Start reading. Export leaves them out and says so. |
| The file holds marks from a newer version | Nothing is imported. The message says to reload and import again. |
| No written Study pages, or Study out of the header | The line is not shown. |
| Storage blocked | "0 of 62 pages read", as the other numbers show 0. |

### Decisions

| Decision | Reason |
|---|---|
| Study is a second callout beside the review queue, in its style | Both answer "what next", so a reader finds them the same way (consistency, Nielsen 4; Jakob's law). Beside it, not below, so nothing under them moves down. |
| One short line and one link, no page title | Kingsley asked for a short line and no clutter. The page it opens shows its own title. |
| Start reading, then Continue reading, then Open Study | The label says what the link does now (match to the real world, Nielsen 2), and the link always goes to a page that exists. The Study landing uses the same words for the same link (consistency, Nielsen 4). |
| Read marks are an optional part of the file, and Import says how many it brought | The format stays version 1, so older files still import and keep the current marks. The count answers "did it work" (visibility of system status, Nielsen 1). |
| Import replaces marks, and Reset keeps them | Import replaces attempts, ratings and sets in the same way, and Reset never covered sets. The Reset dialog says what stays, and the message after it names what was deleted, because "Progress reset" beside a Study count that did not change would look like a fault (Nielsen 1, 5). |
| The message after Export, Import and Reset is under the buttons, and comes into view with them | Under the paragraph it was below an 800px window, so a click showed nothing (visibility of system status, Nielsen 1). Weak topics push the buttons down the page and Reset shortens it, so the place alone was not enough. The buttons come along so that the focused one is clear of the header (WCAG 2.4.11), and the heading above them so that it is not cut. A message said again is announced again. Nothing scrolls when both are on screen already. |
| One line is kept free under the buttons | A message of one line, such as "Progress exported.", then moves nothing. Longer ones move the paragraph down, because keeping four lines free would leave a hole. |
| Export says when the read marks are not in the file | "Progress exported" alone would let a reader rely on a backup without them (visibility of system status, Nielsen 1). It says what to do next (Nielsen 9). |
| An import is refused, not merged, when a newer version saved the marks | Replacing them would lose marks this version cannot read. Nothing else in the file is written, and the message says to reload (help users recover, Nielsen 9). |

Nothing here has been tested with real users.

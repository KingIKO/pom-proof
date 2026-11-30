# UX record: POM Proof

Users, tasks, and per screen the primary action, states, and decisions with their reasons. Look and feel live in `.notes/redesign-plan.md` and `src/styles/tokens.css`. Add a screen here when its flow changes.

## Users and top tasks

- A QA engineer practising for interviews (inferred from the role tabs and problem kinds in `.notes/redesign-plan.md`, not confirmed with users), working alone, on a laptop and sometimes on a phone.
- Top tasks: solve a practice problem and see why an answer fails; read a study page; review interview questions.

## Locator problems (`/practice/locator/*`)

- Primary action: Submit a locator.
- Task: write one locator that finds exactly the target on the original page and on every variant, then see which variant failed and why, by comparing that variant's HTML with the target it expects.

### State inventory

| Component | Empty | Loading | Error | Success | Partial or long | Disabled |
|---|---|---|---|---|---|---|
| Locator input | No placeholder; hint says which syntax to use | n/a | Invalid syntax: the preview status shows the parse error | n/a | One line, scrolls inside the field | Never |
| Submit | Enabled | "Checking…", `aria-disabled`, keeps focus, ignores repeats | Enabled | Enabled | n/a | Never truly disabled |
| Result panel | Nothing before a submit | "Checking…" status | Not graded (unparseable locator) | Pass or Fail per fixture with the count | Lists one line per fixture that missed | n/a |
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
| Submit beside the input, not below it | Saves the height of a separate button row above the fixture. At 1280 x 800, after a failing submit, the open preview starts 624 to 762 px down across the 30 problems, so a learner scrolls to see all of it. |
| Submit keeps focus while grading | A disabled focused button drops focus to the page body, which breaks the keyboard path (WCAG 2.4.3). |
| HTML never wraps; it scrolls sideways | A tag wrapped mid-token reads as two elements; owner's instruction, exception to the readable-code rule. |
| `translate="no"` on the HTML | Browser translation would change the text a text locator must match. |

### Walkthrough of the top task, 2026-11-30

`find-backup-status` with `//ul/li[1]/span`, fresh load, keyboard only, nothing scrolled by the script. The four questions are: will the user try this, will they notice the control, will they connect it with the effect, and will they see progress.

| Step | 1280 x 800 | 360 x 760 |
|---|---|---|
| Type a locator | Yes to all four: the field and the original's preview are both in view. | The field is in view, and the live matches in the preview are in view below it. |
| Submit | Yes to all four: the result, the tabs and 104 of 145 px of the open preview are in view. | Progress is seen in the result panel only. The tabs and the preview are off screen, and nothing on screen says they are below. |
| Find what failed | The open tab and its Fail text are in view. The HTML is off screen. | The learner has to scroll past the result panel. |
| Compare the HTML | Tab goes to the open tab, Compare, then the HTML, and each scrolls into view. | The same. |

Nothing here has been tested with real users.

# Study writers: brief for every writer

Worktree C:\Users\Owner\Desktop\_Projects\pom-proof-study-ab, branch `study-stage-ab`. Five writers work here at once, each only in its own files. Never touch other worktrees. Do not commit.

Owner's request: "a study section that contains proper information on all things QA: best practices, framework designs, data handling, how to set up a test, page object models, fixtures... no formal guide for how things are done in 2026... digestible chunks I can actually use for studying... explain what it is, how to implement it, why it's good, why it's not... I don't want to be overwhelmed." He is preparing for QA/SDET interviews.

## Read first
1. `.notes/practice-study-plan.md` section 4 (page format, word limits, recap rule, validation).
2. `.notes/plain-language-rules.md` (enforced by test: 25 words or fewer per sentence, no semicolons, short paragraphs, terms explained at first use).
3. The two finished pilot pages, which are the model: `content/study/framework-design/page-object-model.md` and `content/study/framework-design/parameterised-tests.md`. Match their shape, tone and depth.
4. Your concepts in `.notes/study/topic-map.json` (definition, practice, tradeoffs, prerequisites, sources, slug) and `.notes/study/research-brief.md` (what changed recently, where experts disagree, risks).

## Rules
- File name = the concept's `slug`, in `content/study/<module slug>/`. `prerequisites` must match the map exactly. `order` follows the map's concept order.
- Cite only URLs from that concept's `sources` in the map, with the map's type. Fetch each source you rely on and check every factual claim against it. Do not trust the map's summary alone; where the map says something you cannot find in the source, leave it out.
- Original wording. Never copy sentences from sources. Never open sdetrole.com or qaladder.org.
- Where experts disagree (research brief), use `expertsDisagree` with both sides and the condition under which each holds. Pick no winner where the evidence picks none. Date-stamped facts go in `whatChanged` with `checked: 2026-11-27`.
- Code examples: Playwright TypeScript first; Python (pytest/Playwright or Selenium) and Java (Selenium 4 + JUnit 5, or REST Assured) where they help. Code must be correct and runnable with obvious imports added. Prefer one example per page. Tool-neutral concepts may use a short example or none.
- `practiceTopics`: only topics that exist on problems and actually fit the page (omit if none). `questionTopics`: matching question topics.
- Explain for an interview: what it is, how it works, why it helps, when not to use it, the trade-off an interviewer will probe.

## Common traps to avoid (the `habits` list)
- The page shows each entry as "Common trap" (`habit`), "Ask yourself instead" (`ask`) and "Why it matters" (`why`), under "Common traps to avoid" (owner, 2026-12-05).
- Use the optional `habits` list for one to three `{ habit, ask, why }` entries. An entry shapes how the reader thinks, so it must apply to situations the lesson does not mention. One entry is normal. Write a second only for a different habit.
- `habit`: name the wrong behaviour plainly, in one sentence that starts with an "-ing" word. The page labels it a trap, so write the thing to avoid, never a habit to build. Use the lesson's subject words. Name no product, screen, data value or code. Keep examples in the lesson body.
- `ask`: write one question the reader can ask at work. Use no code.
- `why`: write one to three sentences. Say what the thing is for, then the better action that follows. You may state a fact about the tool when the sources support it.
- Test the entry: name one situation outside the lesson's example where the same habit and question apply. If you cannot, leave the entry out and report the lesson.
- Check every claim against the lesson's `sources`. If you need another source, add it from that concept's `sources` in `.notes/study/topic-map.json` with the same type.
- Treat the topic map's `practice` and `tradeoffs.avoid_when` as starting notes. Check them against the sources before using them.
- Avoid restating `avoidWhen` or copying from the lesson body. Keep every part in plain language and never suggest a fixed wait.
- In review, record the source URL, the supporting passage and the outside situation for each entry.

Examples the owner approved on 2026-12-03, under the page labels of 2026-12-05:

| Common trap (`habit`) | Ask yourself instead (`ask`) | Why it matters (`why`) |
| --- | --- | --- |
| Reporting only how many tests passed. | What is this report for? | People use it to decide whether to release. They need the real state: what failed, what is still open, what wasn't tested, and the risk that's left. |
| Waiting for a working app before testing starts. | Where is a problem cheapest to find? | Requirements and designs can be wrong before any code exists. A question asked early costs less than a bug found late. |
| Changing a locator until the error goes away. | What is the error telling me? | A strict mode error means the locator matches more than one element. The fix is a locator that names the one you mean, not one that hides the problem. |

## Module outcomes and stage goals
- In each `content/study-modules/*.yaml` file, write 2 to 5 outcomes of one sentence each. Restate what the module's core lessons already list as outcomes. Leave out claims from extended lessons and anything the core outcomes do not support.
- Group related skills rather than taking the first outcome from each lesson.
- In `src/components/study/study.ts`, give each stage one goal sentence based on its module summaries. Include only skills the core lessons teach.
- When a core lesson's outcomes or a module summary changes, check the module outcomes or stage goal against the revised text.

## Check before you report
- `npx vitest run tests/content` passes (study, examples, plain-language).
- `npx astro build --outDir .tmp/<your id>-dist` builds. Do not run `npm run verify` (shared port).
- Report: pages written, word counts, each source you fetched, every claim you could not verify (and what you did with it), any map entry that looked wrong.

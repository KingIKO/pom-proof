# Sourced facts for the six QA diagrams

## Answer first

1. **Test levels:** draw five peer levels in a row. ISTQB CTFL v4.0.1 gives no support for acceptance testing containing system testing.
2. **Test doubles:** Meszaros publishes his own comparison table, so every cell can be sourced. Fowler differs on one cell (a spy always returns prepared answers) and on whether a dummy counts as a double.
3. **Fixture scopes:** Playwright has test and worker scope, and no session scope. A pytest session fixture under pytest-xdist runs once per worker process.
4. **Risk matrix:** ISTQB says to combine likelihood and impact through a risk matrix but publishes no mapping. The 3 by 3 cells are a team choice.
5. **Severity and priority:** definitions are sourced. Only the high severity, low priority example has a primary source (Microsoft). Low severity, high priority is illustrative only.
6. **SMURF:** the post defines all five letters in text. It gives no numeric ratings, only a radar chart whose alt text states the ranking.

Marks: V = I read it in the primary source, I = my inference from those sources.

## 1. Test levels

Source: ISTQB CTFL Syllabus v4.0.1 (2024-09-15), sections 2.2 and 2.2.1, pages 28 to 29. PDF: https://istqb.org/?sdm_process_download=1&download_id=3345

- **Five peer levels (V):** "In this syllabus, the following five test levels are described", then five sibling bullets.
- **Kept apart (V):** "Test levels are distinguished by the following non-exhaustive list of attributes, to avoid overlapping of test activities" (test object, test objectives, test basis, defects and failures, approach and responsibilities).
- **Sequence (V):** "In sequential SDLC models, the test levels are often defined such that the exit criteria of one level are part of the entry criteria for the next level. In some iterative models, this may not apply. ... Test levels may overlap in time."
- **Nesting (I):** the syllabus never says acceptance is separate from system testing in those words, but nothing in it supports containment.

| Level | Syllabus wording (V) | Glossary definition (V) |
|---|---|---|
| Component testing | "(also known as unit testing) focuses on testing components in isolation" | "A test level that focuses on individual hardware or software components." |
| Component integration testing | "(also known as unit integration testing) focuses on testing the interfaces and interactions between components" | "The integration testing of components." |
| System testing | "focuses on the overall behavior and capabilities of an entire system or product, often including functional testing of end-to-end tasks and the non-functional testing of quality characteristics" | "A test level that focuses on verifying that a system as a whole meets specified requirements." |
| System integration testing | "focuses on testing the interfaces of the system under test and other systems and external services" | "A test level that focuses on the integration of systems." |
| Acceptance testing | "focuses on validation and on demonstrating readiness for deployment, which means that the system fulfills the user's business needs. Ideally, acceptance testing should be performed by the intended users." | "A test level that focuses on determining whether to accept the system." |

Glossary pages follow the pattern https://glossary.istqb.org/en_US/term/acceptance-testing. The site is a JavaScript app, so I read the definitions from its own data endpoint, https://api.glossary.istqb.org/v1/terms/acceptance-testing (same pattern for each slug).

**Recommended diagram:** five boxes left to right in the order above, acceptance last and beside system integration testing. Caption: "Each level has its own test object, objectives and test basis. Levels may overlap in time." Acceptance sub-label, from the syllabus list of forms: "UAT, operational, contractual, regulatory, alpha, beta".

## 2. Test doubles

Sources:
- Meszaros role table: http://xunitpatterns.com/Mocks,%20Fakes,%20Stubs%20and%20Dummies.html
- Meszaros pattern pages: http://xunitpatterns.com/Test%20Double.html, plus `Test%20Stub.html`, `Test%20Spy.html`, `Mock%20Object.html`, `Fake%20Object.html` and `Dummy%20Object.html` on the same site
- Fowler: https://martinfowler.com/bliki/TestDouble.html and https://martinfowler.com/articles/mocksArentStubs.html

Meszaros's own table (V), columns "Injects indirect inputs into SUT" and "Handles indirect outputs of SUT":

| Double | Injects inputs | Handles outputs |
|---|---|---|
| Dummy Object | "no, never called" | "no, never called" |
| Test Stub | "yes" | "ignores them" |
| Test Spy | "optional" | "captures them for later verification" |
| Mock Object | "optional" | "verifies correctness against expectations" |
| Fake Object | "no" | "uses them" |

Recommended cell values:

| | Passed, never used | Returns prepared answers | Records calls for the test to check | Checks expected calls itself | Simplified working implementation |
|---|---|---|---|---|---|
| Dummy | yes | no | no | no | no |
| Stub | no | yes | no | no | no |
| Spy | no | can (Fowler: yes) | yes | no | no |
| Mock | no | can | no | yes | no |
| Fake | no | no | no | no | yes |

Supporting quotes (V):
- **Dummy:**
  - Fowler: "Dummy objects are passed around but never actually used."
  - Meszaros: "Since it won't actually be used within the SUT we don't need any implementation for this object."
- **Stub:**
  - Fowler: "Stubs provide canned answers to calls made during the test".
  - Meszaros: "the Test Stub returns the previously defined values."
- **Spy:**
  - Fowler: "Spies are stubs that also record some information based on how they were called."
  - Meszaros: "assertions are done from within the Test Method"; if the double asserts itself, "it is a variation on Mock Object rather than Test Spy."
- **Mock:**
  - Fowler: "pre-programmed with expectations which form a specification of the calls they are expected to receive"; "only mocks insist upon behavior verification."
  - Meszaros: "the Mock Object compares the actual arguments received with the expected arguments ... and fails the test if they don't match. The test need not do any assertions at all!"
- **Fake:**
  - Fowler: "Fake objects actually have working implementations, but usually take some shortcut".
  - Meszaros: "it is not used as either a control point or a observation point by the test."

Disagreements and caveats:
- **Spy returning answers:** Fowler makes a spy a kind of stub, so yes. Meszaros says "optional".
- **Dummy as a double:** Fowler lists it as one of five kinds. Meszaros says "a Dummy Object isn't really a Test Double per se" and leaves it out of his Test Double Patterns list.
- **Mock, final check:** the test still calls a "final verification" method to catch missed calls, but the mock does the comparing.
- **Loose use of "mock":** Meszaros warns "the term Mock Object is often used to refer to a Test Stub and sometimes even to Fake Objects."
- **Fowler's "no" cells (I):** most are inferred from his silence. Meszaros's table states them outright.
- **Web text versus book:** every xunitpatterns.com page says the published book "has likely changed" from the web text. I did not check the book.

## 3. Fixture scopes

Playwright (V), from https://playwright.dev/docs/test-fixtures, https://playwright.dev/docs/test-parallel, https://playwright.dev/docs/test-retries and https://playwright.dev/docs/test-global-setup-teardown:

| Scope | Set up | Torn down |
|---|---|---|
| test (default) | per test | "Test-scoped fixtures are torn down after each test" |
| worker | "worker fixtures are set up for each worker process" | "only torn down when the worker process executing tests is torn down" |

- **Worker restart:** "Should any test fail, Playwright Test will discard the entire worker process along with the browser and will start a new one." The docs sequence shows "Worker process #2 starts, beforeAll hook runs again".
- **Worker reuse:** Playwright "will reuse the worker process for as many test files as it can, provided their worker fixtures match". A new worker when they do not match is my inference (I).
- **No sharing:** "You can't communicate between the workers."
- **No session scope:** the fixtures page only shows `{scope: 'worker'}` and the default, and never contains the word "session". I did not read the TypeScript type declaration.
- **Nearest thing to session scope:** `globalSetup` ("This function will be run once before all the tests") or project dependencies. Neither is a fixture scope. The docs table says fixtures are "Not supported" in `globalSetup` and "Fully supported" with project dependencies.

pytest (V), from https://docs.pytest.org/en/stable/how-to/fixtures.html: "Fixtures are created when first requested by a test, and are destroyed based on their scope":

| Scope | Destroyed |
|---|---|
| function | "the default scope, the fixture is destroyed at the end of the test" |
| class | "during teardown of the last test in the class" |
| module | "during teardown of the last test in the module" |
| package | "during teardown of the last test in the package where the fixture is defined, including sub-packages and sub-directories within it" |
| session | "at the end of the test session" |

pytest-xdist (V), from https://pytest-xdist.readthedocs.io/en/stable/how-to.html#making-session-scoped-fixtures-execute-only-once:
- "tests in different processes requesting a high-level scoped fixture (for example `session`) will execute the fixture code more than once".
- "`pytest-xdist` does not have a builtin support for ensuring a session-scoped fixture is executed exactly once, this can be achieved by using a lock file".

**Recommended wording:**
- Playwright: "test: new for every test", "worker: once per worker process; a failed test kills the worker, so it is built again", "no session scope: use globalSetup or a setup project".
- pytest session row: "once per run; under pytest-xdist, once per worker process".

## 4. Risk matrix

- **CTFL v4.0.1, 5.2.1 (V):** "Risk likelihood – the probability of the risk occurrence (greater than zero and less than one)", "Risk impact (harm) – the consequences of this occurrence", "These two factors express the risk level".
- **CTFL v4.0.1, 5.2.3 (V):** "In the quantitative approach the risk level is calculated as the multiplication of risk likelihood and risk impact. In the qualitative approach the risk level can be determined using a risk matrix." No matrix is printed.
- **ISTQB glossary (V):** risk level is "The measure of a risk defined by risk impact and risk likelihood."
- **ISTQB CTAL-TM v3.0 (V):** "risk likelihood and impact can only be ascertained qualitatively on ordinal scales, e.g. as very high, high, medium, low, or very low. Risk likelihood and risk impact values are then combined through a risk matrix to create an aggregate risk level. This aggregate risk level should be interpreted as a qualitative, relative rating upon an ordinal scale." This is in the passage just before section 1.3.4, PDF https://istqb.org/?sdm_process_download=1&download_id=3445.
- **NIST SP 800-30 Rev. 1, Table I-2 (V):** a published 5 by 5 example, used "as tailored by the organization". It is not symmetric: Very High likelihood with Low impact gives Low, while Low likelihood with Very High impact gives Moderate. It covers security risk, not testing. PDF: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-30r1.pdf

There is no standard 3 by 3 mapping in any source I read; ISTQB's own example scale has five steps.

**Recommended cells (I, label the diagram "example mapping, each team sets its own"):**

| Likelihood \ Impact | Low | Medium | High |
|---|---|---|---|
| High | Medium | High | High |
| Medium | Low | Medium | High |
| Low | Low | Low | Medium |

If the diagram shows 1 to 9 scores, call them relative ranks. ISTQB reserves multiplication for the quantitative approach with real probabilities.

## 5. Severity and priority

Definitions (V):
- **ISTQB glossary, severity:** "The degree of impact that a defect has on the development, testing or operation of a component or system." https://glossary.istqb.org/en_US/term/severity
- **ISTQB glossary, priority:** "The level of importance assigned to a task according to specific criteria." This is generic and not defect-specific. https://glossary.istqb.org/en_US/term/priority
- **CTFL v4.0.1, 5.5, defect report fields:** "Severity of the defect (degree of impact) on the interests of stakeholders or requirements" and "Priority to fix".
- **CTAL-TM v3.0:** "If the defect is to be fixed, the team should establish the priority of fixing the defect relative to other tasks."
- **Microsoft Azure DevOps, severity:** "A subjective rating of the impact of a bug or work item on the project or software system." Priority 1 is "Must resolve before the product ships. Address soon." and priority 3 is "Resolution is optional, based on resources, time, and risk." https://learn.microsoft.com/en-us/azure/devops/boards/backlogs/manage-bugs?view=azure-devops
- **Bugzilla docs:** "The Priority field is used to prioritize bugs, either by the assignee, or someone else with authority to direct their time such as a project manager." Severity runs "from blocker ('application unusable') to trivial ('minor cosmetic issue')". https://bugzilla.readthedocs.io/en/latest/using/understanding.html
- **Mozilla:** severity "describes the impact of a bug" and is "used as input for the priority of the bug". S4 is "minor significance, cosmetic issues, low or no impact to users". P1 is "Fix in the current release cycle". https://wiki.mozilla.org/BMO/UserGuide/BugFields and https://firefox-source-docs.mozilla.org/bug-mgmt/guides/priority.html

Worked examples:

| Quadrant | Example | Status |
|---|---|---|
| High severity, low priority | "If a remote link within the user interface (a rare event) causes an application or web page to crash (a severe customer experience), you might specify Severity = 2 - High and Priority = 3." | Sourced (V, Microsoft page above) |
| Low severity, high priority | Company name misspelled on the home page before a launch | Illustrative only; no primary source found |
| High severity, high priority | "Crashes with data loss" | Severity sourced (V, Mozilla S1 example, https://firefox-source-docs.mozilla.org/bug-mgmt/guides/severity.html); the priority pairing is illustrative |
| Low severity, low priority | Cosmetic issue on a rarely seen screen | Severity wording sourced (V, Mozilla S4); the pairing is illustrative |

**Recommended wording:** "Severity: how much harm the defect does. Priority: how soon the team will fix it." Add a note that severity is assessed and priority is decided in triage.

## 6. SMURF

Source: "SMURF: Beyond the Test Pyramid", by Adam Bender, Google Testing Blog, 15 Oct 2024. https://testing.googleblog.com/2024/10/smurf-beyond-test-pyramid.html

Letters (V):
- **Speed:** "Unit tests are faster than other test types and can be run more often".
- **Maintainability:** "The aggregated cost of debugging and maintaining tests (of all types) adds up quickly. A larger system under test has more code, and thus greater exposure to dependency churn and requirement drift".
- **Utilization:** "Tests that use fewer resources (memory, disk, CPU) cost less to run. ... Unit tests usually have better utilization characteristics".
- **Reliability:** "Reliable tests only fail when an actual problem has been discovered. ... As the size of a system and its corresponding tests grow, non-determinism (and thus, flakiness) creeps in".
- **Fidelity:** "High-fidelity tests come closer to approximating real operating conditions ... Integration and end-to-end tests can better reflect realistic conditions, while unit tests have to simulate the environment".

Ratings: none are given as numbers or words in the body text. The only rating is a radar chart, captioned "A radar chart of Test Type vs. Test Property (i.e. SMURF). Farther from center is better." Its alt text (V) reads: "Unit tests perform best on all attributes except fidelity, where they are the worst. Integration tests are mid-way performers on all aspects. End-to-end tests are worst on all aspects, except fidelity where they are the best." I read the alt text and did not view the image.

**Recommended cells (from the alt text; use rank words, not numbers):**

| | Speed | Maintainability | Utilization | Reliability | Fidelity |
|---|---|---|---|---|---|
| Unit | best | best | best | best | worst |
| Integration | middle | middle | middle | middle | middle |
| End-to-end | worst | worst | worst | worst | best |

Caption: "Ranking from the post's radar chart. The post gives no scores."

## Not confirmed

- A primary source for a low severity, high priority example: none found, only blogs, which I did not use.
- IEEE 1044 and ISO/IEC/IEEE 29119 definitions: paywalled, not fetched.
- The printed Meszaros book text: not checked against the web pages.
- The SMURF chart image itself and Playwright's TypeScript scope type: not viewed.

No project files were changed. Downloaded copies and a throwaway Python venv for PDF text extraction are in `%TEMP%\scout-qa` and `%TEMP%\scout-qa-tools`.

## Addendum: the two items listed as not viewed, now viewed

The report above is unchanged. Both items in the last "Not confirmed" bullet have since been viewed (2026-11-28). This addendum replaces that bullet, the sentence "I did not read the TypeScript type declaration" in section 3, and the sentence "I read the alt text and did not view the image" in section 6. Neither check changes a recommended wording or cell value.

### SMURF radar chart image (V)

Image: the second `<img>` in the post body at https://testing.googleblog.com/2024/10/smurf-beyond-test-pyramid.html, hosted at https://lh7-rt.googleusercontent.com/docsz/AD_4nXcyv0Dd8EPZJHfBuLZfvsLwVhXGVnvpBFhkhmOAOlCfCg6WZMmVyETD8ZH_oWSSYVxte2s9jTjmyGvoBxBL2sawkk-7lJVXDQKyKTaXnXulHhAugimqXk8ZocdlXTGJA6pHudUWgP4W0Zr0EHI92vzDJ_Y=s16000?key=9eA8neKwqCIgXwSUpDaoQQ

What the image shows:
- A five-axis radar chart. Axis labels, clockwise from the top: Speed, Maintainability, Utilization, Reliability, Fidelity.
- A legend with the labels "Unit" (blue), "Integration" (green) and "E2E" (yellow). The chart says "E2E", not "End-to-end".
- Concentric dotted rings with no numbers, tick labels or scale on any axis. The chart gives positions only, so there are no scores to quote.
- Unit sits on the outermost ring on Speed, Maintainability, Utilization and Reliability, and near the centre on Fidelity.
- E2E sits near the centre on Speed, Maintainability, Utilization and Reliability, and on the outermost ring on Fidelity.
- Integration sits between the other two on all five axes. On the four non-fidelity axes it is roughly halfway between Unit and E2E, and on Fidelity it is roughly halfway between E2E and Unit.

Result: the image matches its alt text. The best, middle, worst table in section 6 stands, and so does the caption "The post gives no scores." Ring positions are my reading of an unlabelled chart, so do not turn them into numbers.

### Playwright fixture scope type declaration (V)

File: `packages/playwright/types/test.d.ts` on the `main` branch at the time of fetch, https://raw.githubusercontent.com/microsoft/playwright/main/packages/playwright/types/test.d.ts, in the exported `Fixtures` type (around lines 7377 to 7385).

What the declaration says:
- Worker fixtures take the options tuple `{ scope: 'worker', auto?: boolean, option?: boolean, timeout?: number | undefined, title?: string, box?: boolean | 'self' }`. The `scope` key is required for them.
- Test fixtures take `{ scope?: 'test', auto?: boolean, option?: boolean, timeout?: number | undefined, title?: string, box?: boolean | 'self' }`. The `scope` key is optional, which is why test scope is the default.
- Across the whole file the only string literals ever given to `scope` are `'test'` and `'worker'`. There is no `'session'`, `'file'`, `'project'` or `'global'` value.

Result: this confirms "Playwright has test and worker scope, and no session scope" from the type itself, not only from the docs page. The recommended wording in section 3 stands.

## Addendum: contract testing, sharding and Grid (2026-12-01)

Three figures on the extended lessons. V = read in the primary source on 2026-12-01, I = inference, L = the lesson's own sentence, which its sources support.

### Contract testing, `one-field`

Sources: https://docs.pact.io/getting_started/how_pact_works and https://docs.pact.io/implementation_guides/javascript/docs/matching

- Consumer test (V): "The consumer test code fires a real request to a mock provider (created by the Pact framework)."
- Contract file (V): "Once all of the interactions have been tested on the consumer side, the Pact framework generates a pact file". The lesson names it: `pacts/checkout-delivery.json`.
- Provider check (V): "Provider verification passes if each request generates a response that contains at least the data described in the minimal expected response." So an extra field passes.
- "A text label" (V and L): `eachLike` matches by type, and its `min` "defaults to 1 if not provided". The lesson says "each with a text `label`". The file itself stores an example value and a type rule, so the figure uses the lesson's words and draws no file text.
- The replies (L): `jsonBody(MatchersV3.eachLike({ label: 'Next day' }))` makes a list, so a whole reply is `[{ "label": "Next day" }]`. The figure draws the fields of one option, and the note says so.
- `"id": 7` is an example. The lesson names no extra field. The note says "example delivery option".

### Parallelism and sharding, `shard-time`

Sources: https://playwright.dev/docs/test-sharding and https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-jobs

- The merge waits for both shards (V): Playwright makes "the merge-reports job depend on our sharded playwright-tests job by adding needs", and GitHub's example says a job with two needs "waits for both". In the lesson's workflow the `report` job has `needs: tests`.
- The merge makes one report (V): `merge-reports` "will produce a standard HTML report". The lesson compares "time to the final report".
- Uneven shards (V): without `fullyParallel`, "entire test files are assigned to shards", and it may take work "to avoid imbalances".
- Lengths (I): 8 for one job, 5 and 3 for the shards and 1 for the merge are made up. The note says the lengths are examples. They leave out each job's own setup.
- Both shards start together only when CI has room for both jobs (L). The note says they do here.

### Selenium Grid, `hub-and-nodes`

Sources: https://www.selenium.dev/documentation/grid/getting_started/ and https://www.selenium.dev/documentation/grid/components/

- Hub and nodes (V): components can be grouped "in Hub & Node". "By default, the server will listen for RemoteWebDriver requests on http://localhost:4444", in the section that starts the hub.
- Slots (V): "Each Node manages the slots for the available browsers of the machine where it is running." A request goes to a slot when its capabilities "match the capabilities of any of the free Node slots".
- A slot holds one session (L). The components page implies it and does not say it in those words.
- The figure names the hub and leaves out the router, distributor and queue inside it. Each slot stands under the test that asks for its browser, which a test checks at 1280 and 1024 px.

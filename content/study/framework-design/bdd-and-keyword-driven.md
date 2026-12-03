---
title: BDD, Gherkin and keyword-driven tests
module: framework-design
order: 7
level: extended
summary: Agree on behaviour with examples, then decide how to automate them. Gherkin records scenarios and keyword-driven tests run named actions.
minutes: 2
prerequisites: [test-design/acceptance-criteria-and-atdd, automation-fundamentals/test-anatomy]
outcomes:
  - Explain what happens before the team writes Gherkin.
  - Tell a business scenario apart from a list of automation keywords.
useWhen:
  - You need to agree what a feature should do with people who don't read test code.
  - You need to assemble tests from a shared set of named actions.
avoidWhen:
  - The feature file adds another copy of every click in a browser script.
questionTopics: [bdd, framework-design, agile]
sources:
  - { label: "Cucumber: Behaviour-driven development", url: "https://cucumber.io/docs/bdd/", type: primary }
  - { label: "Cucumber: Gherkin reference", url: "https://cucumber.io/docs/gherkin/reference/", type: primary }
  - { label: "Cucumber: Writing better Gherkin", url: "https://cucumber.io/docs/bdd/better-gherkin/", type: primary }
  - { label: "Cucumber: Anti-patterns", url: "https://cucumber.io/docs/guides/anti-patterns/", type: primary }
  - { label: "Robot Framework: User guide", url: "https://robotframework.org/robotframework/latest/RobotFrameworkUserGuide.html", type: primary }
  - { label: "Cucumber blog: Cucumber as a collaboration tool", url: "https://cucumber.io/blog/collaboration/the-worlds-most-misunderstood-collaboration-tool/", type: practitioner }
  - { label: "Automation Panda: Automation without collaboration", url: "https://automationpanda.com/2017/07/26/bdd-automation-without-collaboration/", type: practitioner }
expertsDisagree:
  - question: Is Gherkin worth using without team-wide BDD?
    positions:
      - view: The Cucumber blog puts the conversation about what to build at the centre of the work.
        holdsWhen: The team needs to agree what to build before writing the feature.
        source: https://cucumber.io/blog/collaboration/the-worlds-most-misunderstood-collaboration-tool/
      - view: Automation Panda argues that the test format can still help with structure and step reuse.
        holdsWhen: The automation team reuses steps enough to justify the extra work of maintaining them.
        source: https://automationpanda.com/2017/07/26/bdd-automation-without-collaboration/
---
## What it is

- Behaviour-driven development (BDD) uses examples to help business and technical people agree on what to build.
- Gherkin is a plain-text format for recording those examples as scenarios. Given sets the starting state, When names the action and Then states the result. Scenarios live in a feature file.
- Keyword-driven tests build a test from named actions and checks, called keywords.

## How it works

For example, a library agrees that renewing a book adds seven days to its due date. Here is the same case in two styles.

| Gherkin scenario | Robot Framework keyword and inputs |
| --- | --- |
| Given loan 42 is renewable and due on 10 June | `Create Renewable Loan` with `42` and `10 June` |
| When the reader renews loan 42 | `Renew Loan` with `42` |
| Then loan 42 is due on 17 June | `Loan Due Date Should Be` with `42` and `17 June` |

Cucumber describes the work in this order:

1. Discovery: Discuss examples and ask what happens if another reader is waiting for the book.
2. Formulation: Record the agreed examples in words the team uses.
3. Automation: Take one example at a time and automate it as a failing test. Build the feature until the test passes. Cucumber runs each step by calling its step definition, the code for that step.

Describe the renewal in the scenario and keep button names inside the step definitions. Share a step definition across scenarios when the words describe the same action or check.

In Robot Framework, each keyword name tells the runner which code to call. The values beside it tell that code which loan or due date to use. A team can reuse those keywords without adopting BDD. Robot Framework also accepts Given, When and Then before a keyword, so the tool alone doesn't decide the style.

## Why it helps

An example lets a librarian review the due date rule without reading the automation. A shared keyword gives test authors one place to update how renewal works.

## When not to use it

If only test authors read the scenarios and every step repeats a click, write the test directly in code. Keep the discussion about rules even if you choose a different format.

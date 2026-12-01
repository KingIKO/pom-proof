---
title: Beyond page objects
module: framework-design
order: 2
level: extended
summary: Choose where to put repeated test code. A shared screen component, a user task and a setup action solve different problems.
minutes: 2
prerequisites: [framework-design/page-object-model]
outcomes:
  - Choose an approach based on what the tests repeat.
  - Explain what an app action skips and what still needs a browser test.
useWhen:
  - You need to remove duplicate code for a widget used on several pages.
  - You need to prepare data without repeating screens outside the scenario.
avoidWhen:
  - A small page object already makes the test easy to read.
  - The proposed shortcut bypasses the behaviour you're testing.
questionTopics: [framework-design]
sources:
  - { label: "Selenium: Page component objects", url: "https://www.selenium.dev/documentation/test_practices/encouraged/page_object_models/", type: primary }
  - { label: "Selenium: Design strategies", url: "https://www.selenium.dev/documentation/test_practices/design_strategies/", type: primary }
  - { label: "Selenium: Domain-specific language", url: "https://www.selenium.dev/documentation/test_practices/encouraged/domain_specific_language/", type: primary }
  - { label: "Serenity/JS: The Screenplay Pattern", url: "https://serenity-js.org/handbook/design/screenplay-pattern/", type: primary }
  - { label: "Cypress blog: The case for app actions", url: "https://www.cypress.io/blog/stop-using-page-objects-and-start-using-app-actions", type: practitioner }
expertsDisagree:
  - question: Where should shared checkout test code live?
    positions:
      - view: Selenium documents page component objects that keep controls and actions together.
        holdsWhen: Several screens contain the same widget.
        source: https://www.selenium.dev/documentation/test_practices/encouraged/page_object_models/
      - view: Serenity/JS favours Screenplay's reusable tasks and questions.
        holdsWhen: The suite repeats the same user goals across different interfaces.
        source: https://serenity-js.org/handbook/design/screenplay-pattern/
      - view: A Cypress opinion piece argues for calling application code directly.
        holdsWhen: The test needs to prepare data and can skip the screen that creates it.
        source: https://www.cypress.io/blog/stop-using-page-objects-and-start-using-app-actions
---
## What it is

Suppose a shop's checkout and account screens both show an address form. Start with the work your tests repeat.

| Repeated work | Approach | Shop example |
| --- | --- | --- |
| Use the same widget | Page component object | Put the address form actions in one object |
| Carry out a user goal | Screenplay | Give a shopper actor a Choose delivery task |
| Prepare app state | App action | Call app code to put an item in the basket |
| Describe steps in business terms | Domain-specific language (DSL) | Write “Choose delivery” in the test code |

## How it works

- A page object can hold a page component object. Give the component object a locator for its own form so its field lookups stay inside that form. Selenium also documents `LoadableComponent`, a Java base class for checking that a page object has loaded.
- In Screenplay, an ability lets an actor use a tool through interactions. A task groups interactions into a goal, and a question reads a result. The table after this list gives a delivery example of each part.
- In the Cypress example, the developers expose the app's own code to the test. An app action calls that code directly.
- A DSL gives tests names from the product's vocabulary. Those names can sit over page component objects or Screenplay tasks.

| Screenplay part | Shop example |
| --- | --- |
| Actor | The shopper the test represents |
| Ability | Access to a browser |
| Interaction | Clicking a delivery option in the browser |
| Task | Choosing delivery by opening the options and selecting one |
| Question | Reading the displayed delivery charge |

## Why it helps

If both address forms change, there is one page component object to fix. If checkout needs a basket but doesn't test adding items, an app action can remove the extra browser steps.

## When not to use it

Keep the setup visible if adding an item through the browser is what the test must prove. If a handful of direct tests already read clearly, extra layers give readers more code to follow.

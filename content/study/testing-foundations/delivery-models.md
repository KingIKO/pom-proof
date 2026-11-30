---
title: When testing happens in different delivery models
module: testing-foundations
order: 8
level: extended
summary: The way a team delivers software shapes when it can run tests and how quickly it learns from users.
minutes: 2
prerequisites: [testing-foundations/test-process]
outcomes:
  - Compare when you can review and run tests in sequential and iterative delivery.
  - Explain how Scrum uses sprints and what Kanban controls.
  - Compare delivery choices by the cost of change and how soon the team needs feedback.
useWhen:
  - You need to decide where a review or a test run belongs in the team's work.
avoidWhen:
  - You would choose a delivery model based on the name of an industry alone.
questionTopics: [fundamentals, agile]
sources:
  - { label: "ISTQB glossary: Sequential development model", url: "https://glossary.istqb.org/en_US/term/sequential-development-model", type: primary }
  - { label: "ISTQB Foundation Level syllabus: Lifecycle and testing, section 2.1.1", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "Principles behind the Agile Manifesto", url: "https://agilemanifesto.org/principles.html", type: primary }
  - { label: "The Scrum Guide", url: "https://scrumguides.org/scrum-guide.html", type: primary }
  - { label: "The Kanban Guide", url: "https://kanbanguides.org/english/", type: primary }
  - { label: "GOV.UK Service Manual: Agile delivery", url: "https://www.gov.uk/service-manual/agile-delivery/agile-government-services-introduction", type: primary }
---
## What it is

A delivery model describes how a team builds and delivers software. A sequential model such as waterfall has phases that follow one another without overlap. In iterative delivery, teams revisit and refine the product in short cycles. Teams following agile principles deliver working software frequently and adapt as requirements change.

## How it works

Suppose a library wants an export of overdue loans. When would you test whether the file includes a loan due today?

| Model | When to run the export tests |
| --- | --- |
| Sequential, one phase after another | Usually late, once the export runs |
| Scrum, sprints of one month or less | In the sprint that builds the export |
| Kanban, controlled work in progress and no required sprint | When the export is ready and testing has room |

In a sequential model, review the requirement and design early. Write cases for a loan due today and one due yesterday. Run them later when the export is ready. A review can find a missing rule before you have working code.

In Scrum, agree on the rule early and run the cases in the sprint that builds the export. A sprint is a fixed-length cycle of one month or less. If staff ask for a new column after trying the export, consider it for a later sprint.

In Scrum, the Definition of Done sets the quality measures the finished work must meet. Work that misses them cannot be released or shown at the Sprint Review.

Kanban tracks the work on a Kanban board. The team controls work in progress, the items started but unfinished. There is no required sprint. If testing has reached its agreed capacity, help finish an item already there before taking another.

## Why it helps

The model changes when you can get feedback on a working feature. Running tests in short cycles also means checking old behaviour more often. ISTQB says agile projects favour automation to make those repeated checks easier.

## When not to use it

Avoid picking a model by sector. The GOV.UK Service Manual calls a sequential approach necessary for things like bridges. For services where technology changes quickly, it says the approach works less well. In its account of waterfall, user feedback comes only at the end.

Ask when changes become expensive and how soon users can give useful feedback. Never assume that a late test run means requirements and designs must go unchecked until then.

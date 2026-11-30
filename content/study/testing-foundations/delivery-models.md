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
  - Explain what Scrum timeboxes and what Kanban controls.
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

A delivery model describes how a team organises the work of building software. A sequential model such as waterfall does the work in successive phases. Teams following agile principles deliver working software frequently and adapt when requirements change.

## How it works

Suppose a library wants an export of overdue loans. The team needs to agree whether a loan due today belongs in the file.

1. **In a sequential model**, review the requirement and design before the software runs. Write cases for a loan due today and one due yesterday. Run them later when the export is available. Reviews can find a missing rule early even if running the software comes late.
2. **In a Scrum sprint**, agree the same rule while preparing the work, then run the cases as soon as the export works during that sprint. Use the finished export to get feedback. If library staff need a new column, the team can consider it for a later sprint.

Scrum uses fixed-length cycles called sprints. Each lasts one month or less. The Definition of Done sets the quality measures for a usable piece of completed product work. The Scrum Guide says work that misses those measures cannot be released or presented at the Sprint Review.

Kanban is a way to manage how work moves from start to finish. The team shows the workflow on a board and controls work in progress, the items started but unfinished. Kanban does not require sprints. If testing has reached its agreed capacity, help finish work already there before taking on another item.

## Why it helps

The model changes when you can get feedback on a working feature. Running tests in short cycles also means checking old behaviour more often. ISTQB says agile projects favour automation to make those repeated checks easier.

## When not to use it

Avoid picking a model by sector. The GOV.UK Service Manual contrasts building something costly to change, such as a bridge, with running a service where technology changes quickly. Ask when changes become expensive and how soon users can give useful feedback. Never assume that a late test run means requirements and designs must go unchecked until then.

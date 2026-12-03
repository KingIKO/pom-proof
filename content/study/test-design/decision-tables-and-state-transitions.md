---
title: Decision tables and state transitions
module: test-design
order: 2
level: extended
summary: Use a decision table when conditions combine. Use a state table when the current state changes what an event can do.
minutes: 2
prerequisites: [test-design/equivalence-and-boundaries]
outcomes:
  - Turn each possible decision rule into a test case.
  - Test an allowed state transition and a rejected event.
useWhen:
  - You need to check how several conditions affect a business rule together.
  - You need to test the same event from different starting states.
avoidWhen:
  - The result depends on one independent input and its boundary values.
practiceTopics: [decision-tables, state-transitions, combinatorial-testing]
questionTopics: [test-design]
sources:
  - { label: "ISTQB: Foundation syllabus, §4.2.3 and §4.2.4", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
---
## What it is

- A decision table pairs combinations of conditions with expected outcomes. For example, express shipping depends on the destination and whether the basket contains restricted goods.
- A state table shows what an event does in each state, such as whether a customer can cancel a shipped order.

Both are black-box techniques. You design the tests from the expected behaviour without reading the code.

## How it works

Start with a shipping rule: offer express shipping only to a local destination with no restricted goods. This decision table puts one rule on each row.

| Local destination | Restricted goods | Offer express |
| --- | --- | --- |
| Yes | No | Yes |
| Yes | Yes | No |
| No | Either | No |

“Either” combines two cases because restricted goods make no difference for a non-local destination. Leave out impossible combinations. To cover this table, exercise all three rules and check each outcome. The ISTQB format puts rules in columns. Either layout pairs the same conditions with the same outcomes.

For a separate rule about order status, put each starting state on a row. Put events, such as Cancel or Ship, in the columns. ISTQB leaves the cell of an invalid transition empty. This table writes Reject. A state transition diagram shows only the valid moves, as arrows between states.

| Starting state | Cancel | Ship |
| --- | --- | --- |
| Paid | Cancelled | Shipped |
| Shipped | Reject | Reject |
| Cancelled | Reject | Reject |

Start one test at Paid and cancel. Start another at Paid, ship, then attempt to cancel and check that the order stays Shipped. To cover valid transitions here, test both moves out of Paid. To cover all transitions, also try each rejected event in its own test, so one defect can't hide another.

## Why it helps

The decision table can expose a missing shipping rule before anyone chooses test inputs. The state table shows that testing Cancel in Paid tells you nothing about Cancel in Shipped.

## When not to use it

If one input determines the outcome by itself, see [Equivalence partitioning and boundary value analysis](../equivalence-and-boundaries/). If a decision table grows too large, combine rules only when the differing condition doesn't affect the outcome.

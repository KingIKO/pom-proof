---
title: Debugging a server error
module: api-and-data
order: 9
level: extended
summary: Keep the evidence from the failed request and use it to narrow the cause. Reproduce the failure last in a test environment.
minutes: 3
prerequisites: [api-and-data/http-semantics, test-design/defect-reports]
outcomes:
  - Keep the evidence before anything else changes.
  - Decide whether a controlled repeat is safe.
  - Isolate a suspected cause and test whether it produces the error.
useWhen:
  - An API reports an unexpected failure and you need to explain what went wrong.
avoidWhen:
  - You are about to resend a write without knowing what it already did.
questionTopics: [api, bug-reports]
sources:
  - { label: "IETF: HTTP Semantics, sections 9.2 and 15.6.1", url: "https://www.rfc-editor.org/rfc/rfc9110.html", type: primary }
  - { label: "ISTQB: Foundation level syllabus, testing and debugging", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "OWASP: Error handling", url: "https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html", type: primary }
  - { label: "Google SRE book: Effective troubleshooting", url: "https://sre.google/sre-book/effective-troubleshooting/", type: practitioner }
---
## What it is

HTTP `500` means a server hit an unexpected condition that kept it from completing the request. The code tells you what the caller saw. It does not tell you why it happened or whether the server saved a change before it failed.

## How it works

Google's site reliability guide puts reducing harm to live users first. Preserve evidence such as logs as you do. Start with the failed request you already have.

1. Record the request method, path and time, along with the response and the build you tested. Remove sensitive values before sharing. Write down what you expected.
2. Look for the failure in the server log, the record the server writes as it works. Follow the request through the parts it used, such as the database or payment service. A general reply can be intentional. Check whether the request already saved anything.
3. Ask what changed around the time the failures started. Look for a recent deployment or a setting change.
4. Reproduce the failure last, in a test environment. If the original request can place an order twice, reproduce the suspected fault without resending it. Change one thing and keep the rest the same.

For example, here's how you'd pin down an order failure:

- Reply: `POST /orders` on build 218 returned `500`.
- Log: the order was saved, then the code that formats the receipt failed.
- Change: build 218 added the receipt formatter.
- Test: the same saved test order fails with the formatter and passes without it.

Report the formatter change as the cause.

## Why it helps

The original log may show a failure you can't recreate. Changing one thing at a time tests whether the suspected change caused it.

ISTQB separates testing from debugging and lists reproduction first when debugging a failure found by a test. Here it comes last because resending the original request could create another order. Once there's a fix, check that the failure no longer happens.

## When not to use it

One controlled repeat in a test environment can show whether the failure happens every time. Repeat only a safe or idempotent request. A safe method, such as `GET`, doesn't ask the server to change data. An idempotent request has the same intended effect when you send it more than once.

HTTP gives `POST` no such guarantee. If you can't establish that it's safe to repeat, work from the logs and any other saved evidence. Say when a likely cause remains unproven.

---
title: Debugging a server error
module: api-and-data
order: 9
level: extended
summary: Keep the evidence from the failed request and use it to narrow the cause. Reproduce the failure last in a test environment.
minutes: 2
prerequisites: [api-and-data/http-semantics, test-design/defect-reports]
outcomes:
  - Keep the evidence before anything else changes.
  - Decide whether a controlled repeat is safe.
  - Isolate a suspected cause and test whether it produces the error.
useWhen:
  - An API reports an unexpected failure and you need to explain what went wrong.
avoidWhen:
  - You are about to resend a write without knowing what it already did.
questionTopics: [api]
sources:
  - { label: "IETF: HTTP Semantics, sections 9.2 and 15.6.1", url: "https://www.rfc-editor.org/rfc/rfc9110.html", type: primary }
  - { label: "ISTQB: Foundation level syllabus, testing and debugging", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "OWASP: Error handling", url: "https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html", type: primary }
  - { label: "Google SRE book: Effective troubleshooting", url: "https://sre.google/sre-book/effective-troubleshooting/", type: practitioner }
---
## What it is

HTTP `500` means a server hit an unexpected condition that kept it from completing the request. The code tells you what the caller saw. It does not tell you why it happened or whether the server saved a change before it failed.

## How it works

If people using the live service are affected, help reduce the harm first and keep the evidence you already have. Suppose a `POST` to create an order returned `500`. Work from that attempt before trying to make it happen again.

1. Record the request method, path and time, along with the response and the build you tested. Remove sensitive values from anything you share. Say what you expected to happen.
2. Look for the failing operation in the server log, the record the server writes as it works. A general error message in the reply can be intentional. Check whether the first request already saved an order.
3. Ask what changed near the first failure. For example, the log could show that the order was saved and a new receipt formatter then failed. Check the formatter change rather than guessing at a database fault.
4. Reproduce last, in a test environment. Test the receipt formatter with a saved test order instead of resending the original `POST`. Compare the result with and without the formatter change. Keep the order and settings the same.

## Why it helps

The original log may show a failure you cannot recreate. A focused reproduction tests whether the suspected change actually causes the fault. ISTQB distinguishes finding the failure from debugging, which finds and fixes the defect. Once the fix is in place, check that the original failure no longer happens.

## When not to use it

If you need to send the same request again, make one controlled repeat in a test environment and only if it is safe or idempotent. A safe method, such as `GET`, does not ask the server to change data. An idempotent request has the same intended effect when you send it more than once.

An order creation `POST` has no such guarantee. Repeating it could create a second order. If you can't establish that the operation is safe to repeat, use the logs and saved evidence. Report any likely cause you could not prove.

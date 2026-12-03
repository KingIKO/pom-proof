---
title: API security testing
module: accessibility-performance-security
order: 6
level: extended
summary: Check permissions at the API for each action, record and field. Check the rules for credentials and request limits separately.
minutes: 2
prerequisites: [api-and-data/api-test-design, accessibility-performance-security/security-testing-basics]
outcomes:
  - Build a permission matrix for a known record and more than one role.
  - Check that the reply exposes only allowed fields and denied writes leave data unchanged.
  - Keep request-limit checks inside an agreed test scope.
useWhen:
  - An endpoint accepts a record identifier or returns fields that different roles may see.
avoidWhen:
  - Your only evidence is a hidden button or a filtered list in the browser.
questionTopics: [security, api, test-design]
practiceTopics: [authorization, api-testing, file-upload]
sources:
  - { label: "OWASP: API Security Top 10 (2023)", url: "https://api-security.owasp.org/editions/2023/en/0x11-t10/", type: primary }
  - { label: "OWASP: Broken Authentication", url: "https://api-security.owasp.org/editions/2023/en/0xa2-broken-authentication/", type: primary }
  - { label: "OWASP: Unrestricted Resource Consumption", url: "https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/", type: primary }
---
## What it is

You need to prove that an invoice API keeps one account's records private. In an environment you may test, create a test invoice in each of two accounts. Agree which roles can read or change them.

| Test account | Check | Expected |
| --- | --- | --- |
| Invoice owner | Read its invoice. | The allowed fields come back. |
| Same account's viewer | Read the invoice, then change the amount. | The read works. The write returns `403`, and the amount stays the same. |
| Another account's owner | Read its own invoice. | The allowed fields come back. |
| Another account's owner | Read the first invoice by its ID. | The API returns the documented `403`, or `404` if the record is hidden, with no invoice data. |
| No signed-in account | Read the first invoice by its ID. | The API returns `401`, with no invoice data. |

## How it works

Send the cases to the API using known test records. Check the documented reply for each case. For a denied write, read the record using a permitted account and confirm it didn't change.

Authentication checks who sent the request. Authorisation checks what that caller may do. OWASP's 2023 API list starts with Broken Object Level Authorization (BOLA), a missing or incorrect permission check for a specific object. An object is a record, like this invoice.

Checking whether a role may call the endpoint at all is a separate authorisation decision. Checking which fields that role may read or change is another.

## Why it helps

A viewer might be allowed to read the invoice total but not the billing notes. Check the fields in the raw reply, including ones the screen never displays. Keep a working read for every signed-in account. Otherwise a broken sign-in, or a service that denies everything, can make a refusal look right.

## When not to use it

A passing permission check doesn't test all of API security. Check that invalid or expired credentials are refused. Check the documented rate limit, the rule for how many requests a caller may make over time. Use a small limit agreed for the test environment. Check that the API accepts the last allowed request and refuses the next one.

Don't use a shared service to find how much traffic it can take.

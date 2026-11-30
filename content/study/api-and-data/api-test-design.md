---
title: What to check in an API test
module: api-and-data
order: 2
level: core
summary: Check the response and what the request did. Test identity and permission in separate cases.
minutes: 3
prerequisites: [api-and-data/http-semantics, test-design/equivalence-and-boundaries]
outcomes:
  - Choose checks for the status, headers, body and schema of a response.
  - Test a protected endpoint with missing credentials and with an account that lacks permission.
  - Explain why an order can match the schema but still have the wrong total.
  - Verify what a write changed by reading the saved record.
useWhen:
  - Check service rules, rejected input or changes that can be read back from the API.
avoidWhen:
  - A saved copy of the entire response would fail on changes the contract allows.
  - The result you need to prove is in the browser, such as an error message a user can see.
questionTopics: [api]
examples:
  - title: Check an order after it appears
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          const jsonType = /^application\/json(?:\s*;|$)/i;

          test('order 42 becomes readable', async ({ request }) => {
            await expect.poll(async () => {
              const reply = await request.get('/orders/42');
              const status = reply.status();
              const type = reply.headers()['content-type'] ?? '';
              const body = status === 200 && jsonType.test(type)
                ? await reply.json()
                : null;
              return { status, type, body };
            }).toMatchObject({
              status: 200,
              type: jsonType,
              body: { id: 42, totalCents: 1500 },
            });
          });
sources:
  - { label: "OpenAPI: Describing requests and responses", url: "https://spec.openapis.org/oas/latest.html", type: primary }
  - { label: "Playwright: API testing", url: "https://playwright.dev/docs/api-testing", type: primary }
  - { label: "JSON Schema: Creating your first schema", url: "https://json-schema.org/learn/getting-started-step-by-step", type: primary }
  - { label: "OWASP: API Security Top 10 (2023)", url: "https://api-security.owasp.org/editions/2023/en/0x11-t10/", type: primary }
  - { label: "OWASP: Authentication", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: Authorization", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html", type: primary }
---
## What it is

An API lets one program ask another to do something, such as return an order. An API test sends a request and checks it against the contract, which is what the service promises callers. Playwright can send that request without opening a browser page.

## How it works

Start with a valid request, then give invalid inputs and denied access their own cases. If the API has an OpenAPI description, use that document to find the allowed inputs and expected replies.

1. **Status.** Check the result code the API promises for that case. For a saved order, this API promises `200`.
2. **Headers.** Check the named fields that describe the reply. For example, `Content-Type` tells the caller how to read the body. This reply uses `application/json`.
3. **Body.** Check the data or error details the caller needs. Order `42` must return `id` equal to `42` and `totalCents` equal to `1500`.
4. **Schema.** Validate the body against rules for its fields, types and allowed values. For example, a JSON Schema can require `totalCents` to be a whole number of zero or more.

Authentication checks identity. Authorisation checks permission to take an action or see a record. For an API that requires a sign-in token, make one request without it. Then send a valid token for an account that lacks permission. In both cases, check the denial matches the contract and exposes no protected data.

Compare [401 and 403 in the HTTP lesson](../http-semantics/) before choosing the expected codes.

Check record-level permission too. In a test environment, give two test accounts an order each and confirm that neither can read the other's order. OWASP lists broken object-level authorisation first in its 2023 API risks.

## Why it helps

Read the order back after a write to catch a success reply that did not save the expected data. The example uses `baseURL` for the test server's address. Its setup starts order creation in the background, so the test repeats the read until the order appears.

## When not to use it

Avoid matching an entire reply byte for byte if the contract lets parts change, such as a generated timestamp. Check the fields that matter and run the agreed schema separately. A schema can accept a whole number like `1000` when the correct total is `1500`. Use a browser test if the behaviour to prove is what a user sees.

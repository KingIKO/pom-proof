---
title: What to check in an API test
module: api-and-data
order: 2
level: core
summary: Check the response and what the request did. Test identity and permission in separate cases.
minutes: 4
prerequisites: [api-and-data/http-semantics, test-design/equivalence-and-boundaries]
outcomes:
  - Choose checks for the status, headers, body and schema of a response.
  - Test a protected endpoint with missing credentials and with an account that lacks permission.
  - Explain why an order can match the schema but still have the wrong total.
  - Verify what a write changed by reading the saved record.
useWhen:
  - You need to check service rules, rejected input or changes the API lets you read back.
avoidWhen:
  - A saved copy of the entire response would fail on changes the contract allows.
  - The result you need to prove is in the browser, such as an error message a user can see.
mistakes:
  - mistake: Accept the order total because its value passes the schema check.
    instead: Calculate the expected total from the known order inputs. Check `totalCents` against that value as well as checking the schema.
  - mistake: Check only the create reply to decide whether the order was saved correctly.
    instead: Fetch the order using the returned `id` and compare the saved fields with the expected values.
questionTopics: [api]
practiceTopics: [authorization]
examples:
  - title: Create an order and read it back
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('a new order is saved with its total', async ({ request }) => {
            const created = await request.post('/orders', {
              data: { item: 'notebook', quantity: 3, unitCents: 500 },
            });
            expect(created.status()).toBe(201);
            const { id } = await created.json();

            const saved = await request.get(`/orders/${id}`);
            expect(saved.status()).toBe(200);
            expect(saved.headers()['content-type'])
              .toMatch(/^application\/json(?:\s*;|$)/i);
            expect(await saved.json())
              .toMatchObject({ id, totalCents: 1500 });
          });
sources:
  - { label: "OpenAPI: Describing requests and responses", url: "https://spec.openapis.org/oas/latest.html", type: primary }
  - { label: "IETF: HTTP semantics (RFC 9110)", url: "https://www.rfc-editor.org/rfc/rfc9110.html", type: primary }
  - { label: "Playwright: API testing", url: "https://playwright.dev/docs/api-testing", type: primary }
  - { label: "JSON Schema: Creating your first schema", url: "https://json-schema.org/learn/getting-started-step-by-step", type: primary }
  - { label: "OWASP: API Security Top 10 (2023)", url: "https://api-security.owasp.org/editions/2023/en/0x11-t10/", type: primary }
  - { label: "OWASP: Authentication", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: Authorization", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html", type: primary }
---
## What it is

An API lets one program ask another to do something, such as return an order. An API test checks the request's result against the contract, which is what the service promises callers. Playwright can send the request without opening a browser page.

## How it works

Start with a valid request, then test invalid inputs and denied access separately. Use the OpenAPI description, if available, to find the allowed inputs and documented replies.

1. **Status.** Check the exact code the API promises for that case. This API promises `201` for a new order, `200` for a read and `400` for invalid input.
2. **Headers.** Check the named fields that describe the reply. For example, `Content-Type` tells the caller how to read the body. This reply uses `application/json`.
3. **Body.** Check the data or error details the caller needs. An order of three 500-cent notebooks must return `totalCents` equal to `1500`.
4. **Schema.** Validate the body against rules for its fields, types and allowed values. For example, a JSON Schema can require `totalCents` to be a whole number of zero or more.

Authentication checks identity. Authorisation checks permission to take an action or see a record. For an API that requires a sign-in token, try these requests.

| Request | Expected reply |
| --- | --- |
| No token or an invalid token | `401` |
| Valid token without permission | `403`, or `404` if the record is hidden |
| Read another user's order | Denied, using the code the contract sets |

Check that each denial exposes no protected data and changes nothing.

In a test environment, give two accounts an order each. Confirm that each can read its own order and not the other's. OWASP lists broken object-level authorisation first in its 2023 API risks.

## Why it helps

Reading back catches a success reply that did not save the expected data. The example creates an order and reads it by its returned `id`. It shows no schema check or denial case.

The `baseURL` setting gives the test server's address. Each reply is final, so the test checks it once. Browser checks can retry because the page can still change.

The [test data lesson](../../framework-design/test-data/) shows how to remove the order.

## When not to use it

Avoid matching an entire reply byte for byte if the contract lets parts change, such as a generated timestamp. Check the fields that matter and run the agreed schema separately. A schema can accept a whole number like `1000` when the correct total is `1500`. Use a browser test if the behaviour to prove is what a user sees.

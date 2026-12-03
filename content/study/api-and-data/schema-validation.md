---
title: Validate API responses against a schema
module: api-and-data
order: 4
level: extended
summary: Use the schema for the documented reply, then check what the request should have returned.
minutes: 3
prerequisites: [api-and-data/api-test-design]
outcomes:
  - Find the response schema for a status and content type in OpenAPI.
  - Explain how a validator catches a missing field or a wrong type.
useWhen:
  - You need to check that an API reply still fits the agreed format.
avoidWhen:
  - The only check for a calculated value is whether its type matches.
questionTopics: [api, javascript-typescript]
examples:
  - title: Validate a catalog item's price
    variants:
      - lang: ts
        label: Ajv with TypeScript
        code: |
          import { Ajv2020 } from 'ajv/dist/2020.js';

          const ajv = new Ajv2020();
          const validate = ajv.compile({
            type: 'object',
            properties: { priceCents: { type: 'integer', minimum: 0 } },
            required: ['priceCents'],
          });
          const check = (body: unknown) =>
            validate(body) ? 'valid' : ajv.errorsText(validate.errors);

          // valid
          console.log(check({ priceCents: 1299 }));
          // data/priceCents must be integer
          console.log(check({ priceCents: '1299' }));
          // data must have required property 'priceCents'
          console.log(check({}));
          // data/priceCents must be >= 0
          console.log(check({ priceCents: -1 }));
sources:
  - { label: "OpenAPI: Response and schema objects", url: "https://spec.openapis.org/oas/latest.html", type: primary }
  - { label: "JSON Schema: Creating a schema", url: "https://json-schema.org/learn/getting-started-step-by-step", type: primary }
  - { label: "Ajv: Getting started", url: "https://ajv.js.org/guide/getting-started.html", type: primary }
  - { label: "Ajv: JSON Schema versions", url: "https://ajv.js.org/json-schema.html", type: primary }
  - { label: "JSON Schema: Object properties", url: "https://json-schema.org/understanding-json-schema/reference/object", type: primary }
whatChanged:
  checked: 2026-12-01
  items:
    - The latest published OpenAPI Specification is 3.2.1, dated 10 September 2026.
---
## What it is

OpenAPI describes an HTTP API in a form people and tools can read. Its response descriptions can include JSON Schema rules for the body. A validator compares the actual JSON data against those rules.

## How it works

Suppose the catalog promises a required price in whole cents, zero or above. Here is what its price schema would accept.

| Input | Result |
| --- | --- |
| `priceCents` is `1299`. | Pass |
| `priceCents` is `"1299"`. | Type rule fails. |
| No `priceCents` field | Required field is missing. |
| `priceCents` is `-1`. | Minimum rule fails. |
| `priceCents` of `1299` and an extra `note` field | The reply passes. Extra fields are allowed unless the schema forbids them. |

1. Find the operation in OpenAPI by its method and path. Pick the response for the expected status and content type, such as `200` with `application/json`.
2. Run a validator that supports the schema's dialect, meaning the set of rules it uses. OpenAPI 3.2 schemas build on JSON Schema draft 2020-12 by default. Ajv is a JavaScript library that validates JSON. The example uses `Ajv2020` to compile a small schema into a validation function.
3. Report the field and the rule when validation fails, as the example does. In a suite, load the schema from the API description instead of copying its rules. The example writes a small schema inline to stay short.

## Why it helps

One validator checks required fields, types and limits together. It can catch a missing field even if that field was not the focus of the test.

## When not to use it

The schema allows `1299` even if a customer's discount should bring the price to `999`. Add a value check based on that request. If the API documents a schema for an error reply, use that schema to check it.

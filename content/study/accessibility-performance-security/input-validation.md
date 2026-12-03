---
title: Input validation in the browser and on the server
module: accessibility-performance-security
order: 4
level: extended
summary: The browser gives quick feedback. Test the server directly to make sure it rejects invalid values and handles valid punctuation as data.
minutes: 4
prerequisites: [test-design/equivalence-and-boundaries, api-and-data/http-semantics]
outcomes:
  - Explain what the browser and server checks each do.
  - Check that the server rejects invalid input without saving it.
  - Check that a quote follows the field's rules without exposing database details.
useWhen:
  - A form or API accepts values that the app will store or use.
avoidWhen:
  - Your only evidence is a message displayed before the form sends its request.
practiceTopics: [string-validation, validation]
questionTopics: [security, api, test-design]
examples:
  - title: Send names to the server without the form
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          // Use a test user's base URL and sign-in headers.
          test('accept a valid name and reject an empty one', async ({ request }) => {
            const profile = '/api/profiles/test';
            // A new name each run, so a name saved earlier can't pass.
            const name = `O'Neil ${Date.now()}`;

            const accepted = await request.patch(profile, {
              data: { name },
            });
            await expect(accepted).toBeOK();

            const rejected = await request.patch(profile, {
              data: { name: '' },
            });
            expect(rejected.status()).toBe(422);
            expect(await rejected.json()).toEqual({
              error: 'Name is required',
            });

            // The rejected name was not saved.
            const saved = await request.get(profile);
            expect(await saved.json()).toEqual({ name });
          });
sources:
  - { label: "OWASP: Input validation", url: "https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: SQL injection prevention", url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: Error handling", url: "https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html", type: primary }
  - { label: "Playwright: API testing", url: "https://playwright.dev/docs/api-testing", type: primary }
---
## What it is

Input validation checks that a value follows the app's rules. A booking date must have the right format. The end date must also come after the start date. The browser can give quick feedback before a form submits. The server must check the rules again because a request can reach it without going through the form.

## How it works

Ask what the field accepts: its type, format, length and whether it's required. Say a profile name is required and can contain apostrophes. Start with a test profile whose name you know, so you can tell if it changed.

Values to send:

- Empty name: expect a `4xx` saying the name is required. The old name stays.
- Name over the limit: expect a `4xx` saying the name is too long. The old name stays.
- `O'Neil`: expect success. The app saves and returns the name unchanged.

1. In the browser, clear the name and check that the form tells the user how to correct it.
2. Send each value straight to the API, the interface that receives requests. Playwright can send these requests without opening the page.
3. Check the reply, then read the stored profile. A `4xx` code signals a problem with the request. Expect the exact code the API promises.

If another field rejects a quote, expect an ordinary validation error for that field. No reply should show database error text, even when something unexpected goes wrong. The caller gets a general error message, and the details stay in the server log.

## Why it helps

A browser test checks what the user sees. A direct request checks whether the server enforces the rule. Reading the profile again catches a server that reports an error but saves the value anyway.

SQL is a language for giving instructions to a database. SQL injection can happen when the database reads part of an input value as an instruction. A parameterised query gives the database the instruction and the input value separately.

OWASP's example input is `tom' or '1'='1`. Joined into the query text, it adds a condition. Passed as a parameter, it's only a username to match. In your test environment, submit it as the username on a sign-in form. Expect the same failure as for any unknown user, with no database error.

## When not to use it

Don't ban punctuation across all fields to prevent SQL injection. That rejects real names and doesn't make a query safe. Check that queries receive names as separate values. Saving one name correctly tells you how that case behaved. It can't prove every database call handles input safely.

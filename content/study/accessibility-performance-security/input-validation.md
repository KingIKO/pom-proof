---
title: Input validation in the browser and on the server
module: accessibility-performance-security
order: 6
level: extended
summary: The browser gives quick feedback. Test the server directly to make sure it rejects invalid values and handles valid punctuation as data.
minutes: 2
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
questionTopics: [security, api]
sources:
  - { label: "OWASP: Input validation", url: "https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: SQL injection prevention", url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: Error handling", url: "https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html", type: primary }
  - { label: "Playwright: API testing", url: "https://playwright.dev/docs/api-testing", type: primary }
---
## What it is

Input validation checks that a value follows the app's rules. A booking date must have the right format. The end date must also come after the start date. The browser can give quick feedback before a form submits. The server must check the rules again because a request can reach it without going through the form.

## How it works

Start by asking what the field accepts. For example, a profile name is required and may contain apostrophes. Test both a value the rules reject and a value they accept. Use a test profile with a known name so you can tell if a request changed it.

1. In the browser, clear the name and check that the form tells the user how to correct it.
2. Send the empty name directly to the API, the interface that receives requests. Playwright can send that request without opening the page. Expect the documented `4xx` status, a code for a problem with the request, and a message that says the name is required. Read the test profile again and check that its name did not change.
3. Send `O'Neil` as the name and check that the app saves and returns it unchanged. If a different field's rules reject a quote, expect an ordinary validation error for that field.

Never expose database error text in the response, even when a request causes an unexpected error. Give the caller a general message for that error and keep the technical details in the server log.

## Why it helps

A browser test checks what the user sees. The direct request checks whether the server applies the rule on its own. Reading the profile again also catches a partial failure where the server reports an error but saves the value.

SQL is a language for giving instructions to a database. SQL injection can happen when the database reads part of an input value as an instruction. A parameterised query gives the database the instruction and the input value separately. The name stays data, including the apostrophe.

## When not to use it

Don't ban punctuation across every field to try to prevent SQL injection. Define what each field accepts, and check that code which uses a name in a query passes it as a separate value. Saving one name correctly shows how that case behaved. It cannot prove that every database call handles input safely.

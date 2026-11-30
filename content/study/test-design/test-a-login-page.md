---
title: How to test a login page
module: test-design
order: 8
level: core
summary: Start with the sign-in rules. Then check who gets in, what failures reveal and when other ways into the account stop working.
minutes: 3
prerequisites: [testing-foundations/test-process, test-design/equivalence-and-boundaries]
outcomes:
  - Ask for the rules that change what you expect from sign-in.
  - Choose a successful case and isolate one mistake in each negative test.
  - Compare the responses for an unknown email and a wrong password.
  - Check how a remembered session and an unused reset link expire.
useWhen:
  - A sign-in form is new or the rules for getting into an account are changing.
avoidWhen:
  - You have an input list but still need agreement on what each result should be.
questionTopics: [test-design]
practiceTopics: [authentication]
sources:
  - { label: "ISTQB Foundation Level syllabus: Test analysis, section 1.4.1", url: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf", type: primary }
  - { label: "OWASP: Authentication", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: SQL injection prevention", url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: Error handling", url: "https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: Forgot password", url: "https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: Testing Remember me", url: "https://wstg.owasp.org/v4.2/4-Web_Application_Security_Testing/04-Authentication_Testing/05-Testing_for_Vulnerable_Remember_Password/", type: primary }
  - { label: "OWASP: Session management", url: "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html", type: primary }
  - { label: "NIST: Password requirements", url: "https://pages.nist.gov/800-63-4/sp800-63b.html", type: primary }
---
## What it is

A login test checks account access and how sign-in fails. Ask which fields are required and what lengths and characters they accept. Ask about repeated failures, Remember me and password reset. Find out when each feature applies and how long it lasts.

## How it works

### Sign in with email and password

On a test site, start each case signed out. The happy path uses valid details. In a negative test, make one change the app should refuse. Lockout blocks sign-in after repeated failures.

| Try | Expect |
| --- | --- |
| Enter valid details | The right account opens |
| Enter a wrong password | Sign-in fails |
| Use an email with no account | Same message, response body and status as a wrong password |
| Leave one required field blank | Sign-in fails |
| Enter an email without `@` | Sign-in fails |
| Use the shortest allowed password | Sign-in works |
| Use the longest allowed password | Sign-in works |
| Enter that password, last character changed | Sign-in fails |
| If allowed, try a password with a space | Sign-in works |
| Put `'` inside a valid email, then a password | Sign-in fails with no database details |
| Try the right password just below lockout | Sign-in works |
| Try the right password once locked out | Sign-in fails until recovery |

After each refusal, check that a protected page stays blocked. OWASP recommends a generic error, such as “Email or password is wrong.” Teams can decide by how critical the app is.

Set each test password first. NIST recommends a maximum of 64 characters or more.

Throttling limits repeat attempts. Use separate accounts for throttling and lockout. Check that recovery restores access.

### Remember me and password reset

1. If Remember me promises sign-in across restarts, restart the browser with it on. Check that you stay signed in. Repeat with it off and compare with the rules. Check that the app stores no password in cookies or browser storage.
2. A session is the signed-in state. Sign out and check that the server rejects your test account's old session cookie. At the server's time limit, expect sign-in again even during use.
3. Request a reset for a known and an unknown email. Expect the same reply and no account change just for asking.
4. Reset with a fresh link. Check that the new password works and the old one fails. Try the used link and a separate unused link past its expiry. Both should fail and leave the password unchanged.

## Why it helps

One mistake per test shows which rule failed. Matching errors help hide whether the account exists. OWASP warns that response times can give it away.

## When not to use it

If nobody knows when a reset link expires, record the gap. Agree on the rule before using it to judge the result.

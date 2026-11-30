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
  - { label: "OWASP: Forgot password", url: "https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html", type: primary }
  - { label: "OWASP: Testing Remember me", url: "https://wstg.owasp.org/v4.2/4-Web_Application_Security_Testing/04-Authentication_Testing/05-Testing_for_Vulnerable_Remember_Password/", type: primary }
  - { label: "OWASP: Session management", url: "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html", type: primary }
  - { label: "NIST: Password requirements", url: "https://pages.nist.gov/800-63-4/sp800-63b.html", type: primary }
---
## What it is

A login test checks who can access an account and what happens when access is refused. Before choosing inputs, ask which fields are required and which values they accept. Ask how repeated failures are handled, whether reset and Remember me are offered, and how long each lasts.

## How it works

### Sign in with email and password

1. Start signed out in a test environment. Enter the correct details for a known test account and check that its own protected page opens.
2. Start signed out again for each negative test, a check that tries one mistake. Leave a required field empty, use an invalid email format or enter the wrong password. Change only one thing per case. Expect refusal and check that the protected page stays closed.
3. Compare a known email with a wrong password against an unknown email. Following OWASP security guidance, expect the same generic failure in the page and in the server response. For example, both can say “Email or password is wrong.”
4. Check throttling, which restricts repeated attempts. If the rules specify lockout, check just before the threshold and at it. Then verify the agreed way to regain access.
5. Try a long password allowed by the rules. NIST guidance recommends permitting a maximum of at least 64 characters. Change only its last character and expect refusal. If that attempt succeeds, the app may be cutting off the end.

### Remember me and password reset

1. If Remember me promises to keep a user signed in after a browser restart, check that with the option selected. Check that the browser stores no password. A session is the signed-in state. Check that it ends on sign-out and at the server's time limit, even during use.
2. For password reset, compare a known email with an unknown one. Expect the same reply and no account change just for asking.
3. Complete a reset with a fresh link. Try the used link again and expect refusal. Test a separate, unused link after its agreed expiry time. Expect refusal again and verify that the password has not changed.

## Why it helps

Changing one input at a time makes it clear which rule a test checks. Comparing both failure responses checks that they give away no account details. Separate reset tests show that the link stops working for two different reasons.

## When not to use it

Avoid guessing expected results from what the current page does. If nobody knows when a reset link expires, record that gap and agree the rule before you call the case passed.

---
title: Security testing basics
module: accessibility-performance-security
order: 5
level: extended
summary: Turn a security risk into a check with a clear expected result. Use OWASP's awareness list, requirements and test guide for different jobs.
minutes: 2
prerequisites: [testing-foundations/risk-based-testing, accessibility-performance-security/input-validation]
outcomes:
  - Use the right OWASP resource for the risk, requirement or testing method.
  - Turn a feature's security rules into checks for allowed and denied behaviour.
useWhen:
  - A feature changes what people can see, submit or do after signing in.
avoidWhen:
  - You would treat a short risk list as proof that the whole app is secure.
questionTopics: [security]
whatChanged:
  checked: 2026-12-01
  items:
    - OWASP Top 10:2025 replaced the 2021 edition. Broken Access Control is still first, and Software Supply Chain Failures is third.
    - ASVS 5.0.0 was published on 30 May 2025. The released Web Security Testing Guide is version 4.2, with version 5.0 in development.
sources:
  - { label: "OWASP: Top 10 project", url: "https://owasp.org/projects/top-ten", type: primary }
  - { label: "OWASP: Top 10 risks for 2025", url: "https://top10.owasp.org/2025/", type: primary }
  - { label: "OWASP: A01 Broken Access Control", url: "https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/", type: primary }
  - { label: "OWASP: A05 Injection", url: "https://top10.owasp.org/2025/A05_2025-Injection/", type: primary }
  - { label: "OWASP: A07 Authentication Failures", url: "https://top10.owasp.org/2025/A07_2025-Authentication_Failures/", type: primary }
  - { label: "OWASP: Web Security Testing Guide", url: "https://owasp.org/projects/web-security-testing-guide", type: primary }
  - { label: "OWASP: Application Security Verification Standard", url: "https://asvs.owasp.org/", type: primary }
---
## What it is

You need to test a new invoice export in a portal you have permission to test. Start with the rules for the feature:

- A billing manager can export an invoice. A viewer who can read it cannot export it.
- A signed-out user cannot export anything. Check that the reply contains no invoice data.
- The server rejects an invalid date range and starts no export.

These checks cover access control, which decides what someone may do, and input handling, which decides what the app accepts. Use test accounts and made-up invoices.

## How it works

Use the resources from the Open Worldwide Application Security Project (OWASP) for different questions:

| Resource | Ask it this |
| --- | --- |
| OWASP Top 10 | Which of the most critical web security risks should I consider? |
| Application Security Verification Standard (ASVS) | Which requirements should the app meet? |
| Web Security Testing Guide (WSTG) | How do I test a web app for a weakness? |

Pick the requirements that fit the export. For example, the same permission must apply whether a viewer uses the screen or the application programming interface (API). Record the expected result for each role. Keep the test evidence so the team can repeat the check.

## Why it helps

This export touches several entries in the OWASP Top 10:2025:

- A01 Broken Access Control: check that neither a viewer nor a signed-out user can export an invoice.
- A05 Injection: if the export queries a database, check that the dates are passed as values, separate from the query instructions.
- A07 Authentication Failures: after signing out, check that the old session cannot start an export.

Checks tied to these rules can catch the same faults when billing code changes again.

## When not to use it

A passing Top 10 checklist doesn't establish full coverage. For example, the export checks say nothing about how the app checks the software it depends on. OWASP calls the Top 10 an awareness document. Don't present the checklist as a penetration test, an authorised attempt to find ways into a system. Use your feature checks as evidence for the behaviours you exercised and record what's left untested.

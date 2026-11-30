---
title: Configuration, environments and secrets
module: framework-design
order: 6
level: extended
summary: Use the same tests in different environments by supplying settings at run time. Keep credentials and saved sign-in state out of Git.
minutes: 2
prerequisites: [framework-design/fixtures-and-setup]
outcomes:
  - Distinguish settings that vary by environment from values that belong in the test.
  - Explain how a local run and an automated job get their credentials.
  - Say what to do first if someone commits a secret.
useWhen:
  - Your suite needs to switch destinations without edits to test files.
avoidWhen:
  - You would have to edit the test or store a credential in Git to make the run work.
questionTopics: [framework-design]
practiceTopics: [test-config]
sources:
  - { label: "The Twelve-Factor App: Configuration", url: "https://12factor.net/config", type: primary }
  - { label: "Playwright: Test projects", url: "https://playwright.dev/docs/test-projects", type: primary }
  - { label: "Playwright: Authentication state", url: "https://playwright.dev/docs/auth", type: primary }
  - { label: "GitHub Actions: Using secrets", url: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets", type: primary }
  - { label: "Git: Ignore rules", url: "https://git-scm.com/docs/gitignore", type: primary }
  - { label: "GitHub: Secret scanning", url: "https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning", type: primary }
  - { label: "GitHub: Removing sensitive data", url: "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository", type: primary }
  - { label: "OWASP: Secrets management", url: "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html", type: primary }
  - { label: "CWE-798: Hard-coded credentials", url: "https://cwe.mitre.org/data/definitions/798.html", type: primary }
---
## What it is

Configuration holds settings such as the site address that can change between environments. An environment is a place where the app runs, such as a shared test site. A secret is a value that grants access, such as a password or a token for a service.

## How it works

Suppose the same invoice check runs on a shared test site and a temporary copy. Each has its own base URL, the starting address for relative links, and its own token.

1. Supply the URL and token separately as environment variables, which are named values passed to the running program. In Playwright, a project is a group of tests with its own settings. Use projects when the same suite needs different browser or environment settings.
2. If your local setup reads values from a `.env` file, add that file to `.gitignore` before storing credentials in it. The `.gitignore` file tells Git to leave matching untracked files alone. It does nothing to files Git already tracks and removes nothing from past commits.
3. In continuous integration (CI), the service running tests automatically, pass the token from the job's secret store. Keep secret values out of logs. If a required value is missing, report its name and stop instead of testing another site by mistake.
4. If Playwright saves the signed-in browser state, treat that file as a secret too. It can contain values that let someone act as the test account. Save it in an ignored folder and keep it out of commits.

## Why it helps

The same invoice test can target either site without an edit. A check from the Twelve-Factor App guide is whether you could publish the code without exposing credentials. That still leaves useful fixed values in the test, such as the expected total for its example invoice.

## When not to use it

An ignore rule cannot contain a leak after a commit. If a token was committed, revoke or rotate it first. Revoking disables the token, and rotating replaces it and retires the old value. Update the secret store, then decide whether you also need to remove the old value from Git history.

GitHub can scan repository history for recognised secret types. A clean scan does not prove the files contain no sensitive values.

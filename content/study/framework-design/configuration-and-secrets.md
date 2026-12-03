---
title: Configuration, environments and secrets
module: framework-design
order: 6
level: extended
summary: Use the same tests in different environments by supplying settings at run time. Keep credentials and saved sign-in state out of Git.
minutes: 3
prerequisites: [framework-design/fixtures-and-setup]
outcomes:
  - Distinguish settings that vary by environment from values that belong in the test.
  - Explain how a local run and an automated job get their credentials.
  - Say what to do first if someone commits a secret.
useWhen:
  - Your suite needs to switch destinations without edits to test files.
avoidWhen:
  - You would have to edit the test or store a credential in Git to make the run work.
questionTopics: [framework-design, ci-git-docker]
practiceTopics: [test-config, test-code-review]
examples:
  - title: The same check on any site
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          function required(name: string): string {
            const value = process.env[name];
            if (!value?.trim()) throw new Error(`Set ${name} before running the tests.`);
            return value;
          }

          const baseURL = required('BASE_URL');
          const token = required('API_TOKEN');
          test.use({ baseURL });

          test('the invoice shows its total', async ({ request }) => {
            const reply = await request.get('/api/invoices/INV-7', {
              headers: { Authorization: `Bearer ${token}` },
            });
            await expect(reply).toBeOK();
            const invoice = await reply.json();
            expect(invoice).toMatchObject({ id: 'INV-7', total: 120 });
          });
sources:
  - { label: "The Twelve-Factor App: Configuration", url: "https://12factor.net/config", type: primary }
  - { label: "Playwright: Test projects", url: "https://playwright.dev/docs/test-projects", type: primary }
  - { label: "Playwright: Authentication state", url: "https://playwright.dev/docs/auth", type: primary }
  - { label: "GitHub Actions: Using secrets", url: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets", type: primary }
  - { label: "Git: Ignore rules", url: "https://git-scm.com/docs/gitignore", type: primary }
  - { label: "GitHub: Secret scanning", url: "https://docs.github.com/en/code-security/concepts/secret-security/secret-scanning", type: primary }
  - { label: "GitHub: Removing sensitive data", url: "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository", type: primary }
  - { label: "OWASP: Secrets management", url: "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html", type: primary }
  - { label: "CWE-798: Hard-coded credentials", url: "https://cwe.mitre.org/data/definitions/798.html", type: primary }
---
## What it is

Configuration holds settings such as the site address that can change between environments. An environment is a place where the app runs, such as a shared test site. A secret is a value that grants access, such as a password or a token for a service.

## How it works

The same invoice check runs on a shared test site and a temporary copy. Each needs its own token and base URL, the starting address for relative links.

| Value | Where it lives |
| --- | --- |
| Expected total | The test, in Git |
| Base URL | Environment variable or project setting |
| Token, local run | Ignored `.env` if your setup uses one |
| Token, CI run | CI secret store |
| Saved sign-in state | Ignored folder |

Supply the URL and token as separate environment variables, named values passed to the running program. In Playwright, a project is a group of tests with its own settings. Use projects to run the same suite with different browser or environment settings.

A `.env` file holds names and values for a local run. If your setup reads one, add it to `.gitignore` before saving credentials. Git ignores matching untracked files. Files Git already tracks stay tracked, and past commits keep their contents.

A continuous integration (CI) service runs checks when code changes. Pass the token from the job's secret store and keep it out of logs. GitHub Actions supplies an empty string for an unset secret. Stop if a value is missing and name the setting so nobody tests the wrong site.

Treat saved Playwright sign-in state as a secret too. A file that stores it may let someone act as the test account.

## Why it helps

The invoice test can switch sites without an edit. Someone who reads a hard-coded password can use it while it is valid. The Twelve-Factor App guide asks whether you could publish the code without revealing credentials. The expected total for a test invoice can stay in the test.

## When not to use it

An ignore rule cannot contain a leak after a commit. If a token was committed, revoke or rotate it first. Revoking disables the token, and rotating replaces it and retires the old value. Update the secret store, then decide whether you also need to remove the old value from Git history.

GitHub can scan repository history for recognised secret types. A clean scan does not prove the files contain no sensitive values.

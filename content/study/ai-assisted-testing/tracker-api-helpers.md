---
title: API helpers for issue and test trackers
module: ai-assisted-testing
order: 7
level: extended
summary: A helper keeps tracker requests in one place. The test workflow reads a ticket, runs a check and sends the result back.
minutes: 2
prerequisites: [framework-design/configuration-and-secrets, api-and-data/http-semantics]
outcomes:
  - Describe how a test workflow uses a tracker helper before and after a run.
  - Explain why Jira uses a separate operation to change status.
  - Distinguish a failed tracker update from a failed test.
  - Plan for an expiring API token.
useWhen:
  - A test runner or agent needs to exchange information with a tracker.
avoidWhen:
  - The integration assumes that every tracker accepts the same requests.
questionTopics: [api]
sources:
  - { label: "Atlassian: Jira Cloud issue operations", url: "https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/", type: primary }
  - { label: "Atlassian: Jira Cloud REST API v3", url: "https://developer.atlassian.com/cloud/jira/platform/rest/v3/intro/", type: primary }
  - { label: "Atlassian: Basic authentication", url: "https://developer.atlassian.com/cloud/jira/platform/basic-auth-for-rest-apis/", type: primary }
  - { label: "Atlassian: API token expiry", url: "https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/", type: primary }
  - { label: "TestRail: Accessing the TestRail API", url: "https://support.testrail.com/hc/en-us/articles/7077039051284-Accessing-the-TestRail-API", type: primary }
  - { label: "Microsoft: Azure DevOps REST API", url: "https://learn.microsoft.com/en-us/rest/api/azure/devops/?view=azure-devops-rest-7.2", type: primary }
whatChanged:
  checked: 2026-11-30
  items:
    - Atlassian sets new API tokens to expire after one year by default. Plan to replace the token before its chosen expiry date.
---
## What it is

A tracker helper is a module that makes requests to an issue or test tracker on behalf of a script or agent. An API is the interface the tracker gives other programs. The helper can keep the sign-in details, request logs and error handling in one place.

## How it works

Suppose a Jira Cloud ticket asks you to verify the delivery fee. Split the work into four jobs:

1. Connect. Supply the tracker address and credentials. For simple scripts, Atlassian recommends basic authentication with an account email and an API token.
2. Read. Fetch the issue and read the requirement. Jira Cloud's version 3 API uses Atlassian Document Format, a structured document, for the description.
3. Act. Run the test against the delivery rule in the ticket and keep the result.
4. Update. Write the result to the agreed issue field. If that write fails, report it separately from the test result.

In Jira Cloud, editing an issue does not change its status. First ask Jira which transitions, or status changes, are available to the caller from the current status. Then call the separate transition operation if the required change is available.

## Why it helps

The script can say "read the ticket" and "record the result" without handling each request itself. If the test passes and the update fails, the report can say both. The team can then fix the tracker problem without mistaking it for a product defect.

## When not to use it

Reuse the pattern across trackers, with a helper for each tracker’s rules. TestRail uses `GET` for reads and `POST` for writes. Microsoft says each Azure DevOps REST request should include `api-version`, the requested version of the API.

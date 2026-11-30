---
title: API helpers for issue and test trackers
module: ai-assisted-testing
order: 7
level: extended
summary: A helper keeps tracker requests in one place. The test workflow reads a ticket, runs a check and sends the result back.
minutes: 3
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
examples:
  - title: Change the status of a Jira Cloud issue
    variants:
      - lang: http
        label: HTTP
        code: |
          # List allowed transitions.
          GET /rest/api/3/issue/SHOP-42/transitions

          # Use an ID from that list.
          # Success: 204 with no body.
          POST /rest/api/3/issue/SHOP-42/transitions
          Content-Type: application/json

          { "transition": { "id": "31" } }

          # Read the status back.
          GET /rest/api/3/issue/SHOP-42?fields=status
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
    - Since December 2024, new Atlassian API tokens expire after one year by default. Atlassian recommends tokens with scopes, which limit what a token can do.
---
## What it is

A tracker helper makes requests to an issue or test tracker for a script or agent. It uses an API, the interface the tracker gives other programs. The helper can keep sign-in, request logs and error handling in one place.

## How it works

A Jira Cloud ticket asks you to check the delivery fee. Give the helper four jobs:

1. Connect. Use the tracker address and credentials. For simple scripts, Atlassian recommends basic authentication with an email and API token. It says this is less secure than other methods.
2. Read. Fetch the issue and read the requirement. Jira Cloud's version 3 API uses Atlassian Document Format, a structured document, for the description.
3. Act. Run the test against the delivery rule and keep the result.
4. Update. Write the result to the agreed field and leave the description intact. If the write fails, report that separately.

Jira's edit operation ignores transitions, or status changes. List the transitions the caller can make from the current status. An empty list can mean none are available or the account lacks permission. If the change you want is listed, make it with the separate transition request and read the status back.

## Why it helps

The script can ask the helper to read the ticket and record the result without making each request itself. If the test passes and the update fails, report both: "Delivery fee test passed. SHOP-42 was not updated." The team knows to fix the tracker problem.

New Atlassian tokens expire after one year by default. Choose a shorter lifetime if the job allows it. Record the expiry date and replace the token before then. Have the helper report a failed sign-in separately.

## When not to use it

Reuse the pattern across trackers, with a helper for each tracker’s rules. TestRail uses `GET` for reads and `POST` for writes. Microsoft says each Azure DevOps REST request should include `api-version`, the requested version of the API.

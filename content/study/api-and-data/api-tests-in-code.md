---
title: API tests in code
module: api-and-data
order: 3
level: extended
summary: Give related tests one place for request settings and shared checks. Keep the result each case expects beside the request.
minutes: 3
prerequisites: [api-and-data/api-test-design]
outcomes:
  - Configure a base address and credentials once for related API tests.
  - Explain where to put a shared response check in REST Assured.
  - Use Playwright's request fixture without opening a browser.
useWhen:
  - You need to run API checks with the same tools as the UI suite.
avoidWhen:
  - A shared success check would prevent a test from checking an error reply.
questionTopics: [api]
examples:
  - title: Read the catalog with shared request settings
    variants:
      - lang: ts
        label: Playwright Test
        code: |
          import { expect, test } from '@playwright/test';

          test('the catalog is available', async ({ request }) => {
            const reply = await request.get('/catalog');
            await expect(reply).toBeOK();
          });
      - lang: java
        label: REST Assured
        code: |
          import static io.restassured.RestAssured.given;
          import io.restassured.builder.RequestSpecBuilder;
          import io.restassured.builder.ResponseSpecBuilder;

          class CatalogCheck {
            public static void main(String[] args) {
              var catalog = new RequestSpecBuilder()
                  .setBaseUri(System.getenv("API_BASE_URL"))
                  .addHeader("Authorization",
                      "Bearer " + System.getenv("API_TOKEN"))
                  .build();
              var ok = new ResponseSpecBuilder()
                  .expectStatusCode(200)
                  .build();

              given(catalog)
                  .when().get("/catalog")
                  .then().spec(ok);
            }
          }
sources:
  - { label: "REST Assured: Releases and documentation", url: "https://rest-assured.io/", type: primary }
  - { label: "REST Assured: Specification reuse", url: "https://rest-assured.io/docs/usage/specification-reuse/", type: primary }
  - { label: "REST Assured: Request examples", url: "https://rest-assured.io/docs/usage/examples/", type: primary }
  - { label: "Playwright: API testing", url: "https://playwright.dev/docs/api-testing", type: primary }
  - { label: "Playwright: API response assertions", url: "https://playwright.dev/docs/api/class-apiresponseassertions", type: primary }
whatChanged:
  checked: 2026-12-01
  items:
    - REST Assured 7.0.0 shipped on 27 November 2026. The project publishes its documentation at rest-assured.io.
---
## What it is

Tests in code can share connection details across requests. A request specification is a reusable group of those details. A response specification groups checks several replies must pass.

## How it works

Suppose two tests read from the same catalog API. Both need the same server address and token, but only one expects success.

| Put here | Example |
| --- | --- |
| Shared settings | The test server and a sign-in token. |
| In each test | The URL path and the expected outcome. |

1. In Playwright, set `baseURL` to the server address and set the token header under `extraHTTPHeaders` in the test config. Read the token from the environment. The built-in `request` fixture supplies a client that uses those settings.
2. In REST Assured, build a request specification with `RequestSpecBuilder`. Use `ResponseSpecBuilder` for checks several cases share. `given` sets up the request, `when` sends it and `then` checks the reply.

Set `API_BASE_URL` and `API_TOKEN` in the environment to run the Java example. Give the Playwright config the same address and credentials.

Result: with valid settings, the example reads `/catalog`. Playwright checks for a successful status in the `2xx` range. The REST Assured version checks for exactly `200`. Both inspect the reply already received.

## Why it helps

Changing the test server takes one config edit. The test still shows which resource it reads and what it expects. The same request fixture can create server data before a browser test opens the page.

## When not to use it

Avoid attaching a success specification to every request. For example, a missing catalog item may need its own `404` check. Keep that expectation visible in the test and reuse only the settings both cases need.

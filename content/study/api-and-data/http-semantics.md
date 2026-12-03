---
title: HTTP methods and safe retries
module: api-and-data
order: 1
level: core
summary: HTTP methods say what a request asks the server to do. Their meaning helps decide when to repeat a request after a lost reply.
minutes: 3
prerequisites: []
outcomes:
  - Say which HTTP methods are safe and which are idempotent.
  - Explain when retrying the same request could duplicate its effect.
  - Tell a request's URL apart from its body.
  - Explain why sensitive data should stay out of the URL even over HTTPS.
useWhen:
  - You need to design a repeat test that checks the final state.
  - You need to decide whether to retry when a reply never arrives.
avoidWhen:
  - The method name is the only evidence that a particular API handles repeats correctly.
mistakes:
  - mistake: Automatically repeat an order `POST` because no reply came back.
    instead: Before an automatic retry, confirm either that the API makes the repeat idempotent or that the first request was never applied.
  - mistake: Try to parse JSON from a `204` reply.
    instead: If the contract promises `204`, check the status without parsing a body. A `204` reply cannot have one.
practiceTopics: [payments]
questionTopics: [api, test-design]
diagrams:
  - id: http-method-properties
    type: matrix
    kind: answers
    title: What HTTP says about each method
    note: Same intended effect means idempotent. An individual POST or PATCH operation can still be idempotent.
    columns: [GET, PUT, DELETE, POST, PATCH]
    entries:
      - { head: Safe, cells: ['Yes', 'No', 'No', 'No', 'No'] }
      - { head: Same intended effect, cells: ['Yes', 'Yes', 'Yes', 'No', 'No'] }
sources:
  - { label: "IETF: HTTP semantics (RFC 9110)", url: "https://www.rfc-editor.org/rfc/rfc9110.html", type: primary }
  - { label: "IETF: PATCH (RFC 5789)", url: "https://www.rfc-editor.org/rfc/rfc5789.html", type: primary }
---
## What it is

HTTP sets the rules for requests and replies on the web. A method names the action a request asks for. The URL identifies the resource, such as an order.

A safe method asks for no change, though the server can still log the request. An idempotent method has the same intended effect whether you send the identical request once or several times. The reply can change.

## How it works

- `GET` reads.
- `PUT` asks to create or replace the whole resource at the given URL, such as an order with all its fields.
- `PATCH` sends instructions for changing part of a resource, such as an order's address and delivery note.
- `POST` asks the target to process the supplied data, for example to create an order.
- `DELETE` asks to remove the resource from its URL.

```diagram
http-method-properties
```

Suppose the connection breaks before the reply to `PUT /orders/42` arrives. If the first call saved the order, an identical retry asks for the same saved state. Two calls to `POST /orders` might create two orders.

The URL can include a query, the part after `?`, such as `status=open` in an order filter. The body is content sent separately from the URL. HTTP gives a `GET` body no general meaning, and some servers may reject it. Omit it unless you are talking directly to a server that has said it supports it for that request.

The status code describes how the server handled the request. Its first digit gives the group.

- `1xx`: Information.
- `2xx`: Success.
- `3xx`: Redirection.
- `4xx`: The client's request has bad syntax or cannot be fulfilled.
- `5xx`: The server failed on a request that seemed valid.

`401` means the request lacks valid credentials, or proof of identity. `403` means the server understood the request and refuses it, for example because the account lacks permission.

A header is a named field in the message. For example, a response's `Content-Type` names the format of its body.

## Why it helps

To test idempotence, repeat a `PUT` on test data and read the saved order after each call. The first reply could be `201` for creation and the second `204` after replacement.

## When not to use it

Check what the API promises before assuming it follows the standard. Avoid automatically repeating `POST` or `PATCH` unless you know the operation is idempotent or know the first attempt never took effect.

Keep sensitive data out of the URL. Servers can log it, and browsers can save it in history. Put a password in the body of a sign-in request over HTTPS. The body is private in transit only over HTTPS, which also encrypts the URL path and query.

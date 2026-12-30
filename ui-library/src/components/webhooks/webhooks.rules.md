---
name: Webhooks
summary: Endpoints with their events and signing secret, and each delivery with its answer and a retry.
find:
  - webhook settings
  - api event delivery log
  - add an endpoint
  - retry a failed delivery
  - signing secret
---

## Use it for

A developer connects the app to another system.

## Don't use it for

People connect a known service. Use a connection list.

Instead: access-keys, connection-list

## Rules

- The secret shows one time.
- A failed delivery says what came back and can be sent again.
- Only https addresses.

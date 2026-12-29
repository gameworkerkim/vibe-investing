title: Webhook specification
description: Events, signature checks and retry rules for webhooks that tell your server about corrections and withdrawals at once.
nav: Webhooks
---
## What webhooks do {#role}

A webhook tells your server when the [change log](doc:api#sync) has a new entry. The format follows [Standard Webhooks 1.0.0](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md), so existing libraries can check the signatures. Messages can be missed, so `GET /changes` always stays the authoritative record.

## Events {#events}

{{events}}

- Always subscribe to `claim.corrected`, `claim.disputed`, `claim.retracted` and `claim.withdrawn`.
- Ignore event types that you do not know. More can be added later.

## Message format {#message}

The body has `type`, `timestamp` and `data`. For change events, `data` is the [`Change`](doc:data#type-Change) that `GET /changes` returns, plus `previous_sequence`. A body is at most 20 KB. If it would be larger, `current` is `null`, and you read the object by its ID.

| Header | Content |
|---|---|
| `webhook-id` | Message number. It stays the same on retries and redelivery, so use it to remove duplicates |
| `webhook-timestamp` | Time of this attempt, in Unix seconds |
| `webhook-signature` | One or more `v1,<base64>` values, separated by spaces |

This example is sent when supply ends because a right expired or was revoked. The signature was really computed, with the example secret below.

{{code:WEBHOOKS.md:http}}

Example secret: `whsec_ZXhhbXBsZS1zZWNyZXQtbm90LWZvci1wcm9kdWN0aW9u`

Service events are not part of the change log. Their `data` is as follows.

{{service-events}}

## Checking the signature {#signature}

The signature is the HMAC-SHA256 of `webhook-id`, `webhook-timestamp` and the raw body, joined by full stops. The key is the base64-decoded part of the secret after `whsec_`.

1. Check the signature against the **raw body**, before you parse it as JSON.
2. Compare with a constant-time function.
3. Refuse a timestamp that is more than 5 minutes off.
4. Store each `webhook-id` for at least 7 days and skip repeats.

{{code:WEBHOOKS.md:js}}

Each endpoint has its own secret, shown once at registration or rotation. After a rotation, both secrets sign for the period that you set (up to 7 days), so accept a message if any signature matches.

## Registering and verifying an endpoint {#registration}

1. `POST /webhooks` with a URL and event types returns a secret. The status is `pending_verification`.
2. Install the secret on your server, then call `POST /webhooks/{endpoint_id}/verify`.
3. We send a signed request with a `webhook-challenge` header. It carries no event.
4. Answer with a `2xx` status and the value computed below in the `webhook-challenge-response` header.
5. If the value is right, the endpoint becomes `active` and events start.

{{code:WEBHOOKS.md:text}}

Echoing the received value is not accepted. A changed URL must be verified again, and the check is repeated every 30 days. Each customer can register up to 10 endpoints.

### Allowed addresses {#url-rules}

- The URL needs `https`, port 443, a public domain name and a valid public certificate.
- IP addresses, internal names and URLs with user information are refused.
- Redirects are not followed and count as failures.
- There are no fixed sender addresses. Identify the sender by the signature, not by IP.

## Retries {#retries}

A `2xx` answer within 15 seconds is a success. Store the message, answer, and process it afterwards. A failed message is tried up to 10 times, and up to 20% is added to each wait at random.

{{retries}}

| Answer | Effect |
|---|---|
| `410` | The endpoint is disabled at once |
| `429`, `503` with `Retry-After` | We wait that long, up to 24 hours |
| Any other answer | Retried as in the table |

After 5 days without a success, the endpoint is disabled and you are told by e-mail. Fill the missing changes from `GET /changes`.

## Order and missing messages {#order}

A message can arrive twice or out of order.

- Apply a change only if its `subject.version` is higher than the version you stored.
- If you never received the message that `previous_sequence` names, wait 10 minutes. If it still has not come, check `GET /changes`.
- Compare with `GET /changes` once a day, even if nothing seems wrong.

## Sending again {#redelivery}

`POST /webhooks/{endpoint_id}/redeliver` with `message_ids` (up to 100) or `after_sequence` sends messages again. It covers the last 30 days. The `webhook-id` and body stay the same, with a new timestamp and signature. Content that was withdrawn in the meantime is not sent.

## Management endpoints {#management}

All of them need the `webhooks:manage` scope.

{{endpoints:Webhooks}}

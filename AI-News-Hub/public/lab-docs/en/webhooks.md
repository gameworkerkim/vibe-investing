# Webhook specification

> **You can call this now with a live key or a test key.** The search, entity, claim, article, account, usage and key addresses are live. A contracted customer's anh_live_ key receives the published verified claims, with the per-minute limit and monthly included volume of its tier; an anh_test_ key receives fictional data and is never billed. The change log, snapshots, webhooks and MCP open phase by phase and are marked here as they open. The artist and addresses in the examples are fictional. Specification version 0.3.0, 30 December 2026. Try it in the API sandbox: https://ainews.vibequant.cc/LLMLab/sandbox/en

Events, signature checks and retry rules for webhooks that tell your server about corrections and withdrawals at once.

<a id="role"></a>

## What webhooks do

A webhook tells your server when the [change log](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#sync) has a new entry. The format follows [Standard Webhooks 1.0.0](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md), so existing libraries can check the signatures. Messages can be missed, so `GET /changes` always stays the authoritative record.

<a id="events"></a>

## Events

| Event | Sent when |
| --- | --- |
| `claim.created` | A new claim was published. |
| `claim.updated` | Wording, translation, evidence or metadata changed. |
| `claim.corrected` | A wrong text or value was fixed. |
| `claim.disputed` | Supported evidence now conflicts. Stop presenting the claim as fact. |
| `claim.retracted` | The content was wrong and has no replacement. Stop using it. |
| `claim.withdrawn` | The right to supply it ended or was suspended. **Delete copies.** |
| `article.published` | A new article was published. |
| `article.updated` | Article details changed. |
| `article.corrected` | Something in the article was corrected. |
| `article.retracted` | The article was retracted. Each claim gets its own event too. |
| `article.withdrawn` | Supply of the article ended. **Delete copies.** |
| `entity.created` | A new entity was added. |
| `entity.updated` | Names, notes or relations changed. |
| `entity.merged` | Duplicate entities were merged. Switch to the new ID. |
| `document.corrected` | A partner article was corrected. Add-on customers only. |
| `document.retracted` | A partner article was retracted. Add-on customers only. |
| `document.withdrawn` | Supply of a partner article ended. **Delete copies.** |
| `snapshot.ready` | The daily snapshot is available. |
| `usage.threshold_reached` | Usage passed 80%, 100% or 120% of the included volume. |
| `endpoint.test` | You asked for a test message. |

- Always subscribe to `claim.corrected`, `claim.disputed`, `claim.retracted` and `claim.withdrawn`.
- Ignore event types that you do not know. More can be added later.

<a id="message"></a>

## Message format

The body has `type`, `timestamp` and `data`. For change events, `data` is the [`Change`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-Change) that `GET /changes` returns, plus `previous_sequence`. A body is at most 20 KB. If it would be larger, `current` is `null`, and you read the object by its ID.

| Header | Content |
| --- | --- |
| `webhook-id` | Message number. It stays the same on retries and redelivery, so use it to remove duplicates |
| `webhook-timestamp` | Time of this attempt, in Unix seconds |
| `webhook-signature` | One or more `v1,<base64>` values, separated by spaces |

This example is sent when supply ends because a right expired or was revoked. The signature was really computed, with the example secret below.

```http
POST /ainews HTTP/1.1
Host: hooks.example.com
content-type: application/json
webhook-id: msg_01EXAMPLE0000000000000002
webhook-timestamp: 1798524004
webhook-signature: v1,F1NrMUWHBIEejCtvGB/Fj7OkiWL6GY/yFe5SUaGTX7M=

{"type":"claim.withdrawn","timestamp":"2026-12-29T06:00:00.000Z","data":{"id":"chg_4187","object":"change","sequence":4187,"type":"claim.withdrawn","subject":{"id":"clm_377","kind":"claim","version":4},"reason_code":"rights_revoked","source_changed_at":null,"recorded_at":"2026-12-29T06:00:00.000Z","redacted":false,"current":{"id":"clm_377","object":"tombstone","kind":"claim","version":4,"state":"withdrawn","reason_code":"rights_revoked","replaced_by":null,"required_action":"delete_copies","effective_at":"2026-12-29T06:00:00.000Z"},"previous_sequence":4181}}
```

Example secret: `whsec_ZXhhbXBsZS1zZWNyZXQtbm90LWZvci1wcm9kdWN0aW9u`

Service events are not part of the change log. Their `data` is as follows.

| Event | Fields of `data` |
| --- | --- |
| `snapshot.ready` | `date`, `revision`, `resume_after` |
| `usage.threshold_reached` | `month`, `unit`, `threshold_percent`, `used`, `included` |
| `endpoint.test` | `endpoint_id` |

<a id="signature"></a>

## Checking the signature

The signature is the HMAC-SHA256 of `webhook-id`, `webhook-timestamp` and the raw body, joined by full stops. The key is the base64-decoded part of the secret after `whsec_`.

1. Check the signature against the **raw body**, before you parse it as JSON.
2. Compare with a constant-time function.
3. Refuse a timestamp that is more than 5 minutes off.
4. Store each `webhook-id` for at least 7 days and skip repeats.

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyWebhook(rawBody, headers, secrets, now = Date.now()) {
  const id = headers['webhook-id'], ts = headers['webhook-timestamp'];
  if (!id || !/^\d+$/.test(ts ?? '') || Math.abs(now / 1000 - Number(ts)) > 300) return false;
  const received = (headers['webhook-signature'] ?? '').split(' ')
    .filter(s => s.startsWith('v1,')).map(s => Buffer.from(s.slice(3), 'base64'));
  return secrets.some(secret => {
    const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
    const expected = createHmac('sha256', key).update(`${id}.${ts}.`).update(rawBody).digest();
    return received.some(sig => sig.length === expected.length && timingSafeEqual(sig, expected));
  });
}
```

Each endpoint has its own secret, shown once at registration or rotation. After a rotation, both secrets sign for the period that you set (up to 7 days), so accept a message if any signature matches.

<a id="registration"></a>

## Registering and verifying an endpoint

1. `POST /webhooks` with a URL and event types returns a secret. The status is `pending_verification`.
2. Install the secret on your server, then call `POST /webhooks/{endpoint_id}/verify`.
3. We send a signed request with a `webhook-challenge` header. It carries no event.
4. Answer with a `2xx` status and the value computed below in the `webhook-challenge-response` header.
5. If the value is right, the endpoint becomes `active` and events start.

```text
verification_key = HMAC-SHA256(key = decoded secret, message = "wev-v1")
response         = "v1," + base64(HMAC-SHA256(key = verification_key, message = challenge header as received))
```

Echoing the received value is not accepted. A changed URL must be verified again, and the check is repeated every 30 days. Each customer can register up to 10 endpoints.

<a id="url-rules"></a>

### Allowed addresses

- The URL needs `https`, port 443, a public domain name and a valid public certificate.
- IP addresses, internal names and URLs with user information are refused.
- Redirects are not followed and count as failures.
- There are no fixed sender addresses. Identify the sender by the signature, not by IP.

<a id="retries"></a>

## Retries

A `2xx` answer within 15 seconds is a success. Store the message, answer, and process it afterwards. A failed message is tried up to 10 times, and up to 20% is added to each wait at random.

| Attempt | Wait after the previous attempt |
| --- | --- |
| 1 | 0 s |
| 2 | 5 s |
| 3 | 5 min |
| 4 | 30 min |
| 5 | 2 h |
| 6 | 5 h |
| 7 | 10 h |
| 8 | 14 h |
| 9 | 20 h |
| 10 | 24 h |

| Answer | Effect |
| --- | --- |
| `410` | The endpoint is disabled at once |
| `429`, `503` with `Retry-After` | We wait that long, up to 24 hours |
| Any other answer | Retried as in the table |

After 5 days without a success, the endpoint is disabled and you are told by e-mail. Fill the missing changes from `GET /changes`.

<a id="order"></a>

## Order and missing messages

A message can arrive twice or out of order.

- Apply a change only if its `subject.version` is higher than the version you stored.
- If you never received the message that `previous_sequence` names, wait 10 minutes. If it still has not come, check `GET /changes`.
- Compare with `GET /changes` once a day, even if nothing seems wrong.

<a id="redelivery"></a>

## Sending again

`POST /webhooks/{endpoint_id}/redeliver` with `message_ids` (up to 100) or `after_sequence` sends messages again. It covers the last 30 days. The `webhook-id` and body stay the same, with a new timestamp and signature. Content that was withdrawn in the meantime is not sent.

<a id="management"></a>

## Management endpoints

All of them need the `webhooks:manage` scope.

| Method and path | Purpose | Scope | Counts as | Build phase |
| --- | --- | --- | --- | --- |
| [`GET /webhooks`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-listWebhookEndpoints) | List webhook endpoints | `webhooks:manage` | Not counted | 3 |
| [`POST /webhooks`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-createWebhookEndpoint) | Register a webhook endpoint | `webhooks:manage` | Not counted | 3 |
| [`GET /webhooks/{endpoint_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-getWebhookEndpoint) | Get one webhook endpoint | `webhooks:manage` | Not counted | 3 |
| [`PATCH /webhooks/{endpoint_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-updateWebhookEndpoint) | Change, pause or resume an endpoint | `webhooks:manage` | Not counted | 3 |
| [`DELETE /webhooks/{endpoint_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-deleteWebhookEndpoint) | Delete an endpoint and stop its deliveries | `webhooks:manage` | Not counted | 3 |
| [`POST /webhooks/{endpoint_id}/verify`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-verifyWebhookEndpoint) | Send a verification challenge now | `webhooks:manage` | Not counted | 3 |
| [`POST /webhooks/{endpoint_id}/rotate-secret`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-rotateWebhookSecret) | Create a new signing secret | `webhooks:manage` | Not counted | 3 |
| [`POST /webhooks/{endpoint_id}/test`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-sendTestWebhook) | Send an `endpoint.test` event to a verified endpoint | `webhooks:manage` | Not counted | 3 |
| [`GET /webhooks/{endpoint_id}/deliveries`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-listWebhookDeliveries) | Read the delivery log | `webhooks:manage` | Not counted | 3 |
| [`POST /webhooks/{endpoint_id}/redeliver`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-redeliverWebhooks) | Send messages again | `webhooks:manage` | Not counted | 3 |

---

- HTML: https://ainews.vibequant.cc/LLMLab/docs/webhooks/en
- OpenAPI: https://ainews.vibequant.cc/LLMLab/docs/openapi.json
- MCP: https://ainews.vibequant.cc/LLMLab/docs/mcp-definitions.json

# Webhooks

> **DRAFT SPECIFICATION. NOT IMPLEMENTED.** No events are sent today and no endpoint can be registered. Read [`README.md`](README.md) first for change types and tombstones.

Webhooks push change-log entries to a customer's server, so that corrections and withdrawals arrive without polling. The format follows [Standard Webhooks 1.0.0](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md) and its [endpoint verification extension](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/extensions/endpoint-verification.md). Existing Standard Webhooks libraries can verify these messages.

Webhooks are a fast signal. `GET /changes` stays the complete record.

## 1. Event types

| Event | Sent when |
|---|---|
| `claim.created`, `claim.updated` | A claim was published, or its wording, translation, evidence or metadata changed |
| `claim.corrected` | A wrong text or value was fixed |
| `claim.disputed` | Supported evidence now conflicts |
| `claim.retracted` | The content was wrong and has no replacement |
| `claim.withdrawn` | The right to supply it ended or was suspended. **Delete copies** |
| `article.published`, `article.updated`, `article.corrected`, `article.retracted`, `article.withdrawn` | The same for articles |
| `entity.created`, `entity.updated`, `entity.merged` | Entity records changed |
| `document.corrected`, `document.retracted`, `document.withdrawn` | Partner news; add-on customers only |
| `snapshot.ready` | The daily snapshot is available |
| `usage.threshold_reached` | Usage passed 80%, 100% or 120% of the included volume |
| `endpoint.test` | The customer asked for a test |

Every endpoint SHOULD subscribe to `claim.corrected`, `claim.disputed`, `claim.retracted` and `claim.withdrawn`. Receivers MUST ignore types that they do not know.

## 2. Request

The body is `{ "type", "timestamp", "data" }`. For change events, `data` is the `Change` object of `GET /changes` plus `previous_sequence`. The schemas are `ChangeEvent` and `ServiceEvent` in [`openapi.json`](openapi.json).

| Header | Content |
|---|---|
| `webhook-id` | `msg_…`. The same on every attempt and redelivery. Use it to remove duplicates |
| `webhook-timestamp` | Unix seconds of this attempt |
| `webhook-signature` | One or more `v1,<base64>` values separated by spaces |
| `content-type` | `application/json` |
| `user-agent` | `AI-News-Hub-Webhooks/1` |

A body is at most 20 KB. If an object would make it larger, `current` is `null` and `redacted` is `false`; the receiver then reads the object by its ID.

Example, sent for a rights withdrawal. The signature is real for the secret `whsec_ZXhhbXBsZS1zZWNyZXQtbm90LWZvci1wcm9kdWN0aW9u`, which exists only for this example:

```http
POST /ainews HTTP/1.1
Host: hooks.example.com
content-type: application/json
webhook-id: msg_01EXAMPLE0000000000000002
webhook-timestamp: 1798524004
webhook-signature: v1,F1NrMUWHBIEejCtvGB/Fj7OkiWL6GY/yFe5SUaGTX7M=

{"type":"claim.withdrawn","timestamp":"2026-12-29T06:00:00.000Z","data":{"id":"chg_4187","object":"change","sequence":4187,"type":"claim.withdrawn","subject":{"id":"clm_377","kind":"claim","version":4},"reason_code":"rights_revoked","source_changed_at":null,"recorded_at":"2026-12-29T06:00:00.000Z","redacted":false,"current":{"id":"clm_377","object":"tombstone","kind":"claim","version":4,"state":"withdrawn","reason_code":"rights_revoked","replaced_by":null,"required_action":"delete_copies","effective_at":"2026-12-29T06:00:00.000Z"},"previous_sequence":4181}}
```

## 3. Signing and replay protection

- The signature is `base64(HMAC-SHA256(secret, webhook-id + "." + webhook-timestamp + "." + raw body))`. The key is the base64-decoded part after `whsec_`.
- Each endpoint has its own secret of 32 random bytes. It is shown once, at creation or rotation.
- Receivers MUST verify the **raw body** before parsing it, compare in constant time, and refuse a timestamp more than 5 minutes from their own clock.
- Receivers MUST store each `webhook-id` for at least 7 days and skip repeats. A retry has a new timestamp, so the timestamp check alone does not remove repeats.
- **Rotation:** after `POST /webhooks/{endpoint_id}/rotate-secret`, both secrets sign each message until the old one expires (0 to 7 days). Accept the message if any signature matches.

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

## 4. Endpoint registration and verification

1. `POST /webhooks` with a URL and event types returns the endpoint as `pending_verification`, together with its secret.
2. The customer installs the secret, then calls `POST /webhooks/{endpoint_id}/verify`.
3. The server sends a signed `POST` with a `webhook-challenge` header: 32 random bytes in base64. This request carries no event.
4. The receiver answers with a `2xx` status and the header `webhook-challenge-response`, computed as below.
5. A match makes the endpoint `active`. Anything else leaves it unchanged and returns `422 WEBHOOK_VERIFICATION_FAILED`.

```text
verification_key = HMAC-SHA256(key = decoded secret, message = "wev-v1")
response         = "v1," + base64(HMAC-SHA256(key = verification_key, message = challenge header as received))
```

For the example secret and the challenge `0njH7N3kV5eXPB+/eh+eoA2Ahvz2JgNp0iC/BLOl6yM=`, the answer is `v1,Vn8GDXTpZy85rgvoTgiTvrjwoTiAXWBh1PG6sQC0MLo=`.

Only a holder of this endpoint's secret can answer, so nobody can register a URL that they do not control. Echoing the challenge is not accepted. Changing the URL requires verification again, and events wait meanwhile. The server repeats the check every 30 days. If that check fails, the endpoint is paused, its messages are kept, and the customer is told by e-mail.

A customer can have 10 endpoints, and can call `verify` 10 times per hour per endpoint.

## 5. Delivery, retries and disabling

- Delivery is **at least once**. Any `2xx` within 15 seconds is success. Receivers SHOULD store the message, answer, and process it afterwards.
- Redirects are failures and are never followed.
- Failed messages are tried 10 times in total, with up to 20% random extra delay:

| Attempt | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Wait before it | 0 | 5 s | 5 min | 30 min | 2 h | 5 h | 10 h | 14 h | 20 h | 24 h |

| Answer | Effect |
|---|---|
| `410` | The endpoint is disabled at once with reason `receiver_gone` |
| `429`, `503` with `Retry-After` | The next attempt waits at least that long, up to 24 hours |
| `429`, `502`, `504` | The send rate to that endpoint is also reduced |
| Everything else | Normal retry |

- After the last attempt the message is `failed`. If an endpoint had no success for 5 days, it is disabled with reason `delivery_failures`, and the customer is told by e-mail. No later than that, the customer recovers through `GET /changes`.
- At most 10 requests run in parallel per endpoint. A slow endpoint does not delay others.

## 6. Order and gaps

Messages can arrive out of order, because failed ones are retried later.

- **Per object:** apply a change only if its `subject.version` is higher than the stored version. Order across different objects does not matter.
- **Gaps:** `previous_sequence` names the change message that was created before this one for the same endpoint. If the receiver has not seen it, it may still be on its way. If it has not arrived after 10 minutes, call `GET /changes` from the last position that was complete.
- **Safety net:** compare with `GET /changes` at least once per day, even if nothing seems to be missing.
- When an endpoint is paused or its event types change, the next message still names the previous message that was created for it.

## 7. Redelivery

`POST /webhooks/{endpoint_id}/redeliver` repeats up to 100 named messages, or everything after a sequence number from the last 30 days. A redelivery keeps its `webhook-id` and body and gets a new timestamp and signature. If the content was withdrawn in the meantime, the message is skipped, because the withdrawal message replaces it. The same rule stops pending retries of withdrawn text.

`GET /webhooks/{endpoint_id}/deliveries` shows status, attempt count, response code, error class and timing. It never shows the receiver's response body.

## 8. Protection against server-side request forgery

A customer chooses the URL, so the sender must not become a way into other systems.

**At registration and before every attempt:**

1. Accept only `https`, port 443, a public DNS name of at most 253 characters, and a valid public certificate. Refuse user information, fragments, IP addresses in any notation, single-label names, and names under `localhost`, `.local`, `.internal`, `.home.arpa` and `.onion`.
2. Refuse the operator's own domains, so that the sender cannot call its own services.
3. Resolve A and AAAA records through DNS over HTTPS and refuse the endpoint if **any** address is not globally reachable according to the [IANA IPv4](https://www.iana.org/assignments/iana-ipv4-special-registry/) and [IPv6](https://www.iana.org/assignments/iana-ipv6-special-registry/) special-purpose registries, including IPv4 addresses inside IPv6 forms.
4. Send with `redirect: "error"`, a 15-second limit and no cookies or credentials. Read only the status and the headers named here, then cancel the body.

**In the platform:**

5. Run the sender as a separate Worker that has only the bindings that it needs: the queue, its delivery tables and the encryption key for signing secrets. It has no Supabase keys and no internal service bindings.
6. Turn on the `global_fetch_strictly_public` flag for that Worker, so that calls to the same Cloudflare zone pass the public front door.
7. Cloudflare Workers already refuse IP-address URLs and names that resolve to private, loopback and link-local ranges ([documentation](https://developers.cloudflare.com/workers/runtime-apis/fetch/#outbound-fetch-ip-protections)). The check in step 3 covers further ranges. A name can change its address between the check and the call, so the platform rule and the separate Worker remain necessary. If the sender ever leaves Workers, it needs a proxy that connects only to the address that was checked.

**In the answers to customers:** report only an error class such as `timeout`, `tls` or `destination_rejected`. Do not return resolved addresses, response bodies or internal messages.

Cloudflare Workers do not send from fixed addresses that belong to this service. Receivers authenticate by signature, not by source address.

## 9. Acceptance criteria (phase 3)

- [ ] A Standard Webhooks library verifies the messages, and the example in section 2 is a test case.
- [ ] A changed body, an old timestamp, a wrong secret and a missing header are refused by the receiver sample.
- [ ] No event is sent before verification, or after a URL change until it is verified again.
- [ ] With a receiver that fails, times out and answers late at random, every change arrives at least once, and the receiver's final state equals `GET /changes`.
- [ ] Stopping the sender between the database write and the queue loses no message. The minute job sends it.
- [ ] Every address class in section 8 is refused, including names that change after registration.
- [ ] A withdrawal stops all pending messages that contain the withdrawn text.
- [ ] Time from `source_changed_at` to the first attempt is recorded for each correction, and the share within 60 minutes is reported per month.

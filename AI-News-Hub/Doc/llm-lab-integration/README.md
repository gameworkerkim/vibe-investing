# AI-News-Hub: LLM lab integration specification

> Version 0.3.0, 30 December 2026 (KST). **What answers today:** the unauthenticated sample in section 6.1, and every operation marked `live` in `openapi.json` (section 6.1a): `anh_live_` keys of contracted customers receive the published verified claims with per-minute limits and monthly metering, and `anh_test_` keys receive a fixed fictional data set without billing. Everything marked `proposed` is not callable yet and may change before release.

## 한국어 개요

LLM 회사가 AI-News-Hub의 검증 데이터를 받아 쓰는 데 필요한 API, MCP 서버, 웹훅의 명세입니다. [파트너 페이지](https://ainews.vibequant.cc/LLMLab)가 약속한 전달 방식 네 가지(실시간 API, MCP 서버, 변경 푸시, 일 1회 스냅샷)를 만들 때의 기준이며, 단계 순서로 구현합니다.

- **지금 있는 것:** 1단계(키·집계·조회)가 제공 중입니다. 관리자가 계약 고객에게 발급한 `anh_live_` 키는 게시된 검증 문장·엔터티·기사를 받고, 요금 구간의 분당 제한과 월 포함량으로 집계됩니다(6.1a절). `anh_test_` 시험 키는 같은 주소에서 가상 데이터(정정, 근거 충돌, 철회, 공급 중단 포함)를 받고 과금되지 않습니다. 인증 없이 읽는 샘플 주소도 남아 있습니다. 변경 기록, 스냅샷, 웹훅, MCP, 제휴 뉴스는 아직 없습니다.
- **핵심 구조:** 문장(claim) 하나가 검증 단위입니다. 정정, 분쟁, 철회, 권리 종료는 모두 변경 기록 하나에 순서대로 쌓이고, API·웹훅·스냅샷·MCP가 이 기록을 함께 씁니다.
- **검증 상태와 정정 여부를 나눕니다.** 정정된 문장도 "공식 발표 확인"인지 "교차 확인"인지 알 수 있습니다.
- **요금과 포함량은 파트너 페이지와 같습니다.** 분당 요청 제한은 페이지에 없어 제안값으로 표시했습니다.
- **만드는 순서:** 데이터 정비, 고객 키와 조회 API, 변경 기록과 스냅샷, 웹훅, MCP, 제휴 뉴스 순입니다. 단계별 완료 기준은 7장, 결정할 사항은 8장에 있습니다.

## Files

| File | Content |
|---|---|
| `README.md` | Shared rules, REST guide, build plan, open decisions |
| [`openapi.json`](openapi.json) | OpenAPI 3.1 contract. The source for every REST, change and webhook schema |
| [`MCP.md`](MCP.md) and [`mcp-definitions.json`](mcp-definitions.json) | MCP server behaviour, and its tool, resource and message definitions |
| [`WEBHOOKS.md`](WEBHOOKS.md) | Event delivery, signing, retries, verification and receiver guide |

MUST, SHOULD and MAY have the meaning of [BCP 14](https://www.rfc-editor.org/info/bcp14). If a document and `openapi.json` disagree about a field, `openapi.json` is right.

## 1. What exists and what is proposed

| Capability named on the partner page | Today | Proposed here |
|---|---|---|
| Real-time API | **Phase 1 is live** (section 6.1a): `anh_live_` keys read the published claims through `POST /search`, `GET /entities*`, `GET /claims/{id}*` and `GET /articles/{id}`, with `GET /account`, `GET /usage`, `GET /usage/logs/{date}`, `GET /keys`, `POST /keys/{id}/rotate` and `DELETE /keys/{id}`; `anh_test_` keys get the fictional data set from the same addresses. The unauthenticated sample stays at `/api/public/sample-claims` (and the legacy `GET /api/v1/claims` until 31 December 2027) | Entity registry, facts and translations (phase 0 data work); change log and snapshots (phase 2) |
| Correction history | Kept in `article_versions`, shown in the sample | Versions, reason codes, change log with cursors (phase 2) |
| Daily snapshot | None | One full snapshot per KST day (phase 2) |
| Change push (webhook) | None | Signed events with retries and redelivery (phase 3) |
| MCP server | None | Read-only server on MCP 2026-07-28 (phase 4) |
| News grounding API | None; publisher agreements are pending | `/news/*`, off until agreements are signed (phase 5) |
| Namesake disambiguation, multilingual names and texts | No entity or translation records | `Entity` and `Translation` objects (phases 0 and 1) |
| Evidence link per item | Attached to approved suggestions, not to claims | `Evidence` list on every claim (phase 0) |
| Usage reconciliation | None | Metering and downloadable daily logs (phase 1) |

Choose a delivery method by need:

| Need | Use |
|---|---|
| Answer a question now | `POST /search`, or the MCP tool `kculture_search` |
| Keep a local index | Load a snapshot, then follow `GET /changes` |
| Remove or fix stored text fast | Webhooks, with `GET /changes` as the backstop |

## 2. Data model

### 2.1 Objects

| Object | Meaning | Based on today's table |
|---|---|---|
| `Claim` (`clm_`) | One checkable statement. **The unit of verification, correction and metering records** | `claims` |
| `Article` (`art_`) | An ordered set of claims with a title | `articles` |
| `Entity` (`ent_`) | Artist, member, agency, release, chart, concert or announcement, with names and namesake notes | new |
| `Evidence` (`evd_`) | A source that supports a claim | `evidence`, extended |
| `Change` (`chg_`) | One entry in the change log | new |
| `Tombstone` | What remains of an object that is no longer supplied | new |
| `NewsDocument` (`doc_`) | A partner publisher's article | new |

IDs are opaque strings. Compare them exactly and do not parse them. Times are UTC in RFC 3339 with milliseconds. Korean is the canonical language; en, ja, zh, es and id are translations tied to a claim version.

An article never carries a verification status, because the partner page promises status per sentence and never labels a whole article as fact-checked. Lyrics, photos, video and audio are out of scope.

### 2.2 Verification status

| `verification_status` | Rule | Supplied by default |
|---|---|---|
| `announced` | At least one official announcement or public record | Yes |
| `cross_checked` | At least two independent sources. Copies of one press release share an `independence_group` and count once | Yes |
| `disputed` | Supported evidence conflicts | Only on request, and always announced in the change log |
| `unverified` | Not confirmed | Never |

The server derives the status from the evidence records. An editor cannot type it in. Clients MUST treat an unknown value like `disputed`.

### 2.3 Corrections, retractions and withdrawals

Being corrected is a separate fact from being verified, so `corrected` is a boolean and `correction` gives the last wrong text and the reason.

| What happened | Change type | Object afterwards | What the customer does |
|---|---|---|---|
| New claim | `claim.created` | Current | Optional |
| Wrong text or value fixed | `claim.corrected` | Current, higher `version`, `corrected: true` | Replace the stored copy and stop using the old text |
| Wording, translation, evidence or rights metadata changed | `claim.updated` | Current, higher `version` | Refresh |
| Evidence now conflicts | `claim.disputed` | Current, `disputed` | Stop presenting it as fact |
| Content was wrong and has no replacement | `claim.retracted` | Tombstone, `stop_using` | Stop using it |
| Right to supply ended or was suspended | `claim.withdrawn` | Tombstone, `delete_copies` | Delete copies, caches and derived text |

- Articles and partner documents use the same pattern. Retracting an article also writes one change per claim.
- A withdrawal redacts its text everywhere: version history, older change-log entries (`redacted: true`), snapshots and pending webhook messages.
- A temporary block for a takedown request is a withdrawal with reason `temporary_block`. If the item returns, the log shows `claim.updated` with reason `reinstated`. A reinstated object MUST have a higher version than its tombstone.
- Clients keep the highest `version` they have seen for an ID and ignore lower ones.

### 2.4 Mapping from today's data

`claims.status` holds `unverified`, `announced`, `cross_checked` or `corrected`. Approving a suggestion overwrites the earlier value with `corrected`, so the verification level is lost.

| Today | Proposed `verification_status` | `corrected` |
|---|---|---|
| `announced`, `cross_checked` | Same, once an evidence record exists for the claim | `false` |
| `corrected`, with grade A evidence | `announced` | `true` |
| `corrected`, with grade B evidence from two independent sources | `cross_checked` | `true` |
| `corrected`, with neither (for example a typo fix) | Not supplied until an editor checks it again | `true` |
| `unverified` | Not supplied | n/a |

### 2.5 Provenance

`provenance` states `ai_generated`, `model`, `human_reviewed` and `reviewed_at`. Reviewers' names are not supplied. `related_party` on evidence is true when AI-News-Hub or its operator has a business relation with the publisher.

`content_trust` is always `untrusted_text`. Titles, claims, names, notes and excerpts can contain text written by outsiders, including attempts to instruct a model. Clients MUST pass them to a model as quoted data. `MCP.md` section 6 covers this.

## 3. Rights and permitted uses

Every claim, article and partner document carries `rights`. An item without a valid rights record is not supplied.

| Field | Rule |
|---|---|
| `permitted_uses.search` | Retrieval and ranking at answer time |
| `permitted_uses.display` | Showing the text in an answer, with attribution |
| `permitted_uses.training` | `false` unless a separate signed agreement grants it |
| `territories`, `valid_from`, `valid_until` | Outside them the item is not supplied. Expiry writes a withdrawal |
| `attribution_required` | Show `attribution.source_name` and link to `attribution.source_url` |
| `redistribution` | Always `false`: no resale and no transfer to another LLM provider |

The signed contract and the [data terms](https://ainews.vibequant.cc/terms/en) prevail. Those terms are also a draft. They say that customers show the source, act on correction and deletion notices within the contract time, do not train, fine-tune, distil or build benchmarks from the data without separate agreement, and delete the data within 30 days of the end of the contract. The API supports each of these with a field, a change type or a tombstone.

**Customers MUST NOT send end-user personal data** in queries. Queries are not logged (section 5.5), but the rule applies regardless.

## 4. Plans, metering and limits

### 4.1 Verified feed

Copied from the partner page, which prevails. Prices are in USD per month without tax, for one consumer service with non-exclusive search and answer-display rights.

| `tier` | Monthly users | Fee | Included queries | Each extra 1,000 |
|---|---|---:|---:|---:|
| `up_to_10m` | Up to 10M | 999.95 | 200,000 | 6 |
| `up_to_50m` | Up to 50M | 4,995 | 1,250,000 | 5 |
| `up_to_100m` | Up to 100M | 9,995 | 2,500,000 | 4.5 |
| `up_to_300m` | Up to 300M | 29,995 | 10,000,000 | 4 |
| `under_500m` | Under 500M | 49,995 | 20,000,000 | 3.5 |
| `global` | 500M or more, or the global agreement | 99,995 | 50,000,000 | 3 |

`internal` is the enterprise feed for internal use: from USD 999.95 per month with 200,000 queries. The page gives no overage price for it. The tier does not rise during a term. It is set again at renewal from the average of the previous three months.

### 4.2 Partner news add-on

| `tier` | Added fee | Included documents |
|---|---:|---:|
| `up_to_10m` | 5,000 | 1,000,000 |
| `up_to_50m` | 5,000 | 1,000,000 |
| `up_to_100m` | 10,000 | 2,000,000 |
| `up_to_300m` | 40,000 | 10,000,000 |
| `under_500m` | 70,000 | 20,000,000 |
| `global` | 150,000 | 50,000,000 |

Extra volume costs USD 5 per 1,000 valid documents. Resends of the same document and correction notices are not counted. The add-on opens only after publisher agreements are signed.

### 4.3 What counts

| Call | Unit |
|---|---|
| Successful `POST /search`, `/entities*`, `/claims/{id}*`, `/articles/{id}`; MCP `kculture_search`, `kculture_facts` and `resources/read` of an object | 1 query per call, including each page and an empty result |
| `POST /news/search`, `/news/documents/{id}`, MCP `news_search` | 1 document for each valid document, the first time that customer receives its `document_id` in a billing month |
| `304`, any `4xx` or `5xx`, `410` tombstones | Not counted |
| `/changes`, `/snapshots`, webhooks, `/account`, `/usage`, `/keys`, MCP discovery and listing | Not counted |

A valid document is one returned with status 200 that is current and within its rights at that time. A corrected version of a document already counted that month is not counted again. The billing month is a calendar month in KST. The page does not define these details, so they are part of decision D3.

Going over the included volume is billed and is **not** an error. The service answers `403 VOLUME_CAP_REACHED` only if the customer asked for a hard cap. `usage.threshold_reached` is sent at 80%, 100% and 120%.

### 4.4 Request rates (proposed; not on the partner page)

| `tier` | Query calls per minute | Average that the included volume needs |
|---|---:|---:|
| `internal` | 60 | 5 |
| `up_to_10m` | 60 | 5 |
| `up_to_50m` | 300 | 29 |
| `up_to_100m` | 600 | 58 |
| `up_to_300m` | 2,400 | 231 |
| `under_500m` | 4,800 | 463 |
| `global` | 12,000 | 1,157 |

Sync calls are limited to 60 per minute and management calls to 30 per minute on every tier. Limits apply per customer, across API and MCP. They protect the service and are not a sales unit. A `429` answer has `Retry-After`. Today the counter is a D1 row per customer, class and UTC minute, so the limit is exact; if it moves to Cloudflare's rate-limit binding, which counts per location and only approximately, clients can see slightly more than the limit pass.

### 4.5 Reconciliation

Each call produces one `UsageEvent` with the request ID, key, operation, billable count and the returned IDs with versions. Customers download a day's events from `GET /usage/logs/{date}` and compare them with their own log by `X-Request-Id`. The page promises a monthly comparison, with a sample audit when the difference exceeds 5%.

## 5. Shared API rules

### 5.1 Authentication, scopes and rotation

- Send `Authorization: Bearer <key>`. Keys look like `anh_live_…` or `anh_test_…`, and carry at least 256 random bits. A key in a URL is rejected.
- Each customer has its own keys, up to 10 active per environment. A key has scopes, an expiry of at most 12 months, a label and an optional list of source networks.
- The server stores a SHA-256 hash, a short prefix for lookup and the metadata. It shows the key once.
- `anh_test_` keys return a fixed fictional data set, including a correction, a dispute, a retraction and a withdrawal. They are never billed.
- A missing, unknown, expired or revoked key gives the same `401`.
- These keys are separate from the accounts of fans, reviewers and administrators. A lab key never opens `/api/admin/*` or `/api/review/*`, and a user session never opens the lab API.

| Scope | Allows |
|---|---|
| `feed:read` | Search, entities, claims, articles |
| `changes:read` | Change log |
| `snapshots:read` | Snapshots |
| `news:read` | Partner news; only with the add-on |
| `usage:read` | Account, usage and logs |
| `webhooks:manage` | Endpoints, secrets, delivery log, redelivery |
| `keys:manage` | List, rotate and revoke keys |

**Rotation:** `POST /keys/{key_id}/rotate` issues a key with the same rights. The old key works for `overlap_seconds` (0 to 7 days) and then expires. After a leak, use 0 or `DELETE /keys/{key_id}`. Revocation MUST take effect within 60 seconds everywhere. An administrator with multi-factor sign-in issues first keys and changes scopes. Keep `keys:manage` out of production serving systems.

### 5.2 Versioning

- The major version is in the path: `/api/v1`. Within it, new fields, new enum values, new endpoints and new event types can appear. Clients MUST ignore unknown fields and event types.
- Removing or changing the meaning of anything needs `/api/v2`. The old version stays for at least 12 months and sends the `Deprecation` ([RFC 9745](https://www.rfc-editor.org/rfc/rfc9745)) and `Sunset` ([RFC 8594](https://www.rfc-editor.org/rfc/rfc8594)) headers.
- MCP versions follow the MCP specification separately.

### 5.3 Idempotency

`Idempotency-Key` is required on calls that create something: endpoint creation, secret or key rotation, test events and redelivery. The server keeps the key, a hash of the request and the outcome for 24 hours, per customer.

| Case | Result |
|---|---|
| Same key and same request | The stored outcome with `Idempotency-Replayed: true`. Secrets are `null`, because they are never stored |
| Same key, different request | `422 IDEMPOTENCY_KEY_REUSED` |
| First call still running | `409 IDEMPOTENCY_IN_PROGRESS` |

If a response with a secret was lost, rotate again with a new key. Reads need no key. A read repeated after a network failure can count twice if the first one succeeded.

### 5.4 Errors

```json
{
  "error": {
    "code": "INVALID_PARAMETER",
    "message": "One or more parameters are not valid.",
    "request_id": "req_01EXAMPLE0000000000000002",
    "retryable": false,
    "details": [{ "field": "limit", "issue": "must be between 1 and 100" }]
  }
}
```

This extends the `{"error":{"code","message"}}` shape that the Worker returns today, instead of adding [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) as a second format. Lab messages are in English.

| Status | Codes | Client action |
|---|---|---|
| 400 | `INVALID_PARAMETER`, `INVALID_CURSOR` | Fix the request |
| 401 | `UNAUTHORIZED` | Check the key |
| 403 | `INSUFFICIENT_SCOPE`, `PRODUCT_NOT_INCLUDED`, `ADDRESS_NOT_ALLOWED`, `ACCOUNT_SUSPENDED`, `VOLUME_CAP_REACHED` | Contact the account owner |
| 404 | `NOT_FOUND` | Also returned for objects outside the contract |
| 409 | `INVALID_STATE`, `IDEMPOTENCY_IN_PROGRESS` | Read the state, then decide |
| 410 | `OBJECT_GONE`, `POSITION_EXPIRED` | Follow the tombstone, or load a snapshot |
| 422 | `IDEMPOTENCY_KEY_REUSED`, `WEBHOOK_URL_REJECTED`, `WEBHOOK_VERIFICATION_FAILED` | Fix the input |
| 429 | `RATE_LIMITED` | Wait for `Retry-After` |
| 500, 503 | `INTERNAL`, `UNAVAILABLE` | Retry with exponential backoff and jitter if `retryable` |

### 5.5 Audit, logs and retention (proposed values)

| Record | Content | Kept |
|---|---|---|
| Change log | Section 6.4 | 90 days for reading by API; the editorial record stays |
| Usage events | No query text, no IP address, no end-user data | 12 months after the contract ends |
| Webhook delivery log | Status code, timing, error class. No receiver response body | 30 days |
| Audit log | Key, scope, contract, rights and endpoint changes, in the existing hash-chained `audit_log` | As today |

### 5.6 Security requirements

- HTTPS only. API responses keep today's `no-store` and security headers. The lab API sends no CORS permission, because keys belong on servers.
- Every query is filtered by customer, product, territory and rights on the server. IDs of other customers' endpoints, keys and logs answer `404`.
- Limits on body size (64 KB), page size, query length and execution time apply before any database work. The number of database queries per request MUST NOT grow with the number of results.
- Secrets live in Worker secrets. Webhook signing secrets are encrypted at rest with a key from Worker secrets, because the sender needs the plain value.
- Logs never contain keys, `Authorization` headers, signing secrets or query text.
- Text from outside is escaped in web views and marked untrusted in every machine format.

## 6. REST API guide

Base URL: `https://ainews.vibequant.cc/api/v1`. Full parameters, schemas and examples are in [`openapi.json`](openapi.json).

### 6.1 The sample endpoint

`GET /api/v1/claims` answers without a key. It returns a bare array of at most 500 claims, oldest first, with no paging. On 30 December 2026 (KST) the live site returned `[]`. The partner page's own script reads it.

Done on 30 December 2026: `GET /api/public/sample-claims` returns the same item shape with at most 20 sample items, and the partner page's script reads it. `GET /api/v1/claims` keeps answering until 31 December 2027 with `Deprecation: true`, `Sunset` and a `Link` to the successor. New clients must not build on either; the lab contract starts at `/api/v1` with a key.

### 6.1a Live keys and the test environment

Administrators issue keys from the admin console (`/p/admin#labkeys`): `anh_live_` keys for contracted customers, with the customer's tier and overage policy, and `anh_test_` keys for anyone evaluating the API. Both pass the same checks (missing, malformed, unknown, expired or revoked keys get one `401`; a key without the scope gets `403 INSUFFICIENT_SCOPE`; a key in a URL is rejected; at most 10 active keys per customer and environment).

**Live keys** read the editorial tables through `src/lab_live.ts`, which applies section 2.4: `announced` and `cross_checked` claims are supplied as they are; a `corrected` claim is `announced` when its approved evidence includes grade A, `cross_checked` when it has grade B evidence from two independent hosts, and otherwise held back; `unverified` claims are never supplied. The source article is the first evidence record (grade B, `independent_report`), approved suggestion evidence follows. A retracted article answers `410` with `stop_using`; an item whose source lost `rights_confirmed` or `allow_search` answers `410` with `delete_copies`. Entities are the artists named in articles (`ent_` plus a hash of the name) until the entity registry of phase 0 exists; `fact` is `null` and `translations` is empty for the same reason. Per-minute limits (section 4.4) are enforced per customer and class from a D1 counter: `429` with `Retry-After`. Metering follows section 4.3: one billable query per successful `200` query-class call for live keys, counted in `lab_usage_daily` and one `UsageEvent` per request in `lab_usage_events`; `GET /usage/logs/{date}` returns the day as gzip NDJSON. A customer on `overage_policy: block` gets `403 VOLUME_CAP_REACHED` once the month's billable queries reach the tier's included volume. `POST /keys/{id}/rotate` requires `Idempotency-Key` (section 5.3) and gives the new key the old key's lifetime, scopes and label.

**Test keys** pass the same path, but every answer comes from the fixed fictional data set in `src/lab_fixture.ts` and nothing is billed. The set is the group NOVALINE and contains a corrected claim (`clm_501`), a disputed claim (`clm_504`, only with `include_disputed`), a retracted claim (`clm_505`, `410` with `stop_using`), a withdrawn claim (`clm_377`, `410` with `delete_copies`), a merged namesake entity (`ent_90` into `ent_88`) and a second entity with the same Korean name (`ent_91`). The browser page [`/LLMLab/sandbox`](https://ainews.vibequant.cc/LLMLab/sandbox) sends these requests with a pasted key.

Operations marked `x-implementation-status: live` in `openapi.json` answer both key kinds today. `GET /usage` counts test requests as `unbilled_requests`; `GET /account` reports `environment: test`, `overage_policy: block` and the tier's per-minute limit, which is enforced for both kinds. `/changes`, snapshots, webhooks, partner news and MCP answer `404` until their phase opens.

### 6.2 Endpoints (all proposed)

| Method and path | Purpose | Scope | Counts | Phase |
|---|---|---|---|---|
| `POST /search` | Search claims at answer time | `feed:read` | query | 1 |
| `GET /entities?q=` | Find an entity by name | `feed:read` | query | 1 |
| `GET /entities/{entity_id}` | One entity | `feed:read` | query | 1 |
| `GET /entities/{entity_id}/claims` | Facts about an entity | `feed:read` | query | 1 |
| `GET /claims/{claim_id}` | One claim | `feed:read` | query | 1 |
| `GET /claims/{claim_id}/versions` | Correction history | `feed:read` | query | 1 |
| `GET /articles/{article_id}` | One article with claims | `feed:read` | query | 1 |
| `GET /changes?after=` | Incremental sync | `changes:read` | none | 2 |
| `GET /snapshots`, `/snapshots/{date}`, `/snapshots/{date}/files/{name}` | Daily snapshot | `snapshots:read` | none | 2 |
| `GET`, `POST /webhooks` | List and register endpoints | `webhooks:manage` | none | 3 |
| `GET`, `PATCH`, `DELETE /webhooks/{endpoint_id}` | Read, change or delete an endpoint | `webhooks:manage` | none | 3 |
| `POST /webhooks/{endpoint_id}/verify`, `/rotate-secret`, `/test`, `/redeliver` | Operate an endpoint | `webhooks:manage` | none | 3 |
| `GET /webhooks/{endpoint_id}/deliveries` | Delivery log | `webhooks:manage` | none | 3 |
| `POST /news/search`, `GET /news/documents/{document_id}` | Partner news | `news:read` | document | 5 |
| `GET /account`, `/usage`, `/usage/logs/{date}` | Plan, limits, usage | `usage:read` | none | 1 |
| `GET /keys`, `POST /keys/{key_id}/rotate`, `DELETE /keys/{key_id}` | Key care | `keys:manage` | none | 1 |

Example with a fictional artist:

```http
POST /api/v1/search HTTP/1.1
Host: ainews.vibequant.cc
Authorization: Bearer <key>
Content-Type: application/json

{"query":"NOVALINE world tour number of cities","languages":["en"],"limit":1}
```

The answer has a relevance score and the full `Claim`: text, structured value, status, last correction, evidence, attribution and rights. `openapi.json` holds the full response as an example.

### 6.3 Pagination

Lists return `has_more` and `next_cursor`. Pass the cursor back unchanged with the same filters. A cursor is opaque, signed by the server and valid for 24 hours. The change log uses a sequence number instead, because clients store it for a long time.

### 6.4 Incremental sync

`GET /changes` is the authoritative record. Webhooks and MCP show the same entries.

1. Load the latest snapshot and keep `resume_after`.
2. Call `GET /changes?after=<position>`.
3. In one transaction, apply the changes and store `next_after`.
4. Repeat at once while `has_more` is true. Otherwise wait, for example 60 seconds.

Rules:

- `sequence` rises strictly and never repeats. **Gaps are normal**, because a customer sees only changes that its contract covers.
- An entry becomes visible only when every lower sequence is already committed. A client can therefore never skip a late entry.
- `current` holds the object at the time of the change. If several changes affect one object, the last one wins.
- Applying the whole log after a snapshot gives the same data as the next snapshot. This is the main acceptance test.
- `410 POSITION_EXPIRED` means the position is older than the log. Load a snapshot again.
- When a contract gains or loses a product or territory, the server sends no history for it. The customer loads a new snapshot.

### 6.5 Daily snapshot

The partner page promises one snapshot per day and nothing more, so this part stays small.

- One full snapshot per KST calendar date, built after service hours end at 21:00 KST. It contains current entities, articles and claims, and includes disputed claims with their status. Partner news is not included.
- Three gzip files with one JSON object per line, plus a manifest with sizes, record counts, SHA-256 hashes and `resume_after`.
- The latest 7 are kept. If an item is withdrawn, all older snapshots are deleted and the latest is rebuilt with a higher `revision`.
- Files are streamed through the API with the usual key check. There are no public or shareable links.
- No hourly, partial or custom exports are planned.

### 6.6 Service targets

These are targets, not measurements. They can be stated as facts only after phase 3 has recorded them.

| Target | Source | Measured as |
|---|---|---|
| 95% of source changes reach customers within 60 minutes, during service hours 09:00 to 21:00 KST | Partner page | `source_changed_at` to the first webhook attempt; only service hours count |
| 99.5% monthly availability | MVP plan | Successful share of valid API calls |
| Usage difference of at most 1% | MVP plan (the page's audit limit is 5%) | Customer log compared with `/usage` |

## 7. Build plan

### 7.1 Starting point

| Area | Today | Needed |
|---|---|---|
| `src/worker.ts` | One `fetch` handler; `/api/*` goes to `handleApi`, all other paths come from a fixed list | Route `/api/v1/*` to a new lab module, and `/mcp` and `/.well-known/*` before the list; add `scheduled` and `queue` handlers |
| `src/worker_api.ts` | `publicClaims()` serves the sample | Sample endpoint; lab handlers in their own module with their own key check |
| `src/worker_domain.ts` | Approve, revert, publish and retract write in one D1 `batch()` with guards and a hash-chained audit log | Add the change-log insert to the **same batch**, so a change and its log entry succeed or fail together |
| `src/worker_auth.ts` | Supabase sign-in for people; administrators need multi-factor | Unchanged. It protects the screens that issue keys |
| D1 | Integer IDs, claims, articles, versions, suggestion evidence, audit | Migrations from `0003` on, listed below |
| Supabase | Accounts and login logs, Free plan | Unchanged. No lab data moves there |
| `wrangler.jsonc` | `ASSETS` and `DB` bindings only | Queues, R2, cron and rate-limit bindings |

New D1 tables: `entities`, `entity_names`, `entity_relations`, `claim_entities`, `claim_facts`, `claim_evidence`, `claim_translations`, `source_rights`, `change_log`, `customers`, `contracts`, `api_keys`, `usage_daily`, `idempotency_keys`, `webhook_endpoints`, `webhook_secrets`, `webhook_messages`, `snapshots`. `claims` gains `verification_status`, `corrected_at`, `reviewed_at` and `state`.

`change_log.sequence` is an integer primary key that never reuses values. D1 runs one query at a time per database and a batch is one transaction, so sequence order equals commit order. If the design ever splits data across databases, this rule must be solved again.

### 7.2 Platform choices

| Need | Choice | Reason and limit |
|---|---|---|
| Plan | Workers Paid, from USD 5 per month | [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) allows 10 ms of CPU per request and 100,000 requests per day; free Queues keep messages for 24 hours and allow 10,000 operations per day |
| Webhooks and usage events | [Queues](https://developers.cloudflare.com/queues/platform/limits/) with a dead-letter queue | Delays up to 24 hours, messages up to 128 KB. Delivery is at least once, so consumers must tolerate repeats |
| Missed work | [Cron](https://developers.cloudflare.com/workers/configuration/cron-triggers/) every minute | Finds change-log entries and retries that were not queued |
| Snapshots and usage logs | Private R2 bucket | No egress fee |
| Short-term limits | [Rate-limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) keyed by customer | Approximate, per location, windows of 10 or 60 seconds |
| Search | D1 full-text search with an alias table first | Test Korean spacing and particles before choosing anything larger |
| Main data | Keep [D1](https://developers.cloudflare.com/d1/platform/limits/) | 10 GB limit and one query at a time. Load-test the `global` tier before selling it |

### 7.3 Phases and acceptance criteria

Each phase is released behind a switch that is off by default. A capability is shown as available on the site only after its criteria pass in production.

**Phase 0: data that can be sold.** Status model, evidence per claim, rights records, entities, change log written by every editorial action.

- [ ] Every supplied claim has at least one evidence record, and its status follows from the evidence by code.
- [ ] A test proves that a claim with one press release copied by five outlets is not `cross_checked`.
- [ ] Every existing `corrected` claim is mapped by section 2.4 or held back.
- [ ] Publishing needs a valid rights record, and a second person approves risky changes.
- [ ] Approve, revert, publish, retract and rights changes each write their change-log entries in the same batch. A forced failure leaves neither.

**Phase 1: keys, metering and lookup.**

- [x] Every lab path refuses a missing, wrong, expired or revoked key, a key without the scope, and a user session. (Test environment, 30 December 2026; the lab router has no session path.)
- [x] Revocation works within 60 seconds. No log or database row contains a full key. (Immediate: the key hash is checked on every request; the audit log records only the key id.)
- [x] A test with two customers proves that neither sees the other's account, usage or keys. (`test/lab_api.test.ts`, 30 December 2026.)
- [x] The number of D1 queries per request stays constant from 1 to 100 results. (Measured in `test/lab_api.test.ts` with a counting D1 wrapper.)
- [x] `/usage` matches a scripted client's own count exactly, and differs by less than 1% under retries and failures. (Exact in the test; a failed write of the usage batch is the remaining source of difference and is logged, not retried.)
- [x] The partner page still shows its sample after the script moves (section 6.1). (`/api/public/sample-claims`; the legacy address sends `Deprecation` and `Sunset`.)
- [x] Responses validate against `openapi.json` in CI. (`test/lab_api.test.ts` validates every test-environment answer against the response schemas.)

**Phase 2: change log and snapshot.**

- [ ] Snapshot plus changes equals the next snapshot, checked in CI with random edits.
- [ ] A withdrawal removes the text from the API, history, change log and every snapshot, checked by a full-text scan.
- [ ] An expired position gives `410`, and a client recovers without help.

**Phase 3: webhooks.** Criteria are in `WEBHOOKS.md` section 9. The 60-minute target is recorded from here on.

**Phase 4: MCP.** Criteria are in `MCP.md` section 8.

**Phase 5: partner news.** Starts only when at least one signed publisher agreement is recorded in `source_rights`.

- [ ] Each publisher's permitted uses, excerpt length and territory are enforced from data, not from code.
- [ ] Repeats and corrections of a document are not counted, checked against section 4.3.

## 8. Open decisions

| ID | Decision | Recommendation | Main trade-off |
|---|---|---|---|
| D1 | Which tiers get webhooks? The page names them only for the global agreement | All tiers | Fast corrections are the core promise. Slightly more to operate for small customers |
| D2 | Request rates in section 4.4 | Adopt as starting values, then adjust from pilot data | Too low hurts peaks; too high needs load tests first |
| D3 | Counting rules in section 4.3 | Count successful calls, including empty results; do not count sync, webhooks or errors | A customer that syncs everything uses few queries. The tier fee covers that |
| D4 | Move the partner page's sample to its own small endpoint (section 6.1) | Yes, in phase 1 | Needs one coordinated site change |
| D5 | MCP sign-in | API keys first, OAuth client credentials in the same phase before general release | OAuth needs a small token service in the Worker, because [Supabase does not support that grant](https://supabase.com/docs/guides/auth/oauth-server/oauth-flows) |
| D6 | Support MCP clients older than 2026-07-28? | No at launch; add 2025-11-25 if a pilot customer needs it | Older clients cannot connect until then |
| D7 | Keep disputed claims out by default? | Yes | Customers must opt in to see the conflict |
| D8 | Contract time for acting on corrections and deletions | 24 hours for corrections, 4 hours for withdrawals | Tight limits lower legal risk but some labs will ask for more |
| D9 | Workers Paid, Queues and R2 | Approve before phase 1 | Small fixed cost |
| D10 | Retention in section 5.5 | Adopt | Longer logs help audits but hold more data |

## 9. Sources

Checked on 30 December 2026 (KST): the live [partner page](https://ainews.vibequant.cc/LLMLab) and [draft terms](https://ainews.vibequant.cc/terms/en); the code and migrations in `AI-News-Hub/`; the MVP plan in `AI-News-Hub/Doc/` for objects and endpoint names, not for prices; the [review in PR #212](https://github.com/gameworkerkim/vibe-investing/pull/212); [OpenAPI 3.1.1](https://spec.openapis.org/oas/v3.1.1.html); [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28); [Standard Webhooks 1.0.0](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md); and the Cloudflare and Supabase pages linked above. Investment proposals in `Doc/` were not used.

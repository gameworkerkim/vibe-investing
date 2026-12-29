# API specification

> **You can call this now with a live key or a test key.** The search, entity, claim, article, account, usage and key addresses are live. A contracted customer's anh_live_ key receives the published verified claims, with the per-minute limit and monthly included volume of its tier; an anh_test_ key receives fictional data and is never billed. The change log, snapshots, webhooks and MCP open phase by phase and are marked here as they open. The artist and addresses in the examples are fictional. Specification version 0.3.0, 30 December 2026. Try it in the API sandbox: https://ainews.vibequant.cc/LLMLab/sandbox/en

A REST API to search checked claims, follow changes, and get snapshots and usage.

<a id="basics"></a>

## Basic rules

The base address is `https://ainews.vibequant.cc/api/v1`. The lookup, account and key addresses answer a contracted customer's `anh_live_` key and `anh_test_` test keys today; the sample `GET /claims` answers without a key. You can send requests from your browser in the [API sandbox](https://ainews.vibequant.cc/LLMLab/sandbox/en).

- HTTPS and JSON only. Times are in UTC, in RFC 3339 format.
- Send the key in the `Authorization` header. The API is for server-to-server calls and cannot be called from a browser (no CORS).
- Every response has an `X-Request-Id`. Use it for support questions and to compare usage records.
- A request body is at most 64 KB.

This is what a search request will look like after release.

```http
POST /api/v1/search HTTP/1.1
Host: ainews.vibequant.cc
Authorization: Bearer <key>
Content-Type: application/json

{"query":"NOVALINE world tour number of cities","languages":["en"],"limit":1}
```

The answer has a relevance score and the full [`Claim`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-Claim). [`POST /search`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-searchFeed) shows a complete example.

<a id="endpoints"></a>

## All endpoints

| Method and path | Purpose | Scope | Counts as | Build phase |
| --- | --- | --- | --- | --- |
| [`GET /claims`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-listSampleClaims) | Public sample of claims (existing behaviour) | None | Not counted | Exists today |
| [`POST /search`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-searchFeed) | Search entities and claims at answer time | `feed:read` | 1 query | 1 · Live |
| [`GET /entities`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-listEntities) | Find entities by name or alias | `feed:read` | 1 query | 1 · Live |
| [`GET /entities/{entity_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-getEntity) | Get one entity | `feed:read` | 1 query | 1 · Live |
| [`GET /entities/{entity_id}/claims`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-listEntityClaims) | List current claims about an entity | `feed:read` | 1 query | 1 · Live |
| [`GET /claims/{claim_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-getClaim) | Get the current version of a claim | `feed:read` | 1 query | 1 · Live |
| [`GET /claims/{claim_id}/versions`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-listClaimVersions) | Get the version and correction history of a claim | `feed:read` | 1 query | 1 · Live |
| [`GET /articles/{article_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-getArticle) | Get an AI-News-Hub article with its claims | `feed:read` | 1 query | 1 · Live |
| [`GET /changes`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-listChanges) | Read the change log after a sequence number | `changes:read` | Not counted | 2 |
| [`GET /snapshots`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-listSnapshots) | List available daily snapshots | `snapshots:read` | Not counted | 2 |
| [`GET /snapshots/{date}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-getSnapshot) | Get a snapshot manifest | `snapshots:read` | Not counted | 2 |
| [`GET /snapshots/{date}/files/{name}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-downloadSnapshotFile) | Download one snapshot file | `snapshots:read` | Not counted | 2 |
| [`POST /news/search`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-searchPartnerNews) | Search partner news articles at answer time | `news:read` | 1 per valid document | 5 |
| [`GET /news/documents/{document_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-getPartnerDocument) | Get one partner document | `news:read` | 1 per valid document | 5 |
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
| [`GET /account`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-getAccount) | Get the plan, scopes, quotas and limits of the calling key | `usage:read` | Not counted | 1 · Live |
| [`GET /usage`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-getUsage) | Get metered usage for a billing month | `usage:read` | Not counted | 1 · Live |
| [`GET /usage/logs/{date}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-downloadUsageLog) | Download the request log of one KST day | `usage:read` | Not counted | 1 · Live |
| [`GET /keys`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-listKeys) | List API keys without their secrets | `keys:manage` | Not counted | 1 · Live |
| [`POST /keys/{key_id}/rotate`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-rotateKey) | Issue a replacement key | `keys:manage` | Not counted | 1 · Live |
| [`DELETE /keys/{key_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-revokeKey) | Revoke a key immediately | `keys:manage` | Not counted | 1 · Live |

The [overview](https://ainews.vibequant.cc/LLMLab/docs/en.md#status) explains the build phases.

<a id="pagination"></a>

## Reading lists in pages

List responses have `has_more` and `next_cursor`. To get the next page, pass the `next_cursor` value unchanged as `cursor`, with the same filters. The value is valid for 24 hours. The change log uses a sequence number (`sequence`) instead of a `cursor`, because clients store that position for a long time.

<a id="sync"></a>

## Following changes

`GET /changes` is the authoritative record of every change. Webhooks and MCP show the same entries.

1. Load the latest snapshot and store `resume_after`.
2. Call `GET /changes?after=<position>`.
3. Apply the changes and store `next_after`, in one transaction.
4. Call again at once while `has_more` is true. Otherwise wait about 60 seconds.

- `sequence` always rises and never repeats. You see only the changes that your contract covers, so **gaps are normal**.
- For each object, keep the highest `version` you have received and ignore lower ones.
- The log can be read for 90 days (proposed). An older position answers `POSITION_EXPIRED`. Load a snapshot again in that case.
- Load a new snapshot when the products or countries in your contract change.

<a id="snapshot"></a>

## Daily snapshot

There is one full snapshot per calendar date in Korea. It is built after service hours end at 21:00 Korean time, and holds the current entities, articles and claims. Partner news is not included.

- It has three gzip files with one JSON object per line, and a manifest. The manifest has sizes, record counts, SHA-256 hashes and `resume_after`.
- Claims with conflicting evidence are included, with the status `disputed`.
- The latest 7 are kept. When an item is withdrawn, older snapshots are deleted and the latest is rebuilt with a higher `revision`.
- There are no shareable download links. Files are sent only after the key check.

<a id="idempotency"></a>

## Preventing double processing

Calls that create something need an `Idempotency-Key`. The server remembers the outcome for 24 hours.

| Case | Result |
| --- | --- |
| Same key, same request | The stored outcome with `Idempotency-Replayed: true`. Secrets are `null`, because they are never stored |
| Same key, different request | `422` with `IDEMPOTENCY_KEY_REUSED` |
| First request still running | `409` with `IDEMPOTENCY_IN_PROGRESS` |

If you lost a response that held a secret, rotate again with a new `Idempotency-Key`.

<a id="errors"></a>

## Errors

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

| Status | Code | What the client does |
| --- | --- | --- |
| `400` | `INVALID_PARAMETER` | Fix the field named in `details`. |
| `400` | `INVALID_CURSOR` | Start again from the first page. |
| `401` | `UNAUTHORIZED` | Check the key. |
| `403` | `INSUFFICIENT_SCOPE` | Use a key that has the scope. |
| `403` | `PRODUCT_NOT_INCLUDED` | Check which products the contract includes. |
| `403` | `ADDRESS_NOT_ALLOWED` | Call from an address registered for the key. |
| `403` | `ACCOUNT_SUSPENDED` | Contact the account owner. |
| `403` | `VOLUME_CAP_REACHED` | The monthly cap that you asked for is reached. Raise it or wait for the next month. |
| `404` | `NOT_FOUND` | Check the ID. Objects outside the contract give the same answer. |
| `409` | `INVALID_STATE` | Read the current state, then decide. |
| `409` | `IDEMPOTENCY_IN_PROGRESS` | Wait, then repeat with the same key. |
| `410` | `OBJECT_GONE` | Follow `required_action` in the tombstone. |
| `410` | `POSITION_EXPIRED` | Load a snapshot again. |
| `422` | `IDEMPOTENCY_KEY_REUSED` | Use a new key for a different request. |
| `422` | `WEBHOOK_URL_REJECTED` | Use a URL that meets the address rules. |
| `422` | `WEBHOOK_VERIFICATION_FAILED` | Check how your receiver answers the challenge. |
| `429` | `RATE_LIMITED` | Wait for `Retry-After`. |
| `500` | `INTERNAL` | If `retryable` is true, retry with growing intervals. |
| `503` | `UNAVAILABLE` | Retry with growing intervals. |

Error responses are not billed. The `message` is in English and can change, so decide by `code`.

<a id="versioning"></a>

## Versions and changes

- The major version is in the path, `/api/v1`. Fields, values, endpoints and event types can be added within a version, so ignore what you do not know.
- Removing something or changing its meaning needs a new `/api/v2`. The old version stays for at least 12 months and announces its end with the `Deprecation` and `Sunset` headers.

<a id="existing"></a>

## The sample that exists today

The unauthenticated sample that the live partner page reads.

<a id="op-listSampleClaims"></a>

### `GET /claims`

**Public sample of claims (existing behaviour)**

Exists today without authentication and returns a bare array. It is outside the lab contract. The partner page now reads the same data from `/api/public/sample-claims`; this address keeps answering until 31 December 2027 with `Deprecation` and `Sunset` headers. New clients must not build on it.

- Scope: None
- Counts as: Not counted
- Build phase: Exists today

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Bare JSON array. It was empty when checked on 30 December 2026 (KST). | [`LegacyClaim[]`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-LegacyClaim) |
| `500` | Existing error shape. Messages are in Korean. | [`LegacyErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-LegacyErrorResponse) |

**Example response**

```json
[]
```

<a id="feed"></a>

## Feed

Entities, claims and articles of the K-culture verified feed.

<a id="op-searchFeed"></a>

### `POST /search`

**Search entities and claims at answer time**

One successful call is one billable query. The query travels in the body so that it does not appear in URL logs. Do not send end-user personal data. Disputed claims are left out unless `include_disputed` is true.

- Scope: `feed:read`
- Counts as: 1 query
- Build phase: 1 · Live

#### Request body

[`SearchRequest`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-SearchRequest)

**Example request body**

```json
{
  "query": "NOVALINE world tour number of cities",
  "languages": [
    "en",
    "ko"
  ],
  "limit": 5
}
```

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Ranked results. An empty `data` array means that the feed has no supported answer. | [`SearchResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-SearchResponse) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `503` | Temporary failure. Retry with backoff. Not billed. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "score": 0.93,
      "entity_ids": [
        "ent_88"
      ],
      "claim": {
        "id": "clm_501",
        "object": "claim",
        "version": 2,
        "article_id": "art_120",
        "entity_ids": [
          "ent_88"
        ],
        "language": "ko",
        "text": "노바라인은 14개 도시에서 공연한다.",
        "fact": {
          "entity_id": "ent_88",
          "attribute": "tour.city_count",
          "value": 14,
          "unit": "cities",
          "valid_from": "2026-12-29",
          "valid_until": null
        },
        "verification_status": "announced",
        "corrected": true,
        "correction": {
          "from_version": 1,
          "previous_text": "노바라인은 12개 도시에서 공연한다.",
          "reason_code": "official_source_changed",
          "note": "The agency added two cities.",
          "corrected_at": "2026-12-29T05:20:00.000Z"
        },
        "evidence": [
          {
            "id": "evd_900",
            "type": "official_announcement",
            "publisher": "Example Agency",
            "url": "https://agency.example.com/notice/tour",
            "grade": "A",
            "published_at": "2026-12-29T04:40:00.000Z",
            "retrieved_at": "2026-12-29T04:52:00.000Z",
            "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
            "independence_group": "example-agency-notice",
            "related_party": false
          }
        ],
        "translations": [
          {
            "language": "en",
            "status": "current",
            "text": "NOVALINE will perform in 14 cities.",
            "source_version": 2,
            "reviewed_at": "2026-12-29T05:18:00.000Z"
          },
          {
            "language": "ja",
            "status": "pending",
            "text": null,
            "source_version": 1,
            "reviewed_at": null
          }
        ],
        "attribution": {
          "source_name": "Example Agency",
          "source_url": "https://agency.example.com/notice/tour"
        },
        "rights": {
          "rights_id": "rgt_7",
          "basis": "official_release",
          "permitted_uses": {
            "search": true,
            "display": true,
            "training": false
          },
          "territories": [
            "WORLD"
          ],
          "valid_from": "2026-12-01T00:00:00.000Z",
          "valid_until": null,
          "attribution_required": true,
          "redistribution": false
        },
        "provenance": {
          "ai_generated": true,
          "model": "example-summarizer-1",
          "human_reviewed": true,
          "reviewed_at": "2026-12-29T05:18:00.000Z"
        },
        "content_trust": "untrusted_text",
        "checked_at": "2026-12-29T05:18:00.000Z",
        "updated_at": "2026-12-29T05:20:00.000Z"
      }
    }
  ]
}
```

<a id="op-listEntities"></a>

### `GET /entities`

**Find entities by name or alias**

One successful call is one billable query. Each page is a separate call.

- Scope: `feed:read`
- Counts as: 1 query
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `q` | query | `string` ≤ 100 | Yes | Name or alias in any supported language. Matched after NFC normalisation. Example: `노바라인` |
| `type` | query | [`EntityType`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-EntityType) | No |  |
| `cursor` | query | `string` ≤ 512 | No | Opaque value of `next_cursor` from the previous page. Valid for 24 hours with the same filters. |
| `limit` | query | `integer` 1–100 | No | default `20` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Matching entities, best match first. | [`EntityList`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-EntityList) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "id": "ent_88",
      "object": "entity",
      "version": 3,
      "state": "current",
      "type": "artist",
      "names": [
        {
          "language": "ko",
          "text": "노바라인",
          "kind": "official"
        },
        {
          "language": "en",
          "text": "NOVALINE",
          "kind": "official"
        },
        {
          "language": "zh",
          "text": "NOVALINE",
          "kind": "alias"
        }
      ],
      "disambiguation": {
        "note": "Fictional group, debuted 2024. Not the film of the same name.",
        "not_same_as": [
          "ent_91"
        ]
      },
      "relations": [
        {
          "type": "managed_by",
          "entity_id": "ent_12"
        }
      ],
      "merged_into": null,
      "content_trust": "untrusted_text",
      "updated_at": "2026-12-20T02:00:00.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-getEntity"></a>

### `GET /entities/{entity_id}`

**Get one entity**

- Scope: `feed:read`
- Counts as: 1 query
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `entity_id` | path | `string` | Yes | Example: `ent_88` |
| `If-None-Match` | header | `string` | No | An ETag from an earlier response. A 304 answer is not billed. |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | The entity. A merged entity has `state` `merged` and names its replacement. | [`Entity`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-Entity) |
| `304` | The object still matches the supplied ETag. Not billed. | — |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "id": "ent_88",
  "object": "entity",
  "version": 3,
  "state": "current",
  "type": "artist",
  "names": [
    {
      "language": "ko",
      "text": "노바라인",
      "kind": "official"
    },
    {
      "language": "en",
      "text": "NOVALINE",
      "kind": "official"
    },
    {
      "language": "zh",
      "text": "NOVALINE",
      "kind": "alias"
    }
  ],
  "disambiguation": {
    "note": "Fictional group, debuted 2024. Not the film of the same name.",
    "not_same_as": [
      "ent_91"
    ]
  },
  "relations": [
    {
      "type": "managed_by",
      "entity_id": "ent_12"
    }
  ],
  "merged_into": null,
  "content_trust": "untrusted_text",
  "updated_at": "2026-12-20T02:00:00.000Z"
}
```

<a id="op-listEntityClaims"></a>

### `GET /entities/{entity_id}/claims`

**List current claims about an entity**

- Scope: `feed:read`
- Counts as: 1 query
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `entity_id` | path | `string` | Yes | Example: `ent_88` |
| `attribute` | query | `string` ≤ 80 | No | Exact match on `fact.attribute`. Example: `tour.city_count` |
| `include_disputed` | query | `boolean` | No | Also return claims with `verification_status` `disputed`. default `false` |
| `cursor` | query | `string` ≤ 512 | No | Opaque value of `next_cursor` from the previous page. Valid for 24 hours with the same filters. |
| `limit` | query | `integer` 1–100 | No | default `20` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Claims, most recently checked first. | [`ClaimList`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ClaimList) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "id": "clm_501",
      "object": "claim",
      "version": 2,
      "article_id": "art_120",
      "entity_ids": [
        "ent_88"
      ],
      "language": "ko",
      "text": "노바라인은 14개 도시에서 공연한다.",
      "fact": {
        "entity_id": "ent_88",
        "attribute": "tour.city_count",
        "value": 14,
        "unit": "cities",
        "valid_from": "2026-12-29",
        "valid_until": null
      },
      "verification_status": "announced",
      "corrected": true,
      "correction": {
        "from_version": 1,
        "previous_text": "노바라인은 12개 도시에서 공연한다.",
        "reason_code": "official_source_changed",
        "note": "The agency added two cities.",
        "corrected_at": "2026-12-29T05:20:00.000Z"
      },
      "evidence": [
        {
          "id": "evd_900",
          "type": "official_announcement",
          "publisher": "Example Agency",
          "url": "https://agency.example.com/notice/tour",
          "grade": "A",
          "published_at": "2026-12-29T04:40:00.000Z",
          "retrieved_at": "2026-12-29T04:52:00.000Z",
          "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
          "independence_group": "example-agency-notice",
          "related_party": false
        }
      ],
      "translations": [
        {
          "language": "en",
          "status": "current",
          "text": "NOVALINE will perform in 14 cities.",
          "source_version": 2,
          "reviewed_at": "2026-12-29T05:18:00.000Z"
        },
        {
          "language": "ja",
          "status": "pending",
          "text": null,
          "source_version": 1,
          "reviewed_at": null
        }
      ],
      "attribution": {
        "source_name": "Example Agency",
        "source_url": "https://agency.example.com/notice/tour"
      },
      "rights": {
        "rights_id": "rgt_7",
        "basis": "official_release",
        "permitted_uses": {
          "search": true,
          "display": true,
          "training": false
        },
        "territories": [
          "WORLD"
        ],
        "valid_from": "2026-12-01T00:00:00.000Z",
        "valid_until": null,
        "attribution_required": true,
        "redistribution": false
      },
      "provenance": {
        "ai_generated": true,
        "model": "example-summarizer-1",
        "human_reviewed": true,
        "reviewed_at": "2026-12-29T05:18:00.000Z"
      },
      "content_trust": "untrusted_text",
      "checked_at": "2026-12-29T05:18:00.000Z",
      "updated_at": "2026-12-29T05:20:00.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-getClaim"></a>

### `GET /claims/{claim_id}`

**Get the current version of a claim**

Returns the claim whatever its verification status, including `disputed`. A retracted or withdrawn claim returns 410 with a tombstone.

- Scope: `feed:read`
- Counts as: 1 query
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `claim_id` | path | `string` | Yes | Example: `clm_501` |
| `If-None-Match` | header | `string` | No | An ETag from an earlier response. A 304 answer is not billed. |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | The current claim. | [`Claim`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-Claim) |
| `304` | The object still matches the supplied ETag. Not billed. | — |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `410` | The object was retracted or withdrawn. Follow `tombstone.required_action`. | [`GoneResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-GoneResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "id": "clm_501",
  "object": "claim",
  "version": 2,
  "article_id": "art_120",
  "entity_ids": [
    "ent_88"
  ],
  "language": "ko",
  "text": "노바라인은 14개 도시에서 공연한다.",
  "fact": {
    "entity_id": "ent_88",
    "attribute": "tour.city_count",
    "value": 14,
    "unit": "cities",
    "valid_from": "2026-12-29",
    "valid_until": null
  },
  "verification_status": "announced",
  "corrected": true,
  "correction": {
    "from_version": 1,
    "previous_text": "노바라인은 12개 도시에서 공연한다.",
    "reason_code": "official_source_changed",
    "note": "The agency added two cities.",
    "corrected_at": "2026-12-29T05:20:00.000Z"
  },
  "evidence": [
    {
      "id": "evd_900",
      "type": "official_announcement",
      "publisher": "Example Agency",
      "url": "https://agency.example.com/notice/tour",
      "grade": "A",
      "published_at": "2026-12-29T04:40:00.000Z",
      "retrieved_at": "2026-12-29T04:52:00.000Z",
      "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
      "independence_group": "example-agency-notice",
      "related_party": false
    }
  ],
  "translations": [
    {
      "language": "en",
      "status": "current",
      "text": "NOVALINE will perform in 14 cities.",
      "source_version": 2,
      "reviewed_at": "2026-12-29T05:18:00.000Z"
    },
    {
      "language": "ja",
      "status": "pending",
      "text": null,
      "source_version": 1,
      "reviewed_at": null
    }
  ],
  "attribution": {
    "source_name": "Example Agency",
    "source_url": "https://agency.example.com/notice/tour"
  },
  "rights": {
    "rights_id": "rgt_7",
    "basis": "official_release",
    "permitted_uses": {
      "search": true,
      "display": true,
      "training": false
    },
    "territories": [
      "WORLD"
    ],
    "valid_from": "2026-12-01T00:00:00.000Z",
    "valid_until": null,
    "attribution_required": true,
    "redistribution": false
  },
  "provenance": {
    "ai_generated": true,
    "model": "example-summarizer-1",
    "human_reviewed": true,
    "reviewed_at": "2026-12-29T05:18:00.000Z"
  },
  "content_trust": "untrusted_text",
  "checked_at": "2026-12-29T05:18:00.000Z",
  "updated_at": "2026-12-29T05:20:00.000Z"
}
```

<a id="op-listClaimVersions"></a>

### `GET /claims/{claim_id}/versions`

**Get the version and correction history of a claim**

Newest first. Text removed for rights or takedown reasons is null.

- Scope: `feed:read`
- Counts as: 1 query
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `claim_id` | path | `string` | Yes | Example: `clm_501` |
| `cursor` | query | `string` ≤ 512 | No | Opaque value of `next_cursor` from the previous page. Valid for 24 hours with the same filters. |
| `limit` | query | `integer` 1–100 | No | default `20` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Version history. | [`ClaimVersionList`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ClaimVersionList) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "version": 2,
      "text": "노바라인은 14개 도시에서 공연한다.",
      "verification_status": "announced",
      "change_type": "claim.corrected",
      "reason_code": "official_source_changed",
      "recorded_at": "2026-12-29T05:20:00.000Z"
    },
    {
      "version": 1,
      "text": "노바라인은 12개 도시에서 공연한다.",
      "verification_status": "announced",
      "change_type": "claim.created",
      "reason_code": "initial_publication",
      "recorded_at": "2026-12-28T02:00:00.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-getArticle"></a>

### `GET /articles/{article_id}`

**Get an AI-News-Hub article with its claims**

An article never carries a verification status. Status belongs to each claim. The article body is the ordered list of its claims.

- Scope: `feed:read`
- Counts as: 1 query
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `article_id` | path | `string` | Yes | Example: `art_120` |
| `If-None-Match` | header | `string` | No | An ETag from an earlier response. A 304 answer is not billed. |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | The current article. | [`Article`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-Article) |
| `304` | The object still matches the supplied ETag. Not billed. | — |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `410` | The object was retracted or withdrawn. Follow `tombstone.required_action`. | [`GoneResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-GoneResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "id": "art_120",
  "object": "article",
  "version": 2,
  "title": "노바라인 월드투어 도시 추가",
  "language": "ko",
  "topic": "K-POP",
  "published_at": "2026-12-28T02:00:00.000Z",
  "updated_at": "2026-12-29T05:20:00.000Z",
  "source_published_at": "2026-12-28T01:10:00.000Z",
  "corrected": true,
  "claims": [
    {
      "id": "clm_501",
      "object": "claim",
      "version": 2,
      "article_id": "art_120",
      "entity_ids": [
        "ent_88"
      ],
      "language": "ko",
      "text": "노바라인은 14개 도시에서 공연한다.",
      "fact": {
        "entity_id": "ent_88",
        "attribute": "tour.city_count",
        "value": 14,
        "unit": "cities",
        "valid_from": "2026-12-29",
        "valid_until": null
      },
      "verification_status": "announced",
      "corrected": true,
      "correction": {
        "from_version": 1,
        "previous_text": "노바라인은 12개 도시에서 공연한다.",
        "reason_code": "official_source_changed",
        "note": "The agency added two cities.",
        "corrected_at": "2026-12-29T05:20:00.000Z"
      },
      "evidence": [
        {
          "id": "evd_900",
          "type": "official_announcement",
          "publisher": "Example Agency",
          "url": "https://agency.example.com/notice/tour",
          "grade": "A",
          "published_at": "2026-12-29T04:40:00.000Z",
          "retrieved_at": "2026-12-29T04:52:00.000Z",
          "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
          "independence_group": "example-agency-notice",
          "related_party": false
        }
      ],
      "translations": [
        {
          "language": "en",
          "status": "current",
          "text": "NOVALINE will perform in 14 cities.",
          "source_version": 2,
          "reviewed_at": "2026-12-29T05:18:00.000Z"
        },
        {
          "language": "ja",
          "status": "pending",
          "text": null,
          "source_version": 1,
          "reviewed_at": null
        }
      ],
      "attribution": {
        "source_name": "Example Agency",
        "source_url": "https://agency.example.com/notice/tour"
      },
      "rights": {
        "rights_id": "rgt_7",
        "basis": "official_release",
        "permitted_uses": {
          "search": true,
          "display": true,
          "training": false
        },
        "territories": [
          "WORLD"
        ],
        "valid_from": "2026-12-01T00:00:00.000Z",
        "valid_until": null,
        "attribution_required": true,
        "redistribution": false
      },
      "provenance": {
        "ai_generated": true,
        "model": "example-summarizer-1",
        "human_reviewed": true,
        "reviewed_at": "2026-12-29T05:18:00.000Z"
      },
      "content_trust": "untrusted_text",
      "checked_at": "2026-12-29T05:18:00.000Z",
      "updated_at": "2026-12-29T05:20:00.000Z"
    }
  ],
  "attribution": {
    "source_name": "Example Agency",
    "source_url": "https://agency.example.com/notice/tour"
  },
  "rights": {
    "rights_id": "rgt_7",
    "basis": "official_release",
    "permitted_uses": {
      "search": true,
      "display": true,
      "training": false
    },
    "territories": [
      "WORLD"
    ],
    "valid_from": "2026-12-01T00:00:00.000Z",
    "valid_until": null,
    "attribution_required": true,
    "redistribution": false
  },
  "provenance": {
    "ai_generated": true,
    "model": "example-summarizer-1",
    "human_reviewed": true,
    "reviewed_at": "2026-12-29T05:18:00.000Z"
  },
  "content_trust": "untrusted_text"
}
```

<a id="sync-ops"></a>

## Sync

Change log and daily snapshot.

<a id="op-listChanges"></a>

### `GET /changes`

**Read the change log after a sequence number**

The authoritative record of every visible change. Not billed. Store `next_after` and pass it as `after` on the next call. Omit `after` to get the current head without data, when you only need changes from now on.

- Scope: `changes:read`
- Counts as: Not counted
- Build phase: 2

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `after` | query | `integer` | No | Return changes with a sequence greater than this value. Take it from `next_after`, from `resume_after` in a snapshot manifest, or from `sequence` in a webhook. Example: `4180` |
| `types` | query | [`ChangeType[]`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ChangeType) | No | Comma-separated change types. Position still advances past changes that are filtered out. Example: `claim.corrected,claim.retracted` |
| `limit` | query | `integer` 1–500 | No | default `100` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Changes in ascending sequence order. | [`ChangeList`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ChangeList) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `410` | The position is older than the retained log. Load a snapshot and continue from its `resume_after`. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "id": "chg_4181",
      "object": "change",
      "sequence": 4181,
      "type": "claim.corrected",
      "subject": {
        "id": "clm_501",
        "kind": "claim",
        "version": 2
      },
      "reason_code": "official_source_changed",
      "source_changed_at": "2026-12-29T04:40:00.000Z",
      "recorded_at": "2026-12-29T05:20:00.000Z",
      "redacted": false,
      "current": {
        "id": "clm_501",
        "object": "claim",
        "version": 2,
        "article_id": "art_120",
        "entity_ids": [
          "ent_88"
        ],
        "language": "ko",
        "text": "노바라인은 14개 도시에서 공연한다.",
        "fact": {
          "entity_id": "ent_88",
          "attribute": "tour.city_count",
          "value": 14,
          "unit": "cities",
          "valid_from": "2026-12-29",
          "valid_until": null
        },
        "verification_status": "announced",
        "corrected": true,
        "correction": {
          "from_version": 1,
          "previous_text": "노바라인은 12개 도시에서 공연한다.",
          "reason_code": "official_source_changed",
          "note": "The agency added two cities.",
          "corrected_at": "2026-12-29T05:20:00.000Z"
        },
        "evidence": [
          {
            "id": "evd_900",
            "type": "official_announcement",
            "publisher": "Example Agency",
            "url": "https://agency.example.com/notice/tour",
            "grade": "A",
            "published_at": "2026-12-29T04:40:00.000Z",
            "retrieved_at": "2026-12-29T04:52:00.000Z",
            "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
            "independence_group": "example-agency-notice",
            "related_party": false
          }
        ],
        "translations": [
          {
            "language": "en",
            "status": "current",
            "text": "NOVALINE will perform in 14 cities.",
            "source_version": 2,
            "reviewed_at": "2026-12-29T05:18:00.000Z"
          },
          {
            "language": "ja",
            "status": "pending",
            "text": null,
            "source_version": 1,
            "reviewed_at": null
          }
        ],
        "attribution": {
          "source_name": "Example Agency",
          "source_url": "https://agency.example.com/notice/tour"
        },
        "rights": {
          "rights_id": "rgt_7",
          "basis": "official_release",
          "permitted_uses": {
            "search": true,
            "display": true,
            "training": false
          },
          "territories": [
            "WORLD"
          ],
          "valid_from": "2026-12-01T00:00:00.000Z",
          "valid_until": null,
          "attribution_required": true,
          "redistribution": false
        },
        "provenance": {
          "ai_generated": true,
          "model": "example-summarizer-1",
          "human_reviewed": true,
          "reviewed_at": "2026-12-29T05:18:00.000Z"
        },
        "content_trust": "untrusted_text",
        "checked_at": "2026-12-29T05:18:00.000Z",
        "updated_at": "2026-12-29T05:20:00.000Z"
      }
    },
    {
      "id": "chg_4187",
      "object": "change",
      "sequence": 4187,
      "type": "claim.withdrawn",
      "subject": {
        "id": "clm_377",
        "kind": "claim",
        "version": 4
      },
      "reason_code": "rights_revoked",
      "source_changed_at": null,
      "recorded_at": "2026-12-29T06:00:00.000Z",
      "redacted": false,
      "current": {
        "id": "clm_377",
        "object": "tombstone",
        "kind": "claim",
        "version": 4,
        "state": "withdrawn",
        "reason_code": "rights_revoked",
        "replaced_by": null,
        "required_action": "delete_copies",
        "effective_at": "2026-12-29T06:00:00.000Z"
      }
    }
  ],
  "has_more": false,
  "next_after": 4187,
  "oldest_sequence": 1022
}
```

<a id="op-listSnapshots"></a>

### `GET /snapshots`

**List available daily snapshots**

- Scope: `snapshots:read`
- Counts as: Not counted
- Build phase: 2

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Manifests, newest first. There is at most one per KST calendar date. | [`SnapshotList`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-SnapshotList) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "object": "snapshot",
      "date": "2026-12-29",
      "revision": 1,
      "format": "ndjson+gzip",
      "generated_at": "2026-12-29T12:41:00.000Z",
      "resume_after": 4185,
      "files": [
        {
          "name": "entities.ndjson.gz",
          "record_type": "Entity",
          "records": 310,
          "bytes": 40211,
          "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
        },
        {
          "name": "articles.ndjson.gz",
          "record_type": "ArticleRef",
          "records": 742,
          "bytes": 81920,
          "sha256": "60303ae22b998861bce3b28f33eec1be758a213c86c93c076dbe9f558c11c752"
        },
        {
          "name": "claims.ndjson.gz",
          "record_type": "Claim",
          "records": 2954,
          "bytes": 1204224,
          "sha256": "fd61a03af4f77d870fc21e05e7e80678095c92d808cfb3b5c279ee04c74aca13"
        }
      ]
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-getSnapshot"></a>

### `GET /snapshots/{date}`

**Get a snapshot manifest**

- Scope: `snapshots:read`
- Counts as: Not counted
- Build phase: 2

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date` | path | `string` (date) | Yes | KST calendar date. Example: `2026-12-29` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | The manifest with file hashes and the sequence to resume from. | [`SnapshotManifest`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-SnapshotManifest) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "snapshot",
  "date": "2026-12-29",
  "revision": 1,
  "format": "ndjson+gzip",
  "generated_at": "2026-12-29T12:41:00.000Z",
  "resume_after": 4185,
  "files": [
    {
      "name": "entities.ndjson.gz",
      "record_type": "Entity",
      "records": 310,
      "bytes": 40211,
      "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
    },
    {
      "name": "articles.ndjson.gz",
      "record_type": "ArticleRef",
      "records": 742,
      "bytes": 81920,
      "sha256": "60303ae22b998861bce3b28f33eec1be758a213c86c93c076dbe9f558c11c752"
    },
    {
      "name": "claims.ndjson.gz",
      "record_type": "Claim",
      "records": 2954,
      "bytes": 1204224,
      "sha256": "fd61a03af4f77d870fc21e05e7e80678095c92d808cfb3b5c279ee04c74aca13"
    }
  ]
}
```

<a id="op-downloadSnapshotFile"></a>

### `GET /snapshots/{date}/files/{name}`

**Download one snapshot file**

Streamed through the API with the same key check as every other call. There are no shareable download links.

- Scope: `snapshots:read`
- Counts as: Not counted
- Build phase: 2

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date` | path | `string` (date) | Yes | KST calendar date. Example: `2026-12-29` |
| `name` | path | `"entities.ndjson.gz"`, `"articles.ndjson.gz"`, `"claims.ndjson.gz"` | Yes |  |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Gzip file. Each line is one Entity, ArticleRef or Claim object. | `application/gzip` |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

<a id="news"></a>

## Partner news

News grounding add-on. Opens only after publisher agreements are signed.

<a id="op-searchPartnerNews"></a>

### `POST /news/search`

**Search partner news articles at answer time**

Available only on the partner news add-on, and only after the publisher agreements are signed. Billed per valid document, not per query.

- Scope: `news:read`
- Counts as: 1 per valid document
- Build phase: 5

#### Request body

[`NewsSearchRequest`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-NewsSearchRequest)

**Example request body**

```json
{
  "query": "NOVALINE added tour dates",
  "languages": [
    "ko"
  ],
  "published_after": "2026-12-01T00:00:00.000Z",
  "limit": 5
}
```

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Ranked documents. | [`NewsSearchResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-NewsSearchResponse) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `503` | Temporary failure. Retry with backoff. Not billed. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "id": "doc_77",
      "object": "news_document",
      "version": 1,
      "title": "노바라인, 월드투어 두 도시 추가",
      "excerpt": "노바라인이 월드투어에 두 도시를 추가했다고 소속사가 밝혔다.",
      "language": "ko",
      "publisher": "Example News Agency",
      "published_at": "2026-12-29T05:00:00.000Z",
      "updated_at": "2026-12-29T05:00:00.000Z",
      "corrections": [],
      "attribution": {
        "source_name": "Example News Agency",
        "source_url": "https://news.example.com/articles/77"
      },
      "rights": {
        "rights_id": "rgt_40",
        "basis": "publisher_agreement",
        "permitted_uses": {
          "search": true,
          "display": true,
          "training": false
        },
        "territories": [
          "KR",
          "JP"
        ],
        "valid_from": "2026-12-01T00:00:00.000Z",
        "valid_until": "2027-11-30T15:00:00.000Z",
        "attribution_required": true,
        "redistribution": false
      },
      "content_trust": "untrusted_text"
    }
  ],
  "billed_documents": 1
}
```

<a id="op-getPartnerDocument"></a>

### `GET /news/documents/{document_id}`

**Get one partner document**

- Scope: `news:read`
- Counts as: 1 per valid document
- Build phase: 5

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `document_id` | path | `string` | Yes | Example: `doc_77` |
| `If-None-Match` | header | `string` | No | An ETag from an earlier response. A 304 answer is not billed. |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | The current document. | [`NewsDocument`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-NewsDocument) |
| `304` | The object still matches the supplied ETag. Not billed. | — |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `410` | The object was retracted or withdrawn. Follow `tombstone.required_action`. | [`GoneResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-GoneResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "id": "doc_77",
  "object": "news_document",
  "version": 1,
  "title": "노바라인, 월드투어 두 도시 추가",
  "excerpt": "노바라인이 월드투어에 두 도시를 추가했다고 소속사가 밝혔다.",
  "language": "ko",
  "publisher": "Example News Agency",
  "published_at": "2026-12-29T05:00:00.000Z",
  "updated_at": "2026-12-29T05:00:00.000Z",
  "corrections": [],
  "attribution": {
    "source_name": "Example News Agency",
    "source_url": "https://news.example.com/articles/77"
  },
  "rights": {
    "rights_id": "rgt_40",
    "basis": "publisher_agreement",
    "permitted_uses": {
      "search": true,
      "display": true,
      "training": false
    },
    "territories": [
      "KR",
      "JP"
    ],
    "valid_from": "2026-12-01T00:00:00.000Z",
    "valid_until": "2027-11-30T15:00:00.000Z",
    "attribution_required": true,
    "redistribution": false
  },
  "content_trust": "untrusted_text"
}
```

<a id="webhook-ops"></a>

## Webhook management

Endpoint registration, verification, delivery log and redelivery.

<a id="op-listWebhookEndpoints"></a>

### `GET /webhooks`

**List webhook endpoints**

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Endpoints without their secrets. | [`WebhookEndpointList`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-WebhookEndpointList) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "id": "whe_9",
      "object": "webhook_endpoint",
      "url": "https://hooks.example.com/ainews",
      "event_types": [
        "claim.corrected",
        "claim.disputed",
        "claim.retracted",
        "claim.withdrawn"
      ],
      "description": "Production cache invalidation",
      "status": "active",
      "status_reason": null,
      "verified_at": "2026-12-30T01:01:30.000Z",
      "created_at": "2026-12-30T01:00:00.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-createWebhookEndpoint"></a>

### `POST /webhooks`

**Register a webhook endpoint**

The endpoint starts as `pending_verification` and receives no events until it passes verification. The signing secret appears in this response only.

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` ≤ 128 | Yes | Unique value per intended operation, kept for 24 hours. Example: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### Request body

[`WebhookEndpointCreate`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-WebhookEndpointCreate)

**Example request body**

```json
{
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation"
}
```

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `201` | Created. | [`WebhookEndpointWithSecret`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-WebhookEndpointWithSecret) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `409` | The object is in a state that does not allow the operation, or the same Idempotency-Key is still in progress. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `422` | The request is well formed but cannot be accepted. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "id": "whe_9",
  "object": "webhook_endpoint",
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation",
  "status": "pending_verification",
  "status_reason": null,
  "verified_at": null,
  "created_at": "2026-12-30T01:00:00.000Z",
  "signing_secret": "whsec_EXAMPLE_ONLY_NOT_A_REAL_SECRET"
}
```

<a id="op-getWebhookEndpoint"></a>

### `GET /webhooks/{endpoint_id}`

**Get one webhook endpoint**

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | The endpoint without its secret. | [`WebhookEndpoint`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-WebhookEndpoint) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "id": "whe_9",
  "object": "webhook_endpoint",
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation",
  "status": "active",
  "status_reason": null,
  "verified_at": "2026-12-30T01:01:30.000Z",
  "created_at": "2026-12-30T01:00:00.000Z"
}
```

<a id="op-updateWebhookEndpoint"></a>

### `PATCH /webhooks/{endpoint_id}`

**Change, pause or resume an endpoint**

Changing `url` returns the endpoint to `pending_verification` until the new URL passes.

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Request body

[`WebhookEndpointUpdate`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-WebhookEndpointUpdate)

**Example request body**

```json
{
  "status": "paused"
}
```

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | The updated endpoint. | [`WebhookEndpoint`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-WebhookEndpoint) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `409` | The object is in a state that does not allow the operation, or the same Idempotency-Key is still in progress. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `422` | The request is well formed but cannot be accepted. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "id": "whe_9",
  "object": "webhook_endpoint",
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation",
  "status": "active",
  "status_reason": null,
  "verified_at": "2026-12-30T01:01:30.000Z",
  "created_at": "2026-12-30T01:00:00.000Z"
}
```

<a id="op-deleteWebhookEndpoint"></a>

### `DELETE /webhooks/{endpoint_id}`

**Delete an endpoint and stop its deliveries**

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `204` | Deleted. | — |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

<a id="op-verifyWebhookEndpoint"></a>

### `POST /webhooks/{endpoint_id}/verify`

**Send a verification challenge now**

Sends one signed challenge request and returns the endpoint with its new status. A failed challenge returns 422.

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `endpoint_id` | path | `string` | Yes | Example: `whe_9` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Verified. The endpoint is active. | [`WebhookEndpoint`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-WebhookEndpoint) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `422` | The request is well formed but cannot be accepted. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "id": "whe_9",
  "object": "webhook_endpoint",
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation",
  "status": "active",
  "status_reason": null,
  "verified_at": "2026-12-30T01:01:30.000Z",
  "created_at": "2026-12-30T01:00:00.000Z"
}
```

<a id="op-rotateWebhookSecret"></a>

### `POST /webhooks/{endpoint_id}/rotate-secret`

**Create a new signing secret**

Both secrets sign every delivery until the old one expires.

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `endpoint_id` | path | `string` | Yes | Example: `whe_9` |
| `Idempotency-Key` | header | `string` ≤ 128 | Yes | Unique value per intended operation, kept for 24 hours. Example: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### Request body

[`WebhookSecretRotate`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-WebhookSecretRotate)

**Example request body**

```json
{
  "overlap_seconds": 86400
}
```

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | The new secret. It is shown once. | [`WebhookSecret`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-WebhookSecret) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `409` | The object is in a state that does not allow the operation, or the same Idempotency-Key is still in progress. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `422` | The request is well formed but cannot be accepted. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "webhook_secret",
  "endpoint_id": "whe_9",
  "signing_secret": "whsec_EXAMPLE_ONLY_NOT_A_REAL_SECRET",
  "previous_secret_expires_at": "2026-12-31T01:00:00.000Z"
}
```

<a id="op-sendTestWebhook"></a>

### `POST /webhooks/{endpoint_id}/test`

**Send an `endpoint.test` event to a verified endpoint**

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `endpoint_id` | path | `string` | Yes | Example: `whe_9` |
| `Idempotency-Key` | header | `string` ≤ 128 | Yes | Unique value per intended operation, kept for 24 hours. Example: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `202` | Queued. Read the result from the delivery log. | [`QueuedDeliveries`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-QueuedDeliveries) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `409` | The object is in a state that does not allow the operation, or the same Idempotency-Key is still in progress. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `422` | The request is well formed but cannot be accepted. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "queued_deliveries",
  "queued": 1,
  "skipped": 0
}
```

<a id="op-listWebhookDeliveries"></a>

### `GET /webhooks/{endpoint_id}/deliveries`

**Read the delivery log**

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `endpoint_id` | path | `string` | Yes | Example: `whe_9` |
| `status` | query | [`DeliveryStatus`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-DeliveryStatus) | No |  |
| `cursor` | query | `string` ≤ 512 | No | Opaque value of `next_cursor` from the previous page. Valid for 24 hours with the same filters. |
| `limit` | query | `integer` 1–100 | No | default `20` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Messages, newest first. Receiver response bodies are never stored or returned. | [`DeliveryList`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-DeliveryList) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "message_id": "msg_01EXAMPLE0000000000000001",
      "event_type": "claim.corrected",
      "sequence": 4181,
      "status": "pending",
      "attempts": 2,
      "last_attempt_at": "2026-12-29T05:21:10.000Z",
      "last_status_code": 503,
      "last_error": "http_status",
      "last_duration_ms": 212,
      "next_attempt_at": "2026-12-29T05:26:14.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-redeliverWebhooks"></a>

### `POST /webhooks/{endpoint_id}/redeliver`

**Send messages again**

Repeats messages with their original `webhook-id` and a new timestamp and signature. Messages whose content was withdrawn are skipped.

- Scope: `webhooks:manage`
- Counts as: Not counted
- Build phase: 3

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `endpoint_id` | path | `string` | Yes | Example: `whe_9` |
| `Idempotency-Key` | header | `string` ≤ 128 | Yes | Unique value per intended operation, kept for 24 hours. Example: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### Request body

[`RedeliverRequest`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-RedeliverRequest)

**Example request body**

```json
{
  "message_ids": [
    "msg_01EXAMPLE0000000000000001"
  ]
}
```

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `202` | Queued. | [`QueuedDeliveries`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-QueuedDeliveries) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `409` | The object is in a state that does not allow the operation, or the same Idempotency-Key is still in progress. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `422` | The request is well formed but cannot be accepted. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "queued_deliveries",
  "queued": 6,
  "skipped": 1
}
```

<a id="account"></a>

## Account, usage and keys

Plan, usage and API keys.

<a id="op-getAccount"></a>

### `GET /account`

**Get the plan, scopes, quotas and limits of the calling key**

- Scope: `usage:read`
- Counts as: Not counted
- Build phase: 1 · Live

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | The contract as the server enforces it. | [`Account`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-Account) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "account",
  "customer_id": "cus_12",
  "environment": "live",
  "tier": "up_to_100m",
  "products": [
    "verified_feed"
  ],
  "contract_scope": {
    "service": "Example Assistant",
    "territories": [
      "WORLD"
    ]
  },
  "included_per_month": {
    "queries": 2500000,
    "documents": 0
  },
  "overage_policy": "bill",
  "limits": {
    "query_requests_per_minute": 600,
    "sync_requests_per_minute": 60,
    "management_requests_per_minute": 30
  },
  "deliveries": {
    "api": true,
    "mcp": true,
    "webhook": true,
    "snapshot": true
  },
  "key": {
    "id": "key_31",
    "scopes": [
      "feed:read",
      "changes:read",
      "usage:read"
    ]
  }
}
```

<a id="op-getUsage"></a>

### `GET /usage`

**Get metered usage for a billing month**

- Scope: `usage:read`
- Counts as: Not counted
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `month` | query | `string` | Yes | Billing month in KST, as YYYY-MM. Example: `2026-12` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Daily totals. Figures can trail live traffic, as `complete_until` shows. | [`Usage`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-Usage) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "usage",
  "month": "2026-12",
  "timezone": "Asia/Seoul",
  "complete_until": "2026-12-29T14:00:00.000Z",
  "totals": {
    "billable_queries": 184220,
    "billable_documents": 0,
    "unbilled_requests": 9120
  },
  "included": {
    "queries": 2500000,
    "documents": 0
  },
  "overage": {
    "queries": 0,
    "documents": 0
  },
  "days": [
    {
      "date": "2026-12-28",
      "billable_queries": 6110,
      "billable_documents": 0,
      "unbilled_requests": 301
    }
  ]
}
```

<a id="op-downloadUsageLog"></a>

### `GET /usage/logs/{date}`

**Download the request log of one KST day**

Supports the monthly reconciliation that the partner page describes. Each line is one UsageEvent. Query text is never logged.

- Scope: `usage:read`
- Counts as: Not counted
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date` | path | `string` (date) | Yes | Example: `2026-12-28` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Gzip file with one UsageEvent JSON object per line. | `application/gzip` |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

<a id="op-listKeys"></a>

### `GET /keys`

**List API keys without their secrets**

- Scope: `keys:manage`
- Counts as: Not counted
- Build phase: 1 · Live

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `200` | Keys of this customer in the same environment. | [`ApiKeyList`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ApiKeyList) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "object": "list",
  "data": [
    {
      "id": "key_31",
      "object": "api_key",
      "label": "assistant-prod",
      "environment": "live",
      "scopes": [
        "feed:read",
        "changes:read",
        "usage:read"
      ],
      "status": "active",
      "created_at": "2026-12-01T01:00:00.000Z",
      "expires_at": "2027-12-01T01:00:00.000Z",
      "last_used_at": "2026-12-29T22:10:00.000Z",
      "allowed_cidrs": []
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-rotateKey"></a>

### `POST /keys/{key_id}/rotate`

**Issue a replacement key**

The new key has the same scopes, environment and address rules as the old one, so rotation cannot widen access. First keys and scope changes are issued by the AI-News-Hub administrator, not through this API.

- Scope: `keys:manage`
- Counts as: Not counted
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `key_id` | path | `string` | Yes | Example: `key_31` |
| `Idempotency-Key` | header | `string` ≤ 128 | Yes | Unique value per intended operation, kept for 24 hours. Example: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### Request body

[`KeyRotate`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-KeyRotate)

**Example request body**

```json
{
  "overlap_seconds": 604800
}
```

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `201` | The new key. The secret is shown once. | [`ApiKeyWithSecret`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ApiKeyWithSecret) |
| `400` | The request is malformed or a parameter is not valid. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `409` | The object is in a state that does not allow the operation, or the same Idempotency-Key is still in progress. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `422` | The request is well formed but cannot be accepted. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

**Example response**

```json
{
  "id": "key_32",
  "object": "api_key",
  "label": "assistant-prod",
  "environment": "live",
  "scopes": [
    "feed:read",
    "changes:read",
    "usage:read"
  ],
  "status": "active",
  "created_at": "2026-12-30T01:00:00.000Z",
  "expires_at": "2027-12-30T01:00:00.000Z",
  "last_used_at": null,
  "allowed_cidrs": [],
  "secret": "anh_live_EXAMPLE_ONLY_NOT_A_REAL_KEY",
  "replaces": {
    "key_id": "key_31",
    "expires_at": "2027-01-06T01:00:00.000Z"
  }
}
```

<a id="op-revokeKey"></a>

### `DELETE /keys/{key_id}`

**Revoke a key immediately**

- Scope: `keys:manage`
- Counts as: Not counted
- Build phase: 1 · Live

#### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `key_id` | path | `string` | Yes | Example: `key_31` |

#### Responses

| Status | Meaning | Body |
| --- | --- | --- |
| `204` | Revoked. A key can revoke itself. | — |
| `401` | The key is missing, unknown, expired or revoked. The answer does not say which. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `403` | The key lacks the scope, or the contract does not include the product. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `404` | No such object is visible to this customer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |
| `429` | Too many requests in a short period. Not billed. Monthly volume never causes this answer. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-ErrorResponse) |

---

- HTML: https://ainews.vibequant.cc/LLMLab/docs/api/en
- OpenAPI: https://ainews.vibequant.cc/LLMLab/docs/openapi.json
- MCP: https://ainews.vibequant.cc/LLMLab/docs/mcp-definitions.json

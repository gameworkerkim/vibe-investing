title: API specification
description: A REST API to search checked claims, follow changes, and get snapshots and usage.
nav: API
---
## Basic rules {#basics}

The base address is `https://ainews.vibequant.cc/api/v1`. The lookup, account and key addresses answer a contracted customer's `anh_live_` key and `anh_test_` test keys today; the sample `GET /claims` answers without a key. You can send requests from your browser in the [API sandbox](page:sandbox).

- HTTPS and JSON only. Times are in UTC, in RFC 3339 format.
- Send the key in the `Authorization` header. The API is for server-to-server calls and cannot be called from a browser (no CORS).
- Every response has an `X-Request-Id`. Use it for support questions and to compare usage records.
- A request body is at most 64 KB.

This is what a search request will look like after release.

{{code:README.md:http}}

The answer has a relevance score and the full [`Claim`](doc:data#type-Claim). [`POST /search`](doc:api#op-searchFeed) shows a complete example.

## All endpoints {#endpoints}

{{endpoints}}

The [overview](doc:overview#status) explains the build phases.

## Reading lists in pages {#pagination}

List responses have `has_more` and `next_cursor`. To get the next page, pass the `next_cursor` value unchanged as `cursor`, with the same filters. The value is valid for 24 hours. The change log uses a sequence number (`sequence`) instead of a `cursor`, because clients store that position for a long time.

## Following changes {#sync}

`GET /changes` is the authoritative record of every change. Webhooks and MCP show the same entries.

1. Load the latest snapshot and store `resume_after`.
2. Call `GET /changes?after=<position>`.
3. Apply the changes and store `next_after`, in one transaction.
4. Call again at once while `has_more` is true. Otherwise wait about 60 seconds.

- `sequence` always rises and never repeats. You see only the changes that your contract covers, so **gaps are normal**.
- For each object, keep the highest `version` you have received and ignore lower ones.
- The log can be read for 90 days (proposed). An older position answers `POSITION_EXPIRED`. Load a snapshot again in that case.
- Load a new snapshot when the products or countries in your contract change.

## Daily snapshot {#snapshot}

There is one full snapshot per calendar date in Korea. It is built after service hours end at 21:00 Korean time, and holds the current entities, articles and claims. Partner news is not included.

- It has three gzip files with one JSON object per line, and a manifest. The manifest has sizes, record counts, SHA-256 hashes and `resume_after`.
- Claims with conflicting evidence are included, with the status `disputed`.
- The latest 7 are kept. When an item is withdrawn, older snapshots are deleted and the latest is rebuilt with a higher `revision`.
- There are no shareable download links. Files are sent only after the key check.

## Preventing double processing {#idempotency}

Calls that create something need an `Idempotency-Key`. The server remembers the outcome for 24 hours.

| Case | Result |
|---|---|
| Same key, same request | The stored outcome with `Idempotency-Replayed: true`. Secrets are `null`, because they are never stored |
| Same key, different request | `422` with `IDEMPOTENCY_KEY_REUSED` |
| First request still running | `409` with `IDEMPOTENCY_IN_PROGRESS` |

If you lost a response that held a secret, rotate again with a new `Idempotency-Key`.

## Errors {#errors}

{{code:README.md:json}}

{{errors}}

Error responses are not billed. The `message` is in English and can change, so decide by `code`.

## Versions and changes {#versioning}

- The major version is in the path, `/api/v1`. Fields, values, endpoints and event types can be added within a version, so ignore what you do not know.
- Removing something or changing its meaning needs a new `/api/v2`. The old version stays for at least 12 months and announces its end with the `Deprecation` and `Sunset` headers.

{{operations}}

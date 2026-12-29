title: Integration overview
description: How to connect the K-culture verified feed by API, MCP and webhooks, with its data model, prices and terms of use.
nav: Overview
---
## What exists and what is planned {#status}

The lookup, account and key addresses are live. A contracted customer's `anh_live_` key receives the published verified claims, and an `anh_test_` test key receives fictional data from the same addresses. The sample address `GET /claims`, which needs no key, remains. The rest is built in the order of the phases below.

| Capability | Today | Build phase |
|---|---|---|
| Lookup API for claims, entities and articles, with a key per customer | Live. Live keys are metered with per-minute limits and the monthly included volume; test keys get fictional data | 1 |
| Change log `GET /changes` and one snapshot per day | None | 2 |
| Webhooks (change push) | None | 3 |
| MCP server | None | 4 |
| Partner news | None. Starts after publisher agreements are signed | 5 |

## Choose a delivery method {#choose}

| Need | Use |
|---|---|
| Answer a user's question now | [`POST /search`](doc:api#op-searchFeed), or the MCP tool [`kculture_search`](doc:mcp#tool-kculture_search) |
| Keep your own search index | Load a snapshot, then follow [`GET /changes`](doc:api#sync) |
| Apply corrections and deletions fast | Receive [webhooks](doc:webhooks), and check with `GET /changes` that nothing is missing |

## The basic unit of data {#data}

The unit of verification is the **claim**, one sentence, and not the article. An article is an ordered set of claims, and a whole article is never labelled as fact-checked. All fields are listed under [data types](doc:data).

| `verification_status` | Meaning | Supplied by default |
|---|---|---|
| `announced` | At least one official announcement or public record | Yes |
| `cross_checked` | At least two independent sources. Copies of one press release count once | Yes |
| `disputed` | The evidence conflicts | Only on request |

- Unconfirmed claims are never supplied.
- Whether a claim was corrected is separate from its status, and is shown by `corrected`.
- Korean is the canonical language. A translation belongs to one version of a claim.
- Treat an unknown status value like `disputed`.

## Corrections, retractions and withdrawals {#changes}

| What happened | Change type | What you do |
|---|---|---|
| Wrong content was fixed | `claim.corrected` | Replace the stored copy and stop using the old text |
| Wording, translation or evidence changed | `claim.updated` | Refresh the copy |
| The evidence now conflicts | `claim.disputed` | Stop presenting it as fact |
| The content was wrong and has no replacement | `claim.retracted` | Stop using it (`stop_using`) |
| The right to supply it ended or was suspended | `claim.withdrawn` | Delete copies, caches and derived text (`delete_copies`) |

A retracted or withdrawn claim becomes a [`Tombstone`](doc:data#type-Tombstone) without the original text. A withdrawal also removes the text from the history, the change log and the snapshots.

## Permitted uses {#rights}

Every claim, article and partner document carries `rights`. An item without a valid rights record is not supplied.

- Search, and display in answers with attribution, are allowed. Model training needs a separate signed agreement.
- Resale and transfer to another LLM provider are not allowed.
- Show `attribution.source_name` and `attribution.source_url` when you use a claim in an answer.
- Do not put end users' personal data in queries.

The [data terms](page:terms) have the full conditions. They are also a draft, and a signed contract prevails.

## Prices and included volume {#plans}

Prices and volumes are those of the [partner page](page:llmlab).

{{partner:pricing-lead}}

{{prices}}

{{partner-list:pricing-note1,pricing-note2,pricing-note4}}

### Partner news add-on {#news-plans}

{{news-prices}}

{{partner-list:news-note1,news-note2,news-note3}}

### How usage is counted (proposed) {#metering}

| Call | Counts as |
|---|---|
| A successful search or lookup, for each page and also with no results | 1 query |
| A partner document, the first time you receive that `document_id` in a month | 1 document |
| `304`, any error, tombstones | Not counted |
| Change log, snapshots, webhooks, account management, MCP tool listing | Not counted |

- The billing month is a calendar month in Korean time.
- Going over the included volume is billed and is not an error. You can ask for a cap, and calls then answer `VOLUME_CAP_REACHED`.
- You can download daily usage records and compare them with your own logs.

## Request rate limits {#limits}

These are **proposed values that are not on the partner page**, and pilot results may change them. They protect the service and are not a unit of sale.

{{rates}}

Sync calls are limited to 60 per minute and management calls to 30 per minute. Limits apply per customer, across API and MCP. Beyond them the answer is `429` with `Retry-After`.

## Authentication and keys {#auth}

Each customer gets its own keys. No keys are issued today.

- Send the key only in the `Authorization: Bearer <key>` header. A key in a URL is refused.
- Production keys start with `anh_live_` and test keys with `anh_test_`. Test keys return only fictional data and are never billed.
- A key is valid for at most 12 months, with up to 10 keys per environment.
- On rotation the old key keeps working for `overlap_seconds`, up to 7 days. After a leak, use 0 or revoke the key at once.

{{scopes}}

## To be decided before release {#open}

- Whether every price tier gets webhooks. The partner page names them only for the global agreement.
- Request rate limits and the counting rules
- The contract time for applying corrections and deletions. The proposal is 24 hours for corrections and 4 hours for withdrawals.
- The order of the MCP sign-in methods, and support for older MCP clients

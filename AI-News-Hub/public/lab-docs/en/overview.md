# Integration overview

> **You can call this now with a live key or a test key.** The search, entity, claim, article, account, usage and key addresses are live. A contracted customer's anh_live_ key receives the published verified claims, with the per-minute limit and monthly included volume of its tier; an anh_test_ key receives fictional data and is never billed. The change log, snapshots, webhooks and MCP open phase by phase and are marked here as they open. The artist and addresses in the examples are fictional. Specification version 0.3.0, 30 December 2026. Try it in the API sandbox: https://ainews.vibequant.cc/LLMLab/sandbox/en

How to connect the K-culture verified feed by API, MCP and webhooks, with its data model, prices and terms of use.

<a id="status"></a>

## What exists and what is planned

The lookup, account and key addresses are live. A contracted customer's `anh_live_` key receives the published verified claims, and an `anh_test_` test key receives fictional data from the same addresses. The sample address `GET /claims`, which needs no key, remains. The rest is built in the order of the phases below.

| Capability | Today | Build phase |
| --- | --- | --- |
| Lookup API for claims, entities and articles, with a key per customer | Live. Live keys are metered with per-minute limits and the monthly included volume; test keys get fictional data | 1 |
| Change log `GET /changes` and one snapshot per day | None | 2 |
| Webhooks (change push) | None | 3 |
| MCP server | None | 4 |
| Partner news | None. Starts after publisher agreements are signed | 5 |

<a id="choose"></a>

## Choose a delivery method

| Need | Use |
| --- | --- |
| Answer a user's question now | [`POST /search`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#op-searchFeed), or the MCP tool [`kculture_search`](https://ainews.vibequant.cc/LLMLab/docs/mcp/en.md#tool-kculture_search) |
| Keep your own search index | Load a snapshot, then follow [`GET /changes`](https://ainews.vibequant.cc/LLMLab/docs/api/en.md#sync) |
| Apply corrections and deletions fast | Receive [webhooks](https://ainews.vibequant.cc/LLMLab/docs/webhooks/en.md), and check with `GET /changes` that nothing is missing |

<a id="data"></a>

## The basic unit of data

The unit of verification is the **claim**, one sentence, and not the article. An article is an ordered set of claims, and a whole article is never labelled as fact-checked. All fields are listed under [data types](https://ainews.vibequant.cc/LLMLab/docs/data/en.md).

| `verification_status` | Meaning | Supplied by default |
| --- | --- | --- |
| `announced` | At least one official announcement or public record | Yes |
| `cross_checked` | At least two independent sources. Copies of one press release count once | Yes |
| `disputed` | The evidence conflicts | Only on request |

- Unconfirmed claims are never supplied.
- Whether a claim was corrected is separate from its status, and is shown by `corrected`.
- Korean is the canonical language. A translation belongs to one version of a claim.
- Treat an unknown status value like `disputed`.

<a id="changes"></a>

## Corrections, retractions and withdrawals

| What happened | Change type | What you do |
| --- | --- | --- |
| Wrong content was fixed | `claim.corrected` | Replace the stored copy and stop using the old text |
| Wording, translation or evidence changed | `claim.updated` | Refresh the copy |
| The evidence now conflicts | `claim.disputed` | Stop presenting it as fact |
| The content was wrong and has no replacement | `claim.retracted` | Stop using it (`stop_using`) |
| The right to supply it ended or was suspended | `claim.withdrawn` | Delete copies, caches and derived text (`delete_copies`) |

A retracted or withdrawn claim becomes a [`Tombstone`](https://ainews.vibequant.cc/LLMLab/docs/data/en.md#type-Tombstone) without the original text. A withdrawal also removes the text from the history, the change log and the snapshots.

<a id="rights"></a>

## Permitted uses

Every claim, article and partner document carries `rights`. An item without a valid rights record is not supplied.

- Search, and display in answers with attribution, are allowed. Model training needs a separate signed agreement.
- Resale and transfer to another LLM provider are not allowed.
- Show `attribution.source_name` and `attribution.source_url` when you use a claim in an answer.
- Do not put end users' personal data in queries.

The [data terms](https://ainews.vibequant.cc/terms/en) have the full conditions. They are also a draft, and a signed contract prevails.

<a id="plans"></a>

## Prices and included volume

Prices and volumes are those of the [partner page](https://ainews.vibequant.cc/LLMLab?lang=en).

Covers one consumer service, non-exclusive, with search and answer-display rights. Your tier never rises mid-term; it is reset at renewal using the prior 3-month average.

| Tier code | Monthly users | Monthly fee | Queries included / month | Per additional 1,000 queries |
| --- | --- | --- | --- | --- |
| `up_to_10m` | Up to 10M | USD 999.95 | 200K | USD 6 |
| `up_to_50m` | Up to 50M | USD 4,995 | 1.25M | USD 5 |
| `up_to_100m` | Up to 100M | USD 9,995 | 2.5M | USD 4.5 |
| `up_to_300m` | Up to 300M | USD 29,995 | 10M | USD 4 |
| `under_500m` | Under 500M | USD 49,995 | 20M | USD 3.5 |
| `global` | 500M or more, or Global | USD 99,995 | 50M | USD 3 |

- Up to 10% discount for 12-month prepayment. Cannot be combined with pilot fee credit. Prices exclude tax.
- Internal enterprise feeds start at USD 999.95 per month (includes 200,000 queries).
- If you limit use to one product or country, the tier is based on users in that scope. Model training rights are not included.

<a id="news-plans"></a>

### Partner news add-on

| Tier code | Monthly users | Partner news add-on / month | Documents included / month |
| --- | --- | --- | --- |
| `up_to_10m` | Up to 10M | USD 5,000 | 1M |
| `up_to_50m` | Up to 50M | USD 5,000 | 1M |
| `up_to_100m` | Up to 100M | USD 10,000 | 2M |
| `up_to_300m` | Up to 300M | USD 40,000 | 10M |
| `under_500m` | Under 500M | USD 70,000 | 20M |
| `global` | 500M or more, or Global | USD 150,000 | 50M |

- Beyond the included volume, USD 5 per 1,000 valid documents. Resends of the same document and correction notices are not counted.
- Partner news becomes available once publisher agreements are signed. The contract lists the publishers and permitted uses.
- If you already license a publisher directly, we quote without that publisher.

<a id="metering"></a>

### How usage is counted (proposed)

| Call | Counts as |
| --- | --- |
| A successful search or lookup, for each page and also with no results | 1 query |
| A partner document, the first time you receive that `document_id` in a month | 1 document |
| `304`, any error, tombstones | Not counted |
| Change log, snapshots, webhooks, account management, MCP tool listing | Not counted |

- The billing month is a calendar month in Korean time.
- Going over the included volume is billed and is not an error. You can ask for a cap, and calls then answer `VOLUME_CAP_REACHED`.
- You can download daily usage records and compare them with your own logs.

<a id="limits"></a>

## Request rate limits

These are **proposed values that are not on the partner page**, and pilot results may change them. They protect the service and are not a unit of sale.

| Tier code | Monthly users | Query calls per minute (proposed) |
| --- | --- | --- |
| `internal` | Internal enterprise feed | 60 |
| `up_to_10m` | Up to 10M | 60 |
| `up_to_50m` | Up to 50M | 300 |
| `up_to_100m` | Up to 100M | 600 |
| `up_to_300m` | Up to 300M | 2,400 |
| `under_500m` | Under 500M | 4,800 |
| `global` | 500M or more, or Global | 12,000 |

Sync calls are limited to 60 per minute and management calls to 30 per minute. Limits apply per customer, across API and MCP. Beyond them the answer is `429` with `Retry-After`.

<a id="auth"></a>

## Authentication and keys

Each customer gets its own keys. No keys are issued today.

- Send the key only in the `Authorization: Bearer <key>` header. A key in a URL is refused.
- Production keys start with `anh_live_` and test keys with `anh_test_`. Test keys return only fictional data and are never billed.
- A key is valid for at most 12 months, with up to 10 keys per environment.
- On rotation the old key keeps working for `overlap_seconds`, up to 7 days. After a leak, use 0 or revoke the key at once.

| Scope | Purpose |
| --- | --- |
| `feed:read` | Search, entities, claims and articles |
| `changes:read` | Change log |
| `snapshots:read` | Daily snapshots |
| `news:read` | Partner news, only with the add-on |
| `usage:read` | Account, usage and usage logs |
| `webhooks:manage` | Webhook endpoints, secrets, delivery log and redelivery |
| `keys:manage` | List, rotate and revoke API keys |

<a id="open"></a>

## To be decided before release

- Whether every price tier gets webhooks. The partner page names them only for the global agreement.
- Request rate limits and the counting rules
- The contract time for applying corrections and deletions. The proposal is 24 hours for corrections and 4 hours for withdrawals.
- The order of the MCP sign-in methods, and support for older MCP clients

---

- HTML: https://ainews.vibequant.cc/LLMLab/docs/en
- OpenAPI: https://ainews.vibequant.cc/LLMLab/docs/openapi.json
- MCP: https://ainews.vibequant.cc/LLMLab/docs/mcp-definitions.json

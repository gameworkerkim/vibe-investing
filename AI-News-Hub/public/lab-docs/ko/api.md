# API 명세

> **실데이터 키와 시험 키로 지금 호출할 수 있습니다.** 검색, 엔터티, 문장, 기사, 계정, 사용량, 키 주소가 제공 중입니다. 계약 고객의 anh_live_ 키는 게시된 검증 문장을 받고 요금 구간의 분당 제한과 월 포함량으로 집계되며, anh_test_ 시험 키는 가상 데이터를 받고 과금되지 않습니다. 변경 기록, 스냅샷, 웹훅, MCP는 단계 순서로 열리며 열리는 대로 여기에 표시합니다. 예시의 아티스트와 주소는 모두 가상입니다. 명세 버전 0.3.0, 2026년 12월 30일. API 모의 시험에서 보내 보기: https://ainews.vibequant.cc/LLMLab/sandbox

검증된 문장을 검색하고, 변경을 따라가고, 스냅샷과 사용량을 받는 REST API입니다.

<a id="basics"></a>

## 기본 규칙

기준 주소는 `https://ainews.vibequant.cc/api/v1`입니다. 조회·계정·키 주소는 계약 고객의 `anh_live_` 키와 `anh_test_` 시험 키로 지금 호출할 수 있고, 샘플 `GET /claims`는 키 없이 읽습니다. [API 모의 시험](https://ainews.vibequant.cc/LLMLab/sandbox)에서 브라우저로 보내 볼 수 있습니다.

- HTTPS와 JSON만 씁니다. 시각은 UTC이고 RFC 3339 형식입니다.
- 키는 `Authorization` 헤더로 보냅니다. 서버 간 호출 전용이라 브라우저에서 부를 수 없습니다(CORS 미지원).
- 모든 응답에 `X-Request-Id`가 있습니다. 문의하거나 사용 기록을 대조할 때 쓰십시오.
- 요청 본문은 최대 64 KB입니다.

아래는 출시 뒤의 검색 요청 모습입니다.

```http
POST /api/v1/search HTTP/1.1
Host: ainews.vibequant.cc
Authorization: Bearer <key>
Content-Type: application/json

{"query":"NOVALINE world tour number of cities","languages":["en"],"limit":1}
```

응답에는 관련도 점수와 [`Claim`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-Claim) 전체가 담깁니다. 전체 예시는 [`POST /search`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-searchFeed)에 있습니다.

<a id="endpoints"></a>

## 주소 목록

| 메서드와 경로 | 용도 | 필요 권한 | 사용량 집계 | 개발 단계 |
| --- | --- | --- | --- | --- |
| [`GET /claims`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-listSampleClaims) | 공개 샘플 문장 목록(현재 동작) | 인증 없음 | 세지 않음 | 현재 있음 |
| [`POST /search`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-searchFeed) | 답변 시점에 엔터티와 문장 검색 | `feed:read` | 조회 1건 | 1 · 제공 중 |
| [`GET /entities`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-listEntities) | 이름이나 별칭으로 엔터티 찾기 | `feed:read` | 조회 1건 | 1 · 제공 중 |
| [`GET /entities/{entity_id}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-getEntity) | 엔터티 하나 조회 | `feed:read` | 조회 1건 | 1 · 제공 중 |
| [`GET /entities/{entity_id}/claims`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-listEntityClaims) | 엔터티에 관한 현재 문장 목록 | `feed:read` | 조회 1건 | 1 · 제공 중 |
| [`GET /claims/{claim_id}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-getClaim) | 문장의 현재 버전 조회 | `feed:read` | 조회 1건 | 1 · 제공 중 |
| [`GET /claims/{claim_id}/versions`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-listClaimVersions) | 문장의 버전과 정정 이력 조회 | `feed:read` | 조회 1건 | 1 · 제공 중 |
| [`GET /articles/{article_id}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-getArticle) | AI-News-Hub 기사와 그 문장 조회 | `feed:read` | 조회 1건 | 1 · 제공 중 |
| [`GET /changes`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-listChanges) | 지정한 순번 이후의 변경 기록 읽기 | `changes:read` | 세지 않음 | 2 |
| [`GET /snapshots`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-listSnapshots) | 이용할 수 있는 일별 스냅샷 목록 | `snapshots:read` | 세지 않음 | 2 |
| [`GET /snapshots/{date}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-getSnapshot) | 스냅샷 목록 파일(manifest) 조회 | `snapshots:read` | 세지 않음 | 2 |
| [`GET /snapshots/{date}/files/{name}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-downloadSnapshotFile) | 스냅샷 파일 하나 내려받기 | `snapshots:read` | 세지 않음 | 2 |
| [`POST /news/search`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-searchPartnerNews) | 답변 시점에 제휴 뉴스 기사 검색 | `news:read` | 유효 문서마다 1건 | 5 |
| [`GET /news/documents/{document_id}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-getPartnerDocument) | 제휴 뉴스 문서 하나 조회 | `news:read` | 유효 문서마다 1건 | 5 |
| [`GET /webhooks`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-listWebhookEndpoints) | 웹훅 수신 주소 목록 | `webhooks:manage` | 세지 않음 | 3 |
| [`POST /webhooks`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-createWebhookEndpoint) | 웹훅 수신 주소 등록 | `webhooks:manage` | 세지 않음 | 3 |
| [`GET /webhooks/{endpoint_id}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-getWebhookEndpoint) | 웹훅 수신 주소 하나 조회 | `webhooks:manage` | 세지 않음 | 3 |
| [`PATCH /webhooks/{endpoint_id}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-updateWebhookEndpoint) | 수신 주소 변경, 일시 정지, 재개 | `webhooks:manage` | 세지 않음 | 3 |
| [`DELETE /webhooks/{endpoint_id}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-deleteWebhookEndpoint) | 수신 주소를 삭제하고 전송 중단 | `webhooks:manage` | 세지 않음 | 3 |
| [`POST /webhooks/{endpoint_id}/verify`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-verifyWebhookEndpoint) | 확인 요청을 지금 보내기 | `webhooks:manage` | 세지 않음 | 3 |
| [`POST /webhooks/{endpoint_id}/rotate-secret`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-rotateWebhookSecret) | 새 서명 비밀값 만들기 | `webhooks:manage` | 세지 않음 | 3 |
| [`POST /webhooks/{endpoint_id}/test`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-sendTestWebhook) | 확인된 수신 주소로 `endpoint.test` 이벤트 보내기 | `webhooks:manage` | 세지 않음 | 3 |
| [`GET /webhooks/{endpoint_id}/deliveries`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-listWebhookDeliveries) | 전송 기록 읽기 | `webhooks:manage` | 세지 않음 | 3 |
| [`POST /webhooks/{endpoint_id}/redeliver`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-redeliverWebhooks) | 메시지 다시 보내기 | `webhooks:manage` | 세지 않음 | 3 |
| [`GET /account`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-getAccount) | 호출한 키의 요금 구간, 권한, 포함량, 제한 조회 | `usage:read` | 세지 않음 | 1 · 제공 중 |
| [`GET /usage`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-getUsage) | 청구 월의 사용량 조회 | `usage:read` | 세지 않음 | 1 · 제공 중 |
| [`GET /usage/logs/{date}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-downloadUsageLog) | 한국 날짜 하루의 요청 기록 내려받기 | `usage:read` | 세지 않음 | 1 · 제공 중 |
| [`GET /keys`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-listKeys) | 비밀값을 뺀 API 키 목록 | `keys:manage` | 세지 않음 | 1 · 제공 중 |
| [`POST /keys/{key_id}/rotate`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-rotateKey) | 교체용 키 발급 | `keys:manage` | 세지 않음 | 1 · 제공 중 |
| [`DELETE /keys/{key_id}`](https://ainews.vibequant.cc/LLMLab/docs/api.md#op-revokeKey) | 키 즉시 폐기 | `keys:manage` | 세지 않음 | 1 · 제공 중 |

개발 단계의 뜻은 [개요](https://ainews.vibequant.cc/LLMLab/docs.md#status)에 있습니다.

<a id="pagination"></a>

## 목록 나누어 읽기

목록 응답에는 `has_more`와 `next_cursor`가 있습니다. 다음 페이지를 받으려면 `next_cursor` 값을 그대로 `cursor`에 넣고 같은 조건으로 호출하십시오. 이 값은 24시간 동안 유효합니다. 변경 기록은 오래 저장해 두고 쓰는 값이라 `cursor` 대신 순번(`sequence`)을 씁니다.

<a id="sync"></a>

## 변경 따라가기

`GET /changes`가 모든 변경의 기준 기록입니다. 웹훅과 MCP도 같은 기록을 보여 줍니다.

1. 최신 스냅샷을 불러오고 `resume_after`를 저장합니다.
2. `GET /changes?after=<position>`을 호출합니다.
3. 받은 변경을 적용하고 `next_after`를 저장합니다. 두 작업은 한 트랜잭션으로 처리합니다.
4. `has_more`가 true이면 바로 다시 호출하고, 아니면 60초쯤 기다립니다.

- `sequence`는 항상 커지고 되풀이되지 않습니다. 계약 범위의 변경만 보이므로 **번호가 건너뛰는 것은 정상**입니다.
- 객체마다 지금까지 받은 가장 높은 `version`만 유지하고 더 낮은 버전은 무시하십시오.
- 기록은 90일 동안 읽을 수 있습니다(제안값). 더 오래된 위치를 요청하면 `POSITION_EXPIRED`로 응답하며, 이때는 스냅샷을 다시 불러오십시오.
- 계약의 상품이나 국가가 바뀌면 스냅샷을 새로 불러오십시오.

<a id="snapshot"></a>

## 일별 스냅샷

한국 날짜마다 전체 스냅샷을 1개 만듭니다. 서비스 시간이 끝나는 21시(한국 시각) 이후에 만들며, 현재 엔터티, 기사, 문장이 들어 있습니다. 제휴 뉴스는 포함하지 않습니다.

- 한 줄에 JSON 객체 하나를 담은 gzip 파일 3개와 목록 파일로 이루어집니다. 목록 파일에는 크기, 건수, SHA-256 해시, `resume_after`가 있습니다.
- 근거가 충돌하는 문장도 `disputed` 상태로 들어 있습니다.
- 최근 7개를 보관합니다. 공급을 중단한 항목이 생기면 이전 스냅샷을 지우고, 최신 스냅샷을 더 높은 `revision`으로 다시 만듭니다.
- 공유할 수 있는 내려받기 링크는 없습니다. 파일도 키를 확인한 뒤 전송합니다.

<a id="idempotency"></a>

## 같은 요청이 두 번 처리되지 않게 하기

무언가를 새로 만드는 호출에는 `Idempotency-Key`가 필요합니다. 서버는 결과를 24시간 동안 기억합니다.

| 상황 | 결과 |
| --- | --- |
| 같은 키, 같은 요청 | 저장된 결과와 `Idempotency-Replayed: true`. 비밀값은 저장하지 않으므로 `null` |
| 같은 키, 다른 요청 | `422`와 `IDEMPOTENCY_KEY_REUSED` |
| 첫 요청이 아직 처리 중 | `409`와 `IDEMPOTENCY_IN_PROGRESS` |

비밀값이 담긴 응답을 놓쳤다면 새 `Idempotency-Key`로 다시 교체하십시오.

<a id="errors"></a>

## 오류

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

| 상태 코드 | 코드 | 클라이언트가 할 일 |
| --- | --- | --- |
| `400` | `INVALID_PARAMETER` | `details`에 표시된 필드를 고칩니다. |
| `400` | `INVALID_CURSOR` | 첫 페이지부터 다시 읽습니다. |
| `401` | `UNAUTHORIZED` | 키를 확인합니다. |
| `403` | `INSUFFICIENT_SCOPE` | 필요한 권한이 있는 키를 씁니다. |
| `403` | `PRODUCT_NOT_INCLUDED` | 계약에 포함된 상품을 확인합니다. |
| `403` | `ADDRESS_NOT_ALLOWED` | 키에 등록한 주소에서 호출합니다. |
| `403` | `ACCOUNT_SUSPENDED` | 계약 담당자에게 문의합니다. |
| `403` | `VOLUME_CAP_REACHED` | 고객이 정한 월 상한에 도달했습니다. 상한을 올리거나 다음 달을 기다립니다. |
| `404` | `NOT_FOUND` | ID를 확인합니다. 계약 범위 밖의 객체도 이 코드로 응답합니다. |
| `409` | `INVALID_STATE` | 객체의 현재 상태를 읽고 다시 판단합니다. |
| `409` | `IDEMPOTENCY_IN_PROGRESS` | 잠시 뒤 같은 키로 다시 보냅니다. |
| `410` | `OBJECT_GONE` | 삭제 표시의 `required_action`을 따릅니다. |
| `410` | `POSITION_EXPIRED` | 스냅샷을 다시 불러옵니다. |
| `422` | `IDEMPOTENCY_KEY_REUSED` | 다른 요청에는 새 키를 씁니다. |
| `422` | `WEBHOOK_URL_REJECTED` | 주소 규칙에 맞는 URL을 씁니다. |
| `422` | `WEBHOOK_VERIFICATION_FAILED` | 수신 서버의 확인 응답을 점검합니다. |
| `429` | `RATE_LIMITED` | `Retry-After`만큼 기다립니다. |
| `500` | `INTERNAL` | `retryable`이 true이면 간격을 늘려 가며 다시 시도합니다. |
| `503` | `UNAVAILABLE` | 간격을 늘려 가며 다시 시도합니다. |

오류 응답은 과금하지 않습니다. `message`는 영어이며 바뀔 수 있으므로 `code`로 구분하십시오.

<a id="versioning"></a>

## 버전과 변경

- 주 버전은 경로의 `/api/v1`에 있습니다. 같은 버전 안에서 필드, 값, 주소, 이벤트 유형이 추가될 수 있으므로 모르는 것은 무시하십시오.
- 기존 항목을 없애거나 뜻을 바꾸려면 `/api/v2`를 새로 만듭니다. 이전 버전은 최소 12개월 유지하고 `Deprecation`과 `Sunset` 헤더로 알립니다.

<a id="existing"></a>

## 지금 있는 샘플 주소

현재 파트너 페이지가 인증 없이 읽는 샘플입니다.

<a id="op-listSampleClaims"></a>

### `GET /claims`

**공개 샘플 문장 목록(현재 동작)**

지금도 인증 없이 응답하며 배열만 돌려줍니다. 랩 계약 밖의 주소입니다. 파트너 페이지는 이제 같은 데이터를 `/api/public/sample-claims`에서 읽고, 이 주소는 2027년 12월 31일까지 `Deprecation`·`Sunset` 헤더와 함께 계속 응답합니다. 새 클라이언트는 여기에 의존하면 안 됩니다.

- 필요 권한: 인증 없음
- 사용량 집계: 세지 않음
- 개발 단계: 현재 있음

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | JSON 배열. 2026년 12월 30일(한국 시각)에 확인했을 때는 비어 있었습니다. | [`LegacyClaim[]`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-LegacyClaim) |
| `500` | 현재 쓰는 오류 형식. 메시지는 한국어입니다. | [`LegacyErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-LegacyErrorResponse) |

**응답 예시**

```json
[]
```

<a id="feed"></a>

## 피드 조회

K-컬처 검증 피드의 엔터티, 문장, 기사입니다.

<a id="op-searchFeed"></a>

### `POST /search`

**답변 시점에 엔터티와 문장 검색**

성공한 호출 1회가 과금 조회 1건입니다. 검색어가 URL 로그에 남지 않도록 본문으로 보냅니다. 최종 이용자의 개인정보를 넣지 마십시오. `include_disputed`를 true로 지정하지 않으면 근거가 충돌하는 문장은 빠집니다.

- 필요 권한: `feed:read`
- 사용량 집계: 조회 1건
- 개발 단계: 1 · 제공 중

#### 요청 본문

[`SearchRequest`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-SearchRequest)

**요청 예시**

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

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 순위가 매겨진 결과. `data`가 빈 배열이면 피드에 근거가 있는 답이 없다는 뜻입니다. | [`SearchResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-SearchResponse) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `503` | 일시적인 장애입니다. 간격을 늘려 가며 다시 시도하십시오. 과금하지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**이름이나 별칭으로 엔터티 찾기**

성공한 호출 1회가 과금 조회 1건입니다. 페이지마다 별도 호출로 셉니다.

- 필요 권한: `feed:read`
- 사용량 집계: 조회 1건
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `q` | 쿼리 | `string` ≤ 100 | 예 | 지원 언어로 쓴 이름이나 별칭. NFC로 정규화한 뒤 비교합니다. 예: `노바라인` |
| `type` | 쿼리 | [`EntityType`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-EntityType) | 아니요 |  |
| `cursor` | 쿼리 | `string` ≤ 512 | 아니요 | 이전 페이지에서 받은 `next_cursor` 값 그대로. 같은 조건으로 24시간 동안 유효합니다. |
| `limit` | 쿼리 | `integer` 1–100 | 아니요 | 기본값 `20` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 일치하는 엔터티. 가장 잘 맞는 것부터 나옵니다. | [`EntityList`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-EntityList) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**엔터티 하나 조회**

- 필요 권한: `feed:read`
- 사용량 집계: 조회 1건
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `entity_id` | 경로 | `string` | 예 | 예: `ent_88` |
| `If-None-Match` | 헤더 | `string` | 아니요 | 이전 응답의 ETag. 304 응답은 과금하지 않습니다. |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 해당 엔터티. 병합된 엔터티는 `state`가 `merged`이고 대체 엔터티를 알려 줍니다. | [`Entity`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-Entity) |
| `304` | 객체가 보낸 ETag와 같습니다. 과금하지 않습니다. | — |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**엔터티에 관한 현재 문장 목록**

- 필요 권한: `feed:read`
- 사용량 집계: 조회 1건
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `entity_id` | 경로 | `string` | 예 | 예: `ent_88` |
| `attribute` | 쿼리 | `string` ≤ 80 | 아니요 | `fact.attribute`와 정확히 일치해야 합니다. 예: `tour.city_count` |
| `include_disputed` | 쿼리 | `boolean` | 아니요 | `verification_status`가 `disputed`인 문장도 함께 돌려줍니다. 기본값 `false` |
| `cursor` | 쿼리 | `string` ≤ 512 | 아니요 | 이전 페이지에서 받은 `next_cursor` 값 그대로. 같은 조건으로 24시간 동안 유효합니다. |
| `limit` | 쿼리 | `integer` 1–100 | 아니요 | 기본값 `20` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 문장 목록. 최근에 확인한 것부터 나옵니다. | [`ClaimList`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ClaimList) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**문장의 현재 버전 조회**

검증 상태와 관계없이 문장을 돌려주며, `disputed`도 포함합니다. 철회했거나 공급을 중단한 문장은 410과 삭제 표시(tombstone)를 돌려줍니다.

- 필요 권한: `feed:read`
- 사용량 집계: 조회 1건
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `claim_id` | 경로 | `string` | 예 | 예: `clm_501` |
| `If-None-Match` | 헤더 | `string` | 아니요 | 이전 응답의 ETag. 304 응답은 과금하지 않습니다. |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 현재 문장. | [`Claim`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-Claim) |
| `304` | 객체가 보낸 ETag와 같습니다. 과금하지 않습니다. | — |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `410` | 객체를 철회했거나 공급을 중단했습니다. `tombstone.required_action`을 따르십시오. | [`GoneResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-GoneResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**문장의 버전과 정정 이력 조회**

최신 버전부터 나옵니다. 권리나 삭제 요청 때문에 지운 텍스트는 null입니다.

- 필요 권한: `feed:read`
- 사용량 집계: 조회 1건
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `claim_id` | 경로 | `string` | 예 | 예: `clm_501` |
| `cursor` | 쿼리 | `string` ≤ 512 | 아니요 | 이전 페이지에서 받은 `next_cursor` 값 그대로. 같은 조건으로 24시간 동안 유효합니다. |
| `limit` | 쿼리 | `integer` 1–100 | 아니요 | 기본값 `20` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 버전 이력. | [`ClaimVersionList`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ClaimVersionList) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**AI-News-Hub 기사와 그 문장 조회**

기사에는 검증 상태를 붙이지 않습니다. 상태는 문장마다 따로 있습니다. 기사 본문은 문장을 순서대로 나열한 목록입니다.

- 필요 권한: `feed:read`
- 사용량 집계: 조회 1건
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `article_id` | 경로 | `string` | 예 | 예: `art_120` |
| `If-None-Match` | 헤더 | `string` | 아니요 | 이전 응답의 ETag. 304 응답은 과금하지 않습니다. |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 현재 기사. | [`Article`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-Article) |
| `304` | 객체가 보낸 ETag와 같습니다. 과금하지 않습니다. | — |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `410` | 객체를 철회했거나 공급을 중단했습니다. `tombstone.required_action`을 따르십시오. | [`GoneResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-GoneResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

## 동기화

변경 기록과 일별 스냅샷입니다.

<a id="op-listChanges"></a>

### `GET /changes`

**지정한 순번 이후의 변경 기록 읽기**

고객에게 보이는 모든 변경의 기준 기록입니다. 과금하지 않습니다. `next_after`를 저장했다가 다음 호출의 `after`로 보내십시오. 지금 이후의 변경만 필요하면 `after`를 생략해 데이터 없이 현재 위치만 받으십시오.

- 필요 권한: `changes:read`
- 사용량 집계: 세지 않음
- 개발 단계: 2

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `after` | 쿼리 | `integer` | 아니요 | 이 값보다 순번이 큰 변경을 돌려줍니다. 직전 응답의 `next_after`, 스냅샷 목록 파일의 `resume_after`, 웹훅의 `sequence` 중 하나를 씁니다. 예: `4180` |
| `types` | 쿼리 | [`ChangeType[]`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ChangeType) | 아니요 | 쉼표로 구분한 변경 유형. 걸러진 변경이 있어도 위치는 그만큼 앞으로 나아갑니다. 예: `claim.corrected,claim.retracted` |
| `limit` | 쿼리 | `integer` 1–500 | 아니요 | 기본값 `100` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 순번이 작은 것부터 나열한 변경. | [`ChangeList`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ChangeList) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `410` | 요청한 위치가 보관 중인 기록보다 오래됐습니다. 스냅샷을 불러온 뒤 그 `resume_after`부터 이어 가십시오. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**이용할 수 있는 일별 스냅샷 목록**

- 필요 권한: `snapshots:read`
- 사용량 집계: 세지 않음
- 개발 단계: 2

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 스냅샷 목록 파일. 최신 것부터 나오며, 한국 날짜마다 최대 1개입니다. | [`SnapshotList`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-SnapshotList) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**스냅샷 목록 파일(manifest) 조회**

- 필요 권한: `snapshots:read`
- 사용량 집계: 세지 않음
- 개발 단계: 2

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `date` | 경로 | `string` (date) | 예 | 한국 시각 기준 날짜. 예: `2026-12-29` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 파일 해시와 이어받을 순번이 담긴 목록 파일. | [`SnapshotManifest`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-SnapshotManifest) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**스냅샷 파일 하나 내려받기**

다른 호출과 똑같이 키를 확인한 뒤 API로 전송합니다. 공유할 수 있는 내려받기 링크는 없습니다.

- 필요 권한: `snapshots:read`
- 사용량 집계: 세지 않음
- 개발 단계: 2

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `date` | 경로 | `string` (date) | 예 | 한국 시각 기준 날짜. 예: `2026-12-29` |
| `name` | 경로 | `"entities.ndjson.gz"`, `"articles.ndjson.gz"`, `"claims.ndjson.gz"` | 예 |  |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | Gzip 파일. 한 줄이 Entity, ArticleRef, Claim 객체 하나입니다. | `application/gzip` |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

<a id="news"></a>

## 제휴 뉴스

뉴스 그라운딩 추가 상품입니다. 언론사 계약이 확정된 뒤에만 엽니다.

<a id="op-searchPartnerNews"></a>

### `POST /news/search`

**답변 시점에 제휴 뉴스 기사 검색**

제휴 뉴스를 추가한 계약에서만, 언론사 계약이 확정된 뒤 쓸 수 있습니다. 조회 수가 아니라 유효 문서 수로 과금합니다.

- 필요 권한: `news:read`
- 사용량 집계: 유효 문서마다 1건
- 개발 단계: 5

#### 요청 본문

[`NewsSearchRequest`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-NewsSearchRequest)

**요청 예시**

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

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 순위가 매겨진 문서. | [`NewsSearchResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-NewsSearchResponse) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `503` | 일시적인 장애입니다. 간격을 늘려 가며 다시 시도하십시오. 과금하지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**제휴 뉴스 문서 하나 조회**

- 필요 권한: `news:read`
- 사용량 집계: 유효 문서마다 1건
- 개발 단계: 5

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `document_id` | 경로 | `string` | 예 | 예: `doc_77` |
| `If-None-Match` | 헤더 | `string` | 아니요 | 이전 응답의 ETag. 304 응답은 과금하지 않습니다. |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 현재 문서. | [`NewsDocument`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-NewsDocument) |
| `304` | 객체가 보낸 ETag와 같습니다. 과금하지 않습니다. | — |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `410` | 객체를 철회했거나 공급을 중단했습니다. `tombstone.required_action`을 따르십시오. | [`GoneResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-GoneResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

## 웹훅 관리

수신 주소 등록, 확인, 전송 기록, 재전송입니다.

<a id="op-listWebhookEndpoints"></a>

### `GET /webhooks`

**웹훅 수신 주소 목록**

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 비밀값을 뺀 수신 주소 목록. | [`WebhookEndpointList`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-WebhookEndpointList) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**웹훅 수신 주소 등록**

처음 상태는 `pending_verification`이며, 확인을 통과하기 전에는 이벤트를 보내지 않습니다. 서명 비밀값은 이 응답에서만 보여 줍니다.

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | 헤더 | `string` ≤ 128 | 예 | 작업마다 새로 만드는 고유 값. 24시간 보관합니다. 예: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 요청 본문

[`WebhookEndpointCreate`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-WebhookEndpointCreate)

**요청 예시**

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

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `201` | 등록됨. | [`WebhookEndpointWithSecret`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-WebhookEndpointWithSecret) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `409` | 객체가 이 작업을 할 수 없는 상태이거나, 같은 Idempotency-Key를 쓴 요청이 아직 처리 중입니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `422` | 요청 형식은 맞지만 받아들일 수 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**웹훅 수신 주소 하나 조회**

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 비밀값을 뺀 수신 주소. | [`WebhookEndpoint`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-WebhookEndpoint) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**수신 주소 변경, 일시 정지, 재개**

`url`을 바꾸면 새 주소가 확인을 통과할 때까지 `pending_verification`으로 돌아갑니다.

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 요청 본문

[`WebhookEndpointUpdate`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-WebhookEndpointUpdate)

**요청 예시**

```json
{
  "status": "paused"
}
```

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 변경된 수신 주소. | [`WebhookEndpoint`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-WebhookEndpoint) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `409` | 객체가 이 작업을 할 수 없는 상태이거나, 같은 Idempotency-Key를 쓴 요청이 아직 처리 중입니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `422` | 요청 형식은 맞지만 받아들일 수 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**수신 주소를 삭제하고 전송 중단**

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `204` | 삭제됨. | — |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

<a id="op-verifyWebhookEndpoint"></a>

### `POST /webhooks/{endpoint_id}/verify`

**확인 요청을 지금 보내기**

서명한 확인 요청을 1회 보내고, 새 상태가 담긴 수신 주소를 돌려줍니다. 확인에 실패하면 422입니다.

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 경로 | `string` | 예 | 예: `whe_9` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 확인됨. 수신 주소가 활성 상태입니다. | [`WebhookEndpoint`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-WebhookEndpoint) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `422` | 요청 형식은 맞지만 받아들일 수 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**새 서명 비밀값 만들기**

이전 비밀값이 만료될 때까지 두 비밀값으로 모두 서명합니다.

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 경로 | `string` | 예 | 예: `whe_9` |
| `Idempotency-Key` | 헤더 | `string` ≤ 128 | 예 | 작업마다 새로 만드는 고유 값. 24시간 보관합니다. 예: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 요청 본문

[`WebhookSecretRotate`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-WebhookSecretRotate)

**요청 예시**

```json
{
  "overlap_seconds": 86400
}
```

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 새 비밀값. 한 번만 보여 줍니다. | [`WebhookSecret`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-WebhookSecret) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `409` | 객체가 이 작업을 할 수 없는 상태이거나, 같은 Idempotency-Key를 쓴 요청이 아직 처리 중입니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `422` | 요청 형식은 맞지만 받아들일 수 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**확인된 수신 주소로 `endpoint.test` 이벤트 보내기**

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 경로 | `string` | 예 | 예: `whe_9` |
| `Idempotency-Key` | 헤더 | `string` ≤ 128 | 예 | 작업마다 새로 만드는 고유 값. 24시간 보관합니다. 예: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `202` | 대기열에 넣었습니다. 결과는 전송 기록에서 확인하십시오. | [`QueuedDeliveries`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-QueuedDeliveries) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `409` | 객체가 이 작업을 할 수 없는 상태이거나, 같은 Idempotency-Key를 쓴 요청이 아직 처리 중입니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `422` | 요청 형식은 맞지만 받아들일 수 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

```json
{
  "object": "queued_deliveries",
  "queued": 1,
  "skipped": 0
}
```

<a id="op-listWebhookDeliveries"></a>

### `GET /webhooks/{endpoint_id}/deliveries`

**전송 기록 읽기**

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 경로 | `string` | 예 | 예: `whe_9` |
| `status` | 쿼리 | [`DeliveryStatus`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-DeliveryStatus) | 아니요 |  |
| `cursor` | 쿼리 | `string` ≤ 512 | 아니요 | 이전 페이지에서 받은 `next_cursor` 값 그대로. 같은 조건으로 24시간 동안 유효합니다. |
| `limit` | 쿼리 | `integer` 1–100 | 아니요 | 기본값 `20` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 메시지 목록. 최신 것부터 나옵니다. 수신 서버의 응답 본문은 저장하지도 돌려주지도 않습니다. | [`DeliveryList`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-DeliveryList) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**메시지 다시 보내기**

원래 `webhook-id`는 그대로 두고 시각과 서명만 새로 붙여 다시 보냅니다. 내용의 공급이 중단된 메시지는 건너뜁니다.

- 필요 권한: `webhooks:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 3

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 경로 | `string` | 예 | 예: `whe_9` |
| `Idempotency-Key` | 헤더 | `string` ≤ 128 | 예 | 작업마다 새로 만드는 고유 값. 24시간 보관합니다. 예: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 요청 본문

[`RedeliverRequest`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-RedeliverRequest)

**요청 예시**

```json
{
  "message_ids": [
    "msg_01EXAMPLE0000000000000001"
  ]
}
```

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `202` | 대기열에 넣었습니다. | [`QueuedDeliveries`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-QueuedDeliveries) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `409` | 객체가 이 작업을 할 수 없는 상태이거나, 같은 Idempotency-Key를 쓴 요청이 아직 처리 중입니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `422` | 요청 형식은 맞지만 받아들일 수 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

```json
{
  "object": "queued_deliveries",
  "queued": 6,
  "skipped": 1
}
```

<a id="account"></a>

## 계약, 사용량, 키

요금 구간, 사용량, API 키입니다.

<a id="op-getAccount"></a>

### `GET /account`

**호출한 키의 요금 구간, 권한, 포함량, 제한 조회**

- 필요 권한: `usage:read`
- 사용량 집계: 세지 않음
- 개발 단계: 1 · 제공 중

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 서버가 실제로 적용하는 계약 내용. | [`Account`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-Account) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**청구 월의 사용량 조회**

- 필요 권한: `usage:read`
- 사용량 집계: 세지 않음
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `month` | 쿼리 | `string` | 예 | 한국 시각 기준 청구 월. YYYY-MM 형식입니다. 예: `2026-12` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 일별 합계. 집계가 실제 트래픽보다 늦을 수 있으며, 어디까지 반영했는지는 `complete_until`에 나옵니다. | [`Usage`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-Usage) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**한국 날짜 하루의 요청 기록 내려받기**

파트너 페이지에 적힌 월별 대조에 씁니다. 한 줄이 UsageEvent 하나입니다. 검색어는 기록하지 않습니다.

- 필요 권한: `usage:read`
- 사용량 집계: 세지 않음
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `date` | 경로 | `string` (date) | 예 | 예: `2026-12-28` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 한 줄에 UsageEvent JSON 객체 하나가 담긴 gzip 파일. | `application/gzip` |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

<a id="op-listKeys"></a>

### `GET /keys`

**비밀값을 뺀 API 키 목록**

- 필요 권한: `keys:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 1 · 제공 중

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `200` | 같은 환경에 있는 이 고객의 키. | [`ApiKeyList`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ApiKeyList) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**교체용 키 발급**

새 키는 이전 키와 권한, 환경, 주소 규칙이 같아서 교체로 권한이 늘어나지 않습니다. 첫 키 발급과 권한 변경은 이 API가 아니라 AI-News-Hub 관리자가 처리합니다.

- 필요 권한: `keys:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `key_id` | 경로 | `string` | 예 | 예: `key_31` |
| `Idempotency-Key` | 헤더 | `string` ≤ 128 | 예 | 작업마다 새로 만드는 고유 값. 24시간 보관합니다. 예: `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 요청 본문

[`KeyRotate`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-KeyRotate)

**요청 예시**

```json
{
  "overlap_seconds": 604800
}
```

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `201` | 새 키. 비밀값은 한 번만 보여 줍니다. | [`ApiKeyWithSecret`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ApiKeyWithSecret) |
| `400` | 요청 형식이 잘못됐거나 유효하지 않은 매개변수가 있습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `409` | 객체가 이 작업을 할 수 없는 상태이거나, 같은 Idempotency-Key를 쓴 요청이 아직 처리 중입니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `422` | 요청 형식은 맞지만 받아들일 수 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

**응답 예시**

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

**키 즉시 폐기**

- 필요 권한: `keys:manage`
- 사용량 집계: 세지 않음
- 개발 단계: 1 · 제공 중

#### 매개변수

| 이름 | 위치 | 형식 | 필수 | 설명 |
| --- | --- | --- | --- | --- |
| `key_id` | 경로 | `string` | 예 | 예: `key_31` |

#### 응답

| 상태 코드 | 의미 | 본문 |
| --- | --- | --- |
| `204` | 폐기됨. 키가 자기 자신을 폐기할 수도 있습니다. | — |
| `401` | 키가 없거나, 등록되지 않았거나, 만료됐거나, 폐기됐습니다. 어느 경우인지는 알려 주지 않습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `403` | 키에 필요한 권한이 없거나 계약에 해당 상품이 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `404` | 이 고객이 볼 수 있는 해당 객체가 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |
| `429` | 짧은 시간에 요청이 너무 많습니다. 과금하지 않습니다. 월 사용량 때문에 이 응답이 나오는 일은 없습니다. | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-ErrorResponse) |

---

- HTML: https://ainews.vibequant.cc/LLMLab/docs/api
- OpenAPI: https://ainews.vibequant.cc/LLMLab/docs/openapi.json
- MCP: https://ainews.vibequant.cc/LLMLab/docs/mcp-definitions.json

title: API 명세
description: 검증된 문장을 검색하고, 변경을 따라가고, 스냅샷과 사용량을 받는 REST API입니다.
nav: API
---
## 기본 규칙 {#basics}

기준 주소는 `https://ainews.vibequant.cc/api/v1`입니다. 조회·계정·키 주소는 계약 고객의 `anh_live_` 키와 `anh_test_` 시험 키로 지금 호출할 수 있고, 샘플 `GET /claims`는 키 없이 읽습니다. [API 모의 시험](page:sandbox)에서 브라우저로 보내 볼 수 있습니다.

- HTTPS와 JSON만 씁니다. 시각은 UTC이고 RFC 3339 형식입니다.
- 키는 `Authorization` 헤더로 보냅니다. 서버 간 호출 전용이라 브라우저에서 부를 수 없습니다(CORS 미지원).
- 모든 응답에 `X-Request-Id`가 있습니다. 문의하거나 사용 기록을 대조할 때 쓰십시오.
- 요청 본문은 최대 64 KB입니다.

아래는 출시 뒤의 검색 요청 모습입니다.

{{code:README.md:http}}

응답에는 관련도 점수와 [`Claim`](doc:data#type-Claim) 전체가 담깁니다. 전체 예시는 [`POST /search`](doc:api#op-searchFeed)에 있습니다.

## 주소 목록 {#endpoints}

{{endpoints}}

개발 단계의 뜻은 [개요](doc:overview#status)에 있습니다.

## 목록 나누어 읽기 {#pagination}

목록 응답에는 `has_more`와 `next_cursor`가 있습니다. 다음 페이지를 받으려면 `next_cursor` 값을 그대로 `cursor`에 넣고 같은 조건으로 호출하십시오. 이 값은 24시간 동안 유효합니다. 변경 기록은 오래 저장해 두고 쓰는 값이라 `cursor` 대신 순번(`sequence`)을 씁니다.

## 변경 따라가기 {#sync}

`GET /changes`가 모든 변경의 기준 기록입니다. 웹훅과 MCP도 같은 기록을 보여 줍니다.

1. 최신 스냅샷을 불러오고 `resume_after`를 저장합니다.
2. `GET /changes?after=<position>`을 호출합니다.
3. 받은 변경을 적용하고 `next_after`를 저장합니다. 두 작업은 한 트랜잭션으로 처리합니다.
4. `has_more`가 true이면 바로 다시 호출하고, 아니면 60초쯤 기다립니다.

- `sequence`는 항상 커지고 되풀이되지 않습니다. 계약 범위의 변경만 보이므로 **번호가 건너뛰는 것은 정상**입니다.
- 객체마다 지금까지 받은 가장 높은 `version`만 유지하고 더 낮은 버전은 무시하십시오.
- 기록은 90일 동안 읽을 수 있습니다(제안값). 더 오래된 위치를 요청하면 `POSITION_EXPIRED`로 응답하며, 이때는 스냅샷을 다시 불러오십시오.
- 계약의 상품이나 국가가 바뀌면 스냅샷을 새로 불러오십시오.

## 일별 스냅샷 {#snapshot}

한국 날짜마다 전체 스냅샷을 1개 만듭니다. 서비스 시간이 끝나는 21시(한국 시각) 이후에 만들며, 현재 엔터티, 기사, 문장이 들어 있습니다. 제휴 뉴스는 포함하지 않습니다.

- 한 줄에 JSON 객체 하나를 담은 gzip 파일 3개와 목록 파일로 이루어집니다. 목록 파일에는 크기, 건수, SHA-256 해시, `resume_after`가 있습니다.
- 근거가 충돌하는 문장도 `disputed` 상태로 들어 있습니다.
- 최근 7개를 보관합니다. 공급을 중단한 항목이 생기면 이전 스냅샷을 지우고, 최신 스냅샷을 더 높은 `revision`으로 다시 만듭니다.
- 공유할 수 있는 내려받기 링크는 없습니다. 파일도 키를 확인한 뒤 전송합니다.

## 같은 요청이 두 번 처리되지 않게 하기 {#idempotency}

무언가를 새로 만드는 호출에는 `Idempotency-Key`가 필요합니다. 서버는 결과를 24시간 동안 기억합니다.

| 상황 | 결과 |
|---|---|
| 같은 키, 같은 요청 | 저장된 결과와 `Idempotency-Replayed: true`. 비밀값은 저장하지 않으므로 `null` |
| 같은 키, 다른 요청 | `422`와 `IDEMPOTENCY_KEY_REUSED` |
| 첫 요청이 아직 처리 중 | `409`와 `IDEMPOTENCY_IN_PROGRESS` |

비밀값이 담긴 응답을 놓쳤다면 새 `Idempotency-Key`로 다시 교체하십시오.

## 오류 {#errors}

{{code:README.md:json}}

{{errors}}

오류 응답은 과금하지 않습니다. `message`는 영어이며 바뀔 수 있으므로 `code`로 구분하십시오.

## 버전과 변경 {#versioning}

- 주 버전은 경로의 `/api/v1`에 있습니다. 같은 버전 안에서 필드, 값, 주소, 이벤트 유형이 추가될 수 있으므로 모르는 것은 무시하십시오.
- 기존 항목을 없애거나 뜻을 바꾸려면 `/api/v2`를 새로 만듭니다. 이전 버전은 최소 12개월 유지하고 `Deprecation`과 `Sunset` 헤더로 알립니다.

{{operations}}

# 웹훅 명세

> **실데이터 키와 시험 키로 지금 호출할 수 있습니다.** 검색, 엔터티, 문장, 기사, 계정, 사용량, 키 주소가 제공 중입니다. 계약 고객의 anh_live_ 키는 게시된 검증 문장을 받고 요금 구간의 분당 제한과 월 포함량으로 집계되며, anh_test_ 시험 키는 가상 데이터를 받고 과금되지 않습니다. 변경 기록, 스냅샷, 웹훅, MCP는 단계 순서로 열리며 열리는 대로 여기에 표시합니다. 예시의 아티스트와 주소는 모두 가상입니다. 명세 버전 0.3.0, 2026년 12월 30일. API 모의 시험에서 보내 보기: https://ainews.vibequant.cc/LLMLab/sandbox

정정과 공급 중단을 고객 서버로 바로 알리는 웹훅의 이벤트, 서명 확인, 재전송 규칙입니다.

<a id="role"></a>

## 역할

웹훅은 [변경 기록](https://ainews.vibequant.cc/LLMLab/docs/api.md#sync)에 새 항목이 생기면 고객 서버로 알려 줍니다. 형식은 [Standard Webhooks 1.0.0](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md)을 따르므로 기존 라이브러리로 서명을 확인할 수 있습니다. 빠진 메시지가 있을 수 있으니 기준 기록은 항상 `GET /changes`입니다.

<a id="events"></a>

## 이벤트

| 이벤트 | 보내는 때 |
| --- | --- |
| `claim.created` | 새 문장을 공개했습니다. |
| `claim.updated` | 표현, 번역, 근거, 부가 정보가 바뀌었습니다. |
| `claim.corrected` | 틀린 텍스트나 값을 바로잡았습니다. |
| `claim.disputed` | 근거가 서로 충돌합니다. 사실로 제시하지 마십시오. |
| `claim.retracted` | 내용이 틀렸고 대체할 문장이 없습니다. 사용을 멈추십시오. |
| `claim.withdrawn` | 공급할 권리가 끝났거나 중지됐습니다. **사본을 삭제하십시오.** |
| `article.published` | 새 기사를 공개했습니다. |
| `article.updated` | 기사 정보가 바뀌었습니다. |
| `article.corrected` | 기사에 정정한 내용이 있습니다. |
| `article.retracted` | 기사를 철회했습니다. 문장마다 별도 이벤트도 보냅니다. |
| `article.withdrawn` | 기사 공급을 중단했습니다. **사본을 삭제하십시오.** |
| `entity.created` | 새 엔터티를 등록했습니다. |
| `entity.updated` | 이름, 설명, 관계가 바뀌었습니다. |
| `entity.merged` | 중복 엔터티를 합쳤습니다. 새 ID로 바꾸십시오. |
| `document.corrected` | 제휴 뉴스 기사가 정정됐습니다. 추가 계약 고객에게만 보냅니다. |
| `document.retracted` | 제휴 뉴스 기사가 철회됐습니다. 추가 계약 고객에게만 보냅니다. |
| `document.withdrawn` | 제휴 뉴스 기사의 공급을 중단했습니다. **사본을 삭제하십시오.** |
| `snapshot.ready` | 일별 스냅샷이 준비됐습니다. |
| `usage.threshold_reached` | 사용량이 포함량의 80%, 100%, 120%를 넘었습니다. |
| `endpoint.test` | 고객이 시험 전송을 요청했습니다. |

- `claim.corrected`, `claim.disputed`, `claim.retracted`, `claim.withdrawn`은 반드시 구독하십시오.
- 모르는 이벤트 유형은 무시하십시오. 나중에 추가될 수 있습니다.

<a id="message"></a>

## 메시지 형식

본문은 `type`, `timestamp`, `data`로 이루어집니다. 변경 이벤트의 `data`는 `GET /changes`가 돌려주는 [`Change`](https://ainews.vibequant.cc/LLMLab/docs/data.md#type-Change)에 `previous_sequence`를 더한 것입니다. 본문은 최대 20 KB이며, 더 크면 `current`가 `null`이므로 ID로 객체를 조회하십시오.

| 헤더 | 내용 |
| --- | --- |
| `webhook-id` | 메시지 번호. 재시도와 재전송에도 같으므로 중복을 거르는 데 씁니다 |
| `webhook-timestamp` | 이번 시도의 시각. Unix 초 |
| `webhook-signature` | 공백으로 구분한 `v1,<base64>` 값 하나 이상 |

권리가 끝나 공급을 중단할 때 보내는 메시지 예시입니다. 서명은 아래 예시 비밀값으로 실제 계산한 값입니다.

```http
POST /ainews HTTP/1.1
Host: hooks.example.com
content-type: application/json
webhook-id: msg_01EXAMPLE0000000000000002
webhook-timestamp: 1798524004
webhook-signature: v1,F1NrMUWHBIEejCtvGB/Fj7OkiWL6GY/yFe5SUaGTX7M=

{"type":"claim.withdrawn","timestamp":"2026-12-29T06:00:00.000Z","data":{"id":"chg_4187","object":"change","sequence":4187,"type":"claim.withdrawn","subject":{"id":"clm_377","kind":"claim","version":4},"reason_code":"rights_revoked","source_changed_at":null,"recorded_at":"2026-12-29T06:00:00.000Z","redacted":false,"current":{"id":"clm_377","object":"tombstone","kind":"claim","version":4,"state":"withdrawn","reason_code":"rights_revoked","replaced_by":null,"required_action":"delete_copies","effective_at":"2026-12-29T06:00:00.000Z"},"previous_sequence":4181}}
```

예시 비밀값: `whsec_ZXhhbXBsZS1zZWNyZXQtbm90LWZvci1wcm9kdWN0aW9u`

변경 기록에 속하지 않는 서비스 이벤트의 `data`는 다음과 같습니다.

| 이벤트 | `data`의 필드 |
| --- | --- |
| `snapshot.ready` | `date`, `revision`, `resume_after` |
| `usage.threshold_reached` | `month`, `unit`, `threshold_percent`, `used`, `included` |
| `endpoint.test` | `endpoint_id` |

<a id="signature"></a>

## 서명 확인

서명은 `webhook-id`, `webhook-timestamp`, 원본 본문을 마침표로 이어 HMAC-SHA256으로 계산합니다. 키는 비밀값에서 `whsec_` 뒤를 base64로 푼 값입니다.

1. JSON으로 해석하기 전의 **원본 본문**으로 서명을 확인합니다.
2. 비교에는 상수 시간 함수를 씁니다.
3. 시각이 5분 넘게 차이 나면 거부합니다.
4. `webhook-id`를 7일 이상 저장하고 같은 번호는 건너뜁니다.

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

비밀값은 수신 주소마다 다르며 등록하거나 교체할 때 한 번만 보여 줍니다. 교체하면 정한 기간(최대 7일) 동안 두 비밀값으로 함께 서명하므로, 하나라도 맞으면 받아들이십시오.

<a id="registration"></a>

## 수신 주소 등록과 확인

1. `POST /webhooks`로 URL과 이벤트 유형을 등록하면 비밀값을 받습니다. 상태는 `pending_verification`입니다.
2. 비밀값을 서버에 설치한 뒤 `POST /webhooks/{endpoint_id}/verify`를 호출합니다.
3. 서버가 `webhook-challenge` 헤더를 붙인 서명 요청을 보냅니다. 이 요청에는 이벤트가 없습니다.
4. `2xx` 상태와 함께 아래처럼 계산한 값을 `webhook-challenge-response` 헤더로 돌려줍니다.
5. 값이 맞으면 `active`가 되고 이벤트를 보내기 시작합니다.

```text
verification_key = HMAC-SHA256(key = decoded secret, message = "wev-v1")
response         = "v1," + base64(HMAC-SHA256(key = verification_key, message = challenge header as received))
```

받은 값을 그대로 돌려주는 방식은 인정하지 않습니다. URL을 바꾸면 다시 확인해야 하며, 서버는 30일마다 확인을 되풀이합니다. 고객마다 수신 주소를 10개까지 등록할 수 있습니다.

<a id="url-rules"></a>

### 쓸 수 있는 주소

- `https`, 443 포트, 공개 도메인 이름, 유효한 공개 인증서가 필요합니다.
- IP 주소, 내부망 이름, 사용자 정보가 들어간 URL은 거부합니다.
- 리디렉션은 따라가지 않고 실패로 처리합니다.
- 고정된 발신 주소는 없습니다. 발신자는 IP가 아니라 서명으로 확인하십시오.

<a id="retries"></a>

## 재시도

15초 안에 `2xx`로 응답하면 성공입니다. 먼저 저장하고 응답한 뒤에 처리하십시오. 실패하면 최대 10회 시도하며, 대기 시간에는 최대 20%가 무작위로 더해집니다.

| 시도 | 직전 시도 뒤 대기 |
| --- | --- |
| 1 | 0초 |
| 2 | 5초 |
| 3 | 5분 |
| 4 | 30분 |
| 5 | 2시간 |
| 6 | 5시간 |
| 7 | 10시간 |
| 8 | 14시간 |
| 9 | 20시간 |
| 10 | 24시간 |

| 응답 | 처리 |
| --- | --- |
| `410` | 수신 주소를 바로 비활성화 |
| `429`, `503`에 `Retry-After`가 있을 때 | 최대 24시간까지 그만큼 기다림 |
| 그 밖의 응답 | 표에 따라 다시 시도 |

5일 동안 한 번도 성공하지 못하면 수신 주소를 비활성화하고 이메일로 알립니다. 이때는 `GET /changes`로 빠진 변경을 채우십시오.

<a id="order"></a>

## 순서와 누락

같은 메시지가 두 번 오거나 순서가 바뀔 수 있습니다.

- 저장한 버전보다 `subject.version`이 높을 때만 적용합니다.
- `previous_sequence`에 해당하는 메시지를 받은 적이 없으면 10분 기다립니다. 그래도 오지 않으면 `GET /changes`로 확인합니다.
- 문제가 없어 보여도 하루에 한 번은 `GET /changes`와 대조합니다.

<a id="redelivery"></a>

## 다시 보내기

`POST /webhooks/{endpoint_id}/redeliver`에 `message_ids`(최대 100개) 또는 `after_sequence`를 지정하면 다시 보냅니다. 최근 30일 안의 메시지만 가능합니다. `webhook-id`와 본문은 그대로이고 시각과 서명만 새로 만듭니다. 그 사이 공급이 중단된 내용은 보내지 않습니다.

<a id="management"></a>

## 관리 주소

모두 `webhooks:manage` 권한이 필요합니다.

| 메서드와 경로 | 용도 | 필요 권한 | 사용량 집계 | 개발 단계 |
| --- | --- | --- | --- | --- |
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

---

- HTML: https://ainews.vibequant.cc/LLMLab/docs/webhooks
- OpenAPI: https://ainews.vibequant.cc/LLMLab/docs/openapi.json
- MCP: https://ainews.vibequant.cc/LLMLab/docs/mcp-definitions.json

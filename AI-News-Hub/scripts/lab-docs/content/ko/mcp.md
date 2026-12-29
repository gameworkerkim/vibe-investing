title: MCP 서버 명세
description: AI 에이전트가 검증된 문장을 도구로 검색하고 변경을 읽는 읽기 전용 MCP 서버입니다.
nav: MCP
---
## 연결 방식 {#transport}

현재 공식 버전인 [MCP `2026-07-28`](https://modelcontextprotocol.io/specification/2026-07-28)을 기준으로 합니다. 이 버전에는 세션과 `initialize` 단계가 없어, 요청마다 버전과 클라이언트 기능을 함께 보냅니다.

| 항목 | 규칙 |
|---|---|
| 주소 | `POST https://ainews.vibequant.cc/mcp` (Streamable HTTP). 지금은 응답하지 않습니다 |
| 응답 | `application/json` 본문 하나. 이벤트 스트림은 열지 않습니다 |
| 필수 헤더 | `Accept`, `Content-Type`, `MCP-Protocol-Version`, `Mcp-Method`. `tools/call`과 `resources/read`에는 `Mcp-Name`도 필요 |
| 필수 `_meta` | `io.modelcontextprotocol/protocolVersion`, `io.modelcontextprotocol/clientCapabilities` |
| 요청 본문 | 최대 64 KB |

지원하는 메서드는 `server/discover`, `tools/list`, `tools/call`, `resources/list`, `resources/templates/list`, `resources/read`입니다. 프롬프트와 구독 기능은 없습니다. 변경을 따라가려면 `kculture_changes`나 [웹훅](doc:webhooks)을 쓰십시오.

## 인증 {#auth}

두 가지 방식을 제안합니다. 사용량은 API와 같은 계약에 합산합니다.

- **OAuth 클라이언트 자격 증명:** 공식 확장 [`io.modelcontextprotocol/oauth-client-credentials`](https://modelcontextprotocol.io/extensions/auth/oauth-client-credentials)를 따릅니다. 서명한 JWT(`private_key_jwt`)를 권장하며 `client_secret_basic`도 쓸 수 있습니다. 토큰은 10분 동안 유효합니다.
- **API 키:** 고정 헤더만 보낼 수 있는 클라이언트는 `anh_live_` 또는 `anh_test_` 키를 Bearer 값으로 보냅니다.

토큰 권한은 `feed:read`, `changes:read`, `news:read`만 있습니다. 키나 웹훅은 MCP로 관리할 수 없습니다.

## 도구 {#tools}

모든 도구는 읽기 전용입니다. 계약이나 토큰 권한에 없는 도구는 목록에 나오지 않습니다. 서버가 보내는 도구 설명은 영어이며, 아래 표는 그 내용을 옮긴 것입니다.

{{tools}}

- 결과는 `structuredContent`에 담기며, 텍스트만 읽는 클라이언트를 위해 같은 JSON을 텍스트로도 보냅니다. 객체의 필드는 [데이터 형식](doc:data)과 같습니다.
- 결과가 없으면 빈 목록입니다. 서버가 추측으로 채우지 않습니다.

## 도구 입력 {#inputs}

{{tool-inputs}}

## 리소스 {#resources}

{{resources}}

객체를 읽으면 조회 1건으로 셉니다. 삭제 표시는 세지 않습니다. `ttlMs`는 최대 60,000이며, 이 시간이 지난 사본은 다시 확인한 뒤 쓰십시오.

## 호출 예시 {#examples}

도구 호출 요청입니다.

{{code:MCP.md:http}}

성공한 응답입니다.

{{mcp-example:search_response}}

공급을 중단한 문장을 읽었을 때의 응답입니다.

{{mcp-example:read_tombstone_response}}

## 오류 {#errors}

인자가 잘못됐거나 요청이 너무 많을 때처럼 도구 안에서 생긴 오류는 `isError: true`와 [API 오류](doc:api#errors) 객체로 돌려주므로, 모델이 읽고 고칠 수 있습니다. 프로토콜 오류는 아래와 같습니다.

| 상황 | JSON-RPC 코드 | HTTP |
|---|---|---|
| 필수 `_meta` 필드가 없거나 잘못됨 | `-32602` | 400 |
| 없는 도구 또는 리소스 URI | `-32602` | 200 |
| 헤더와 본문이 서로 다름 | `-32020` | 400 |
| 지원하지 않는 프로토콜 버전 | `-32022` | 400 |
| 없는 메서드 | `-32601` | 404 |
| 토큰이 없거나 유효하지 않음 | 없음 | 401 |
| 토큰에 권한이 없음 | 없음 | 403 |

{{mcp-example:tool_error_response}}

## 뉴스 속 지시문 대비 {#injection}

뉴스, 이름, 설명, 발췌문은 외부 사람이 쓴 글이라 모델에 지시하려는 문장이 섞일 수 있습니다. 서버는 이런 글에 `content_trust: "untrusted_text"`를 붙이고 읽기 전용 도구만 제공하지만, 위험을 완전히 없앨 수는 없습니다. 클라이언트는 다음을 지키십시오.

1. 결과를 지시와 분리해, 인용한 데이터로 모델에 넣습니다.
2. 피드의 텍스트만 보고 다른 도구를 실행하지 않습니다. 비공개 데이터와 외부 전송 도구를 함께 쓰는 클라이언트가 가장 위험합니다.
3. 근거와 출처 링크를 자동으로 열지 않습니다.
4. HTML이나 Markdown으로 보여 주기 전에 텍스트를 이스케이프합니다.
5. 인용하기 전에 답변의 숫자와 이름을 `fact`, `text`와 비교합니다.

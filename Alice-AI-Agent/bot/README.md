# Alice bot (`bot/`) — iMac 멀티 LLM Slack 봇 단일 패키지

공급자(LLM) 하나 = Slack 앱 하나 = 컨테이너 하나 = SQLite 볼륨 하나.
K-Verified iMac 후보 런타임 + p0 commit-before-ack 인그레스 + 5개 공급자 어댑터를 한 패키지로 합쳤다.
**운영 배포본이 아니다.** 모든 실연결 스위치는 기본 닫힘.

## 상태 (2026-12-27, D1–D4 완료; 문서는 `../doc/`)

- 오프라인 테스트 79/79 통과 (`node:24-bookworm-slim`, `--network none`, read-only, non-root).
- 타입체크(`tsc`)는 호스트에 Node/npm이 없어 실행하지 못함. 테스트는 `--experimental-strip-types`로 실행.
- 실제 Slack/공급자 연결은 한 번도 하지 않음. D3(Slack 앱 생성)~D7(실연결)은 각각 사용자 승인 뒤 진행.

## 구조

| 경로 | 내용 |
|---|---|
| `src/ingress/receiver.ts` | `SlackIngress.receive(payload, ack)`: 잡 커밋 → ack. 저장 실패 시 ack 없음(Slack 재전송), 중복은 `(team_id, event_id)`로 제거 |
| `src/ingress/ws-transport.ts` | 원시 WebSocket Socket Mode. 후보의 "ack 먼저" 버그를 고침: `events_api` 봉투는 커밋 후에만 ack |
| `src/ingress/sdk-transport.ts` | `@slack/socket-mode` 3.2.1 주입형 트랜스포트(동일 순서 보장). `SOCKET_TRANSPORT=sdk` |
| `src/ingress/admission.ts` | 동시 처리 상한·ack 타임아웃 |
| `src/providers/` | `claude`(Messages API, Bearer), `openai`·`grok`(Responses API), `opengateway`·`openrouter`(chat/completions, OpenRouter는 `allow_fallbacks:false`) |
| `src/providers/account.ts` | 키 대시보드용 잔액·유효성 조회 (`ALLOW_LIVE_KEY_CHECK=true`일 때만) |
| `src/commands.ts` | Slack 명령 `!status` `!role` `!role set` `!handoff` `!stop` `!start` `!help` (한글 별칭·전각 ！ 허용). 모델을 호출하지 않음 |
| `src/role.ts`, `roles/*.md` | 공통 한국어 전문 + 공급자별 역할. DB `role_versions`가 파일보다 우선 |
| `src/server.ts` | 루프백 HTTP: 채팅/관리 페이지, `/slack/events`(HTTP 폴백, 커밋 후 200·실패 503), 터널 헤더 차단 |
| `src/engine.ts`, `runtime.ts`, `budget.ts`, `store.ts` | 후보에서 이식: 큐·리스·재시도·DLQ·예산 예약/정산·스레드 락 |

직접 지정된 봇은 다른 공급자로 절대 대체하지 않는다. 공급자 오류는 `msgProviderFailed(botName, errorClass)`로 보고만 한다.

## Slack 명령어 (D2)

멘션 뒤에 `!`로 시작하면 모델 대신 명령으로 처리한다.

| 명령 | 권한 | 동작 |
|---|---|---|
| `!status` (`!상태`) | 허용 사용자 | 봇·공급자·모델·역할 버전·켜짐 여부·오늘 사용량·대기 작업 |
| `!role` (`!역할`) | 허용 사용자 | 현재 역할 본문(버전·출처) 600자 미리보기 |
| `!role set <본문>` | 관리자 | `role_versions`에 새 버전 저장, 다음 요청부터 적용 (8000자 이하) |
| `!handoff <대상> <지시>` | 허용 사용자 | `handoffs`에 기록 후 대상 봇 멘션 작성. 대상: claude, grok, gateway(opengateway), router(openrouter), gpt(openai) |
| `!stop` / `!start` | 관리자 | 봇 중지/재개. 중지 중에는 멘션이 저장 없이 무시되고 관리자의 `!start`만 통과 |
| `!help` | 허용 사용자 | 명령 목록 |

- 관리자는 `ADMIN_USER_IDS`. 비어 있으면 변경 명령 전부 거절(닫힘 기본).
- 명령은 공급자·모델·예산·허용 목록을 바꿀 수 없다.
- **handoff 전달**: `HANDOFF_TARGETS=grok=U…,router=U…`가 있으면 답글 첫 줄이 `<@대상봇> [handoff A → B, from <@사용자>]`가 되어 대상 봇의 멘션이 된다. 없으면 사용자가 직접 보낼 텍스트만 돌려준다.
- **handoff 수신**: 받는 봇은 `HANDOFF_ACCEPT_BOT_IDS`에 있는 bot_id의 메시지만 잡으로 받고, 봇이 보낸 메시지의 명령(`!…`)은 항상 무시한다. 따라서 봇끼리 명령을 주고받는 루프는 생기지 않는다. 살아 있는 선두 멘션은 `!handoff` 명령이 만든 답글에만 허용되고(출처 기준, 텍스트 모양 기준이 아님), 모델이 생성한 답글과 봇이 보낸 메시지에 대한 답글은 멘션이 항상 이스케이프된다. 따라서 모델 출력이 다른 봇을 다시 부르는 릴레이 루프도 생기지 않는다. 공급자·Slack의 `Retry-After`는 60초로 상한을 둔다. 두 변수 모두 D3에서 Slack 앱 ID가 나온 뒤 채운다.

## 키 설정 대시보드 (`/admin`, 127.0.0.1 전용)

1. 키 표: 8개 키의 저장 여부·형식 검사·HMAC 지문 8자·길이. 값은 다시 표시하지 않음. 저장은 AES-256-GCM 암호문 `DATA_DIR/runtime.secrets.enc` + 데이터 키 `runtime.secrets.key` (둘 다 mode 600, `SECRETS_KEY_FILE`로 키 위치 변경 가능). 평문 `runtime.secrets`가 있으면 1회 이관 후 덮어쓰고 삭제. 삭제 버튼으로 개별 키 제거.
2. 저장: 종류 선택 → 붙여넣기 → "키 저장". 형식 오류는 400으로 거절되고 기존 값은 유지.
3. 잔액·사용량: 로컬 장부 `usage_daily`(날짜별 호출·토큰·예약/실사용 USD)는 항상 표시.
   "공급자 확인"은 `ALLOW_LIVE_KEY_CHECK=true`일 때만 동작하며 각 공급자에 GET 1회:
   - OpenRouter `/key` → 잔액·사용·한도 USD
   - Anthropic `/models`, OpenAI `/models`, xAI `/api-key`, OpenGateway `/models` → 키 유효성만 (잔액은 콘솔/Admin 키 전용)
4. TTY 입력 대안: `npm run secret -- ANTHROPIC_API_KEY` (에코 없음).

HTTP 응답에는 CSP(`default-src 'none'; script-src 'self'`, 인라인 스크립트 없음), X-Frame-Options DENY, nosniff, no-store, COOP/CORP가 붙는다. OWASP 대조표는 `../doc/03-D3-Slack앱-생성안내.md` 9절.
관리 경로는 Cloudflare 헤더(`cf-ray` 등)가 있으면 403 `tunnel_blocked`. 터널 뒤에 두려면 D8에서 Access JWT 검증을 먼저 붙여야 한다.

## Slack 앱 생성 (D3)

절차·권한·토큰 종류·채울 변수는 [`../doc/03-D3-Slack앱-생성안내.md`](../doc/03-D3-Slack앱-생성안내.md). ID는 `compose.env.example` → `.env`, 토큰·키는 대시보드로만.

## 실행

```bash
# 테스트 (오프라인)
docker build -t alice-bot-test -f Dockerfile.test .
docker run --rm --network none --read-only --tmpfs /tmp:exec,uid=1000,gid=1000 --cap-drop ALL alice-bot-test
```

```bash
# 봇 4개 모의 모드 (gpt는 profile held). D4에서 기동됨.
docker compose up -d --build
```

```bash
docker compose ps
```

```bash
docker compose down
```

볼륨(키·DB)은 `down`으로 지워지지 않는다. `docker compose down -v`는 키를 포함해 전부 삭제하므로 주의.

포트: claude 8811, grok 8812, opengateway 8813, openrouter 8814, gpt 8815 (모두 127.0.0.1).

## 환경 변수

`config.example.env` 참조. 스위치 기본값: `PROVIDER_MOCK=true`, `ALLOW_LIVE_PROVIDER=false`, `BOT_ENABLED=false`,
`ALLOW_LIVE_SOCKET=false`, `SLACK_POST=false`, `ALLOW_LIVE_KEY_CHECK=false`.
실호출 조건: `PROVIDER_MOCK=false` **그리고** `ALLOW_LIVE_PROVIDER=true` **그리고** 단가·예산·`MAX_OUTPUT_TOKENS` 모두 설정.


## `!price` — 공개 가격표 조회·할인 알림

`@봇 !price [claude|gpt|deepseek|qwen|kimi]` (또는 `!가격`). OpenRouter·OpenGateway의 공개 모델 목록(키 불필요)에서 계열별 최저가와 할인(정가 대비 `PRICE_ALERT_MIN_DISCOUNT`% 이상, claude/gpt가 `PRICE_ALERT_*_USD_PER_1M` 이하)을 🔔로 알립니다. 명령 때만 조회하고 `PRICE_CACHE_MIN`분 캐시합니다. `PRICE_LOOKUP=false`로 끕니다.

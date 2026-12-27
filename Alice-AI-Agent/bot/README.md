# Alice bot (`bot/`) — iMac 멀티 LLM Slack 봇

**공급자(LLM) 하나 = Slack 앱 하나 = 컨테이너 하나 = SQLite 볼륨 하나.**
Slack 채널에서 `@Alice-Claude`, `@Alice-Grok`, `@Alice-Gateway`, `@Alice-Router`를 멘션하면 각 봇이 자기 공급자(Anthropic · xAI · OpenGateway · OpenRouter)만 호출해 스레드에 답한다. 직접 지정된 봇은 다른 공급자로 절대 대체되지 않는다. 봇 사이 위임은 `!handoff`로만, 가격 조회는 `!price`로.

Node 24 + `node:sqlite`, 런타임 npm 의존성 0개, 컨테이너는 비루트·read-only·루프백 포트만. **운영 배포본이 아니며**, 모든 실연결 스위치는 기본 닫힘이다.

## 현재 상태 (2026-12-27)

| 항목 | 상태 |
|---|---|
| 봇 | Claude · Grok · Gateway(OpenGateway) · Router(OpenRouter) 4개 운영 중. GPT는 보류(`profiles: held`) |
| 연결 | Slack Socket Mode(아웃바운드 wss)만. 공유기 포트 개방·공개 호스트명 없음 ([doc/06](../doc/06-네트워크-접속-정책.md)) |
| 모델 | claude-sonnet-5-6 · grok-4.7 · deepseek-v4.1-flash-santa · kimi-k3.2-flash, 봇별 일일 예산 하드캡 |
| 테스트 | 117건: 116 통과·1 건너뜀(SDK 없음). 2026-12-28 Node 24.24, Docker 밖 |
| 보안 | 소스 전체 독립 리뷰(2026-12-27): High 0, Medium 2·Low 7 전부 수정. 커밋·푸시 보안 게이트 적용 |
| 로드맵 | D1–D7 완료, D8(터널 외부 노출) 정책상 중단·코드 유지, D9 운영 진행 중 — [doc/02](../doc/02-목표와-로드맵.md) |

## 아키텍처

```text
Slack (Socket Mode, wss outbound)            iMac (가정용 공유기 뒤, 인바운드 0)
  app_mention ──────────────────────▶ alice-claude   :8811  ─▶ Anthropic
  app_mention ──────────────────────▶ alice-grok     :8812  ─▶ xAI
  app_mention ──────────────────────▶ alice-opengateway :8813 ─▶ OpenGateway
  app_mention ──────────────────────▶ alice-openrouter  :8814 ─▶ OpenRouter
                                       │ 각 컨테이너: SQLite 볼륨 1개, 비밀 AES-256-GCM
                                       └ 127.0.0.1:881x 관리 UI (키·예산·역할·백업), 루프백 전용
                                         127.0.0.1:1881x 원격 전용 리스너 (Access JWT 필수) — 현재 꺼짐
```

처리 흐름: 멘션 수신 → 팀·앱·채널·사용자·봇 게이트 → **SQLite에 커밋한 뒤 ack**(저장 실패 시 ack 없음, Slack이 재전송) → 단일 워커가 큐에서 꺼내 예산 예약 → 공급자 호출 → 정산 → 스레드 답글(이스케이프) → 상태 `sent`.

## 빠른 시작

요구사항: Docker Desktop. 호스트에 Node/npm은 필요 없다(모든 실행·테스트는 컨테이너 안).

```bash
cp compose.env.example .env   # Slack 팀·채널·사용자·앱 ID만 채운다. 토큰·키는 절대 넣지 않는다
```

```bash
docker compose up -d --build   # 4봇 모의 모드 기동 (Slack·공급자 연결 0회)
```

```bash
open http://127.0.0.1:8811/admin   # 봇별 대시보드 8811–8814에서 토큰·키를 붙여넣어 저장
```

실연결은 봇별로, 순서대로, 각 단계마다 확인하며 연다(`.env`의 `<BOT>_*` 스위치):

1. `ALLOW_LIVE_SOCKET=true` → 소켓 연결·hello 확인, 봇은 꺼진 채
2. 대시보드 "봇 켜기" + `SLACK_POST=true` → `@봇 !status` 답글 확인 (모델 호출 없음)
3. 단가(`INPUT/OUTPUT_USD_PER_1M`)·예산(`DAILY_BUDGET_USD`, `DAILY_TOKEN_LIMIT`, `DAILY_CALL_LIMIT`)·`MAX_OUTPUT_TOKENS` 설정 후 `PROVIDER_MOCK=false` + `ALLOW_LIVE_PROVIDER=true` → 실호출 1회

```bash
docker compose ps      # 상태
docker compose down    # 중지. 볼륨(키·DB)은 남는다. `down -v`는 키까지 지우므로 주의
```

### 테스트

```bash
docker build -q -t alice-bot-test -f Dockerfile.test . && docker run --rm --network none --read-only --tmpfs /tmp:exec,uid=1000,gid=1000 --cap-drop ALL --security-opt no-new-privileges -e HOME=/tmp alice-bot-test
```

`@slack/socket-mode` 실SDK 테스트 1건은 `node_modules/@slack/socket-mode`가 있을 때만 실행되고 없으면 skip된다(`npm install`로 받거나 벤더 복사). 나머지 116건은 의존성 없이 돈다. 타입체크는 `npm run typecheck`(호스트 Node 필요).

## 구조

| 경로 | 내용 |
|---|---|
| `src/server.ts` | 두 리스너. 로컬(881x): 채팅·관리 페이지·API, `/slack/events` HTTP 폴백, CF 헤더 있으면 403. 원격(1881x, `ACCESS_PORT`): 모든 요청 Access JWT 필수 + 허용 라우트 9개만 |
| `src/access.ts` | Cloudflare Access JWT 검증(RS256 고정, JWKS 캐시 10분·최대 수명 24h, iss/aud/exp/nbf/email), 원격 라우트 표 |
| `src/ingress/` | `receiver.ts` 커밋 후 ack · `ws-transport.ts` 원시 WebSocket Socket Mode · `sdk-transport.ts` SDK 주입형 · `admission.ts` 동시 상한·ack 타임아웃 |
| `src/events.ts` | 멘션 게이트: team/app/channel/user, 자기 멘션 무시, 외부 봇은 `HANDOFF_ACCEPT_BOT_IDS`만(명령 금지), 편집 무시, 40k 상한 |
| `src/engine.ts`, `runtime.ts`, `store.ts`, `budget.ts`, `db.ts` | 큐·리스·재시도·DLQ·스레드 락, 예산 원자 예약/정산, 속도제한, 정리 작업 |
| `src/providers/` | `claude`(Messages) · `openai`/`grok`(Responses) · `opengateway`/`openrouter`(chat/completions, `allow_fallbacks:false`) · `account.ts` 키 유효성/잔액 |
| `src/commands.ts`, `src/prices.ts` | Slack 명령, `!price` 공개 가격표 조회·할인 알림 |
| `src/internal.ts`, `src/limits.ts` | Alice 오케스트레이터용 내부 API(사용량 조회, 한도 낮추기, 작업 1건 실행)와 하루 예산 조정. 봇별 서비스 토큰 |
| `src/dev.ts`, `../runner/` | `!dev` 개발 작업 위임 큐·러너 API(로컬 전용)와 호스트 러너 ([doc/07](../doc/07-Slack-코딩-에이전트-위임-설계.md)) |
| `src/slack-post.ts`, `src/text.ts` | 답글 게시(이스케이프, `link_names:false`, 마감 15초), 출처 기반 handoff 멘션 |
| `src/secrets.ts`, `src/security.ts` | AES-256-GCM 비밀 저장(0600), 지문; Host/Origin 검사, CSRF 이중 제출 |
| `src/backup.ts` | 로컬 전용 온라인 SQLite 백업(키 파일 제외), 보관 개수 정리 |
| `src/http-util.ts` | 모든 비모델 아웃바운드 호출 공통: 마감·본문 크기 상한 |
| `src/role.ts`, `roles/*.md` | 공통 한국어 전문 + 공급자별 역할. DB `role_versions`가 파일보다 우선 |
| `public/` | 관리(`admin.html/js`)·채팅 페이지. 인라인 스크립트 없음, 동적 텍스트는 `textContent` |
| `schema.sql` | SQLite 스키마 (jobs, queue_jobs, turns, usage_daily, role_versions, handoffs …) |
| `tests/` | node:test 110건. fixtures는 OpenRouter/OpenGateway 실카탈로그 발췌 |

## Slack 명령

멘션 뒤 `!`(전각 `！` 허용)로 시작하면 모델 대신 명령으로 처리한다. 명령은 공급자·모델·예산·허용 목록을 바꿀 수 없다.

| 명령 | 권한 | 동작 |
|---|---|---|
| `!status` (`!상태`) | 허용 사용자 | 봇·공급자·모델·역할 버전·켜짐·오늘 사용량·대기 작업 |
| `!role` (`!역할`) | 허용 사용자 | 현재 역할 본문 미리보기(버전·출처) |
| `!role set <본문>` | 관리자 | 새 역할 버전 저장, 다음 요청부터 적용(8000자 이하) |
| `!handoff <대상> <지시>` (`!넘기기`) | 허용 사용자 | `handoffs` 기록 후 대상 봇을 멘션하는 답글 작성. 대상: claude, grok, gateway, router, gpt |
| `!price [claude\|gpt\|deepseek\|qwen\|kimi]` (`!가격`) | 허용 사용자 | OpenRouter·OpenGateway 공개 가격표에서 계열별 최저가와 🔔 할인·저가 알림. 키·비용 없음, 명령 때만 조회, 소스별 60분 캐시 |
| `!dev <echo> <저장소> <지시>` / `!dev status|log|cancel` (`!개발`) | 관리자, Router만 | iMac 호스트 러너에 개발 작업 위임. 허용 저장소·에이전트·하루 100건·동시 10건·30분 상한, 삭제 지시는 거절. P2는 echo 에이전트만(파일·모델 호출 없음); 결과는 같은 스레드에 게시 |
| `!stop` / `!start` (`!중지`/`!시작`) | 관리자 | 봇 중지/재개. 중지 중엔 멘션이 저장 없이 무시되고 관리자의 `!start`만 통과 |
| `!help` | 허용 사용자 | 명령 목록 |

규칙:

- 관리자는 `ADMIN_USER_IDS`. 비어 있으면 변경 명령은 전부 거절(닫힘 기본).
- 모든 명령은 사용자별 분당 한도(`USER_PER_MINUTE_LIMIT`, 기본 5)를 모델 질문과 공유한다. 관리자의 `!stop`·`!start`만 예외다.
- **handoff 전달**: `HANDOFF_TARGETS=grok=U…,router=U…`가 있으면 답글 첫 줄이 `<@대상봇> [handoff A → B, from <@사용자>]`가 되어 대상 봇의 멘션이 된다.
- **handoff 수신**: 받는 봇은 `HANDOFF_ACCEPT_BOT_IDS`에 있는 bot_id의 메시지만 받고, 봇이 보낸 명령은 항상 무시한다.
- **멘션은 출처로 결정**: 살아 있는 선두 멘션은 `!handoff` 명령이 만든 답글에만 허용된다. 모델이 생성한 답글과 봇이 보낸 메시지에 대한 답글은 멘션이 항상 이스케이프되므로, 프롬프트 주입으로 모델이 `<@다른봇>`을 출력해도 봇 간 릴레이 루프가 생기지 않는다.
- `!price` 알림 기준: 정가 대비 `PRICE_ALERT_MIN_DISCOUNT`%(기본 30) 이상 할인, 또는 claude/gpt 계열이 입력 `PRICE_ALERT_INPUT_USD_PER_1M`(1)·출력 `PRICE_ALERT_OUTPUT_USD_PER_1M`(4) 이하. 이미지·음성·배치·무료 변형, 롤링 별칭, deprecated 항목은 제외.

## 관리 대시보드 (`/admin`, 127.0.0.1 전용)

- **키**: 8개 비밀의 저장 여부·형식·HMAC 지문 8자. 값은 다시 표시하지 않는다. 저장소는 `DATA_DIR/runtime.secrets.enc`(AES-256-GCM) + 데이터 키 `runtime.secrets.key`(둘 다 0600, `SECRETS_KEY_FILE`로 키 위치 변경 가능). TTY 대안 `npm run secret -- <SECRET_ID>`.
- **잔액·사용량**: 로컬 장부 `usage_daily`. "공급자 확인"은 `ALLOW_LIVE_KEY_CHECK=true`일 때만 공급자에 GET 1회(OpenRouter만 잔액, 나머지는 키 유효성).
- **역할**: 버전 저장, 다음 작업부터 적용.
- **백업**: "백업 만들기" → `BACKUP_DIR/<봇-UTC시각>/`에 SQLite 온라인 복사본 + `runtime.secrets.enc` + `manifest.json`(크기·SHA-256). **데이터 키는 포함하지 않는다.** `BACKUP_KEEP`(7)개만 보관. 복원 절차는 [doc/05 §3](../doc/05-운영-가이드.md).
- **상태**: 소켓·인그레스·큐·예산 JSON.
- 응답 헤더: CSP `default-src 'none'; script-src 'self'`, `frame-ancestors 'none'`, nosniff, no-store, COOP/CORP. 변경 요청은 CSRF 토큰(헤더+쿠키) 필수.

원격 리스너(1881x)는 `ACCESS_PORT`·`ACCESS_TEAM_DOMAIN`·`ACCESS_AUD`·`ACCESS_ALLOWED_EMAILS`가 **모두** 있을 때만 뜨고, 하나라도 빠지면 기동을 거부한다. 거기서는 상태 보기·봇 켜기·긴급 중지만 가능하고 키·채팅·역할 쓰기 경로는 존재하지 않는다. 현재 정책([doc/06](../doc/06-네트워크-접속-정책.md))상 외부 노출은 하지 않으므로 전부 비어 있다.

## 개발 작업 위임 (`!dev`, P2)

관리자가 Router에 `!dev echo vibe <지시>`를 보내면 `dev_jobs`에 저장되고, iMac의 호스트 러너(`../runner/alice-runner.py`)가 `127.0.0.1:8814`의 `/api/dev/*`에서 작업을 당겨가(인바운드 0) 실행한 뒤 결과를 돌려주면 봇이 접수 스레드에 게시한다. `/api/dev/*`는 로컬 리스너 전용이며 CSRF 대신 러너 토큰(`x-alice-runner-token`)으로 인증한다. P2는 echo 에이전트만 있어 저장소를 clone하지도, 파일을 바꾸지도, 모델을 부르지도 않는다. 실제 CLI 연결(P3), 푸시·PR(P4), 분담 계획(P5)은 [doc/07](../doc/07-Slack-코딩-에이전트-위임-설계.md) §9-1 결정에 따라 진행한다.

## 보안 설계 요약

- **비밀**: 저장소·문서·Slack·로그 어디에도 토큰을 적지 않는다. 대시보드로만 입력, 암호화 저장, 지문만 표시. 커밋·푸시는 레포 루트 `.githooks/`의 보안 게이트(비밀 패턴·금지 파일·위험 코드)가 막는다.
- **신뢰 경계**: 로컬 881x는 Host/Origin이 루프백일 때만, CF 헤더가 있으면 403. 원격 1881x는 JWT 없이는 아무것도 없다. Host·Origin·CF 헤더는 인증이 아니다.
- **Slack 수신**: 팀·앱·채널·사용자 허용 목록, 자기 멘션 무시, 외부 봇은 허용 목록만(명령 금지), 중복은 `(team_id, event_id)` PK, HTTP 경로는 서명 검증(빈 비밀이면 실패).
- **지갑 보호**: 실호출 조건 4가지, 호출당 출력 토큰 상한, 일일 예산·토큰·호출 수를 원자적 조건 UPDATE로 예약, 미발송이 증명될 때만 환불, 사용자·명령 속도제한, 봇 간 릴레이는 출처 기반 1홉.
- **아웃바운드**: 모든 호출에 마감·`redirect:"error"`·본문 크기 상한(모델 8MB, 카탈로그 4MB, Slack 1MB, JWKS 256KB). `Retry-After`는 60초로 클램프(단일 워커가 몇 시간 잠들지 않도록).
- **컨테이너**: 비루트, read-only, `cap_drop: ALL`, `no-new-privileges`, 메모리 512m·pids 256, 모든 포트 127.0.0.1에만 게시, 봇별 볼륨.
- **알려진 한계**: 로컬 리스너는 Host 검사만 하므로 iMac 안의 다른 프로세스는 관리 API에 닿을 수 있다. 예산은 일일 상한만 있다(월 상한 없음). iMac이 잠들면 Socket Mode 멘션이 유실된다.

## 환경 변수

예시는 `compose.env.example`(.env용, ID만)과 `config.example.env`(봇 1개 전체). 주요 변수:

| 그룹 | 변수 | 기본 | 의미 |
|---|---|---|---|
| 스위치 | `BOT_ENABLED` `PROVIDER_MOCK` `ALLOW_LIVE_PROVIDER` `ALLOW_LIVE_SOCKET` `SLACK_POST` `ALLOW_LIVE_KEY_CHECK` | 닫힘 | 각각 봇 동작·모의 모드·실호출·소켓·게시·키 확인. compose에서는 `CLAUDE_*` 등 봇 접두어 |
| 식별 | `SLACK_TEAM_ID` `SLACK_APP_ID` `BOT_USER_ID` `ALLOWED_CHANNEL_IDS` `ALLOWED_USER_IDS` `ADMIN_USER_IDS` | — | Slack ID만. 토큰은 대시보드 |
| 예산 | `INPUT_USD_PER_1M` `OUTPUT_USD_PER_1M` `DAILY_BUDGET_USD` `DAILY_TOKEN_LIMIT` `DAILY_CALL_LIMIT` `MAX_OUTPUT_TOKENS` `USER_PER_MINUTE_LIMIT` | — / 50 / 1200 / 5 | 실호출 전 전부 필요 |
| 위임 | `HANDOFF_TARGETS` `HANDOFF_ACCEPT_BOT_IDS` | 비움 | alias=봇 사용자 ID / 받아들일 bot_id |
| 가격 | `PRICE_LOOKUP` `PRICE_CACHE_MIN` `PRICE_ALERT_MIN_DISCOUNT` `PRICE_ALERT_INPUT_USD_PER_1M` `PRICE_ALERT_OUTPUT_USD_PER_1M` | true / 60 / 30 / 1 / 4 | `!price` 동작·알림 기준 |
| 길이·시간 | `MAX_INPUT_CHARS` `MAX_OUTPUT_TOKENS` `MODEL_MAX_OUTPUT_TOKENS` `MAX_SLACK_CHARS` `PROVIDER_TIMEOUT_MS` | 3000 / 1200 / — / 2800 / 60000 | `MAX_OUTPUT_TOKENS=unlimited`면 우리 상한을 보내지 않는다. 이때 모델 최대 출력은 필수 |
| 내부 API | `INTERNAL_DIR` `INTERNAL_MAX_INPUT_CHARS` | 비움 / 100000 | 비우면 경로가 없다. compose는 `/internal` |
| 백업 | `BACKUP_DIR` `BACKUP_KEEP` | `DATA_DIR/backups` / 7 | 백업 위치·보관 개수 |
| 개발 위임 | `DEV_QUEUE` `DEV_REPOS` `DEV_AGENTS` `DEV_DAILY_JOBS` `DEV_MAX_RUNNING` `DEV_JOB_TIMEOUT_MIN` | false / (없음) / echo / 100 / 10 / 30 | `!dev` 큐 소유 봇, 허용 저장소(`별칭=https://github.com/…`), 허용 에이전트, 상한. 러너 토큰은 `DATA_DIR/runner.token`(봇이 생성, 0600) |
| 원격 | `ACCESS_PORT` `ACCESS_TEAM_DOMAIN` `ACCESS_AUD` `ACCESS_ALLOWED_EMAILS` | 비움 | 전부 있어야 원격 리스너. 현재 미사용 |
| 저장 | `DATA_DIR` `SECRETS_KEY_FILE` `HOST` `PORT` | `/data` / 볼륨 안 / `0.0.0.0`(컨테이너 안) / 881x | |

## 운영 메모

- **백업**: 주 1회 + 역할 변경 직후 대시보드에서 생성. 백업 볼륨 분리와 키 파일 분리는 승인 후 적용 예정 — [doc/05](../doc/05-운영-가이드.md).
- **로그**: `docker logs <컨테이너>`. JSON 한 줄, ID·사유·토큰 수만 기록되고 메시지 본문·비밀은 없다.
- **재기동**: `docker compose build -q && docker compose up -d` — 볼륨은 유지, 스위치는 `.env` 그대로.
- **네트워크**: 인바운드 0 원칙과 공유기·macOS 점검표는 [doc/06](../doc/06-네트워크-접속-정책.md).

## 문서

[`../doc/`](../doc/README.md)에서 읽는 순서를 본다.

# 03. Slack 앱 설정

> **문서 상태: 절차 (갱신 2026-12-28).** 봇 4개의 앱은 생성·연결이 끝났다. Alice는 이미 만들어 둔 `Alice AI Agent`(App ID `A0D0EKA39DJ`)를 쓴다. 권한이 §1 매니페스트와 같은지 확인하고 [05](05-운영-가이드.md) §2대로 연결한다. 아래의 Alice-PM 항목은 만들지 않는다.

목적: Alice 봇 5개(Claude·Grok·Gateway·Router·PM/GPT 보류)에 각각 Slack 앱 하나를 만들고, 봇 컨테이너가 필요로 하는 **ID(비밀 아님)** 와 **토큰(비밀)** 을 어디에 어떻게 넣는지 정리한다.
이 문서는 절차 안내다. 앱 생성·설치·토큰 발급은 모두 **사용자가 직접** Slack 화면에서 수행한다(영구 자격증명 생성 = 승인 필요 작업). 봇은 이 단계에서 Slack에 연결하지 않는다.

## 0. 먼저 알아둘 것

| 구분 | 값 예 | 비밀? | 저장 위치 |
|---|---|---|---|
| App ID | `A0123ABCDEF` | 아니오 | compose `.env` (`*_SLACK_APP_ID`) |
| Bot User ID (멤버 ID) | `U0123ABCDEF` | 아니오 | compose `.env` (`*_BOT_USER_ID`, `HANDOFF_TARGETS`) |
| Bot ID | `B0123ABCDEF` | 아니오 | compose `.env` (`HANDOFF_ACCEPT_BOT_IDS`) |
| Team(Workspace) ID | `T0123ABCDEF` | 아니오 | compose `.env` (`SLACK_TEAM_ID`) |
| Channel ID / 사용자 ID | `C…` / `U…` | 아니오 | compose `.env` (`ALLOWED_*`, `ADMIN_USER_IDS`) |
| Bot User OAuth Token | `xoxb-…` | **예** | 각 봇 대시보드 → `SLACK_BOT_TOKEN` |
| App-Level Token | `xapp-…` | **예** | 각 봇 대시보드 → `SLACK_APP_TOKEN` |
| Signing Secret | 32자 hex | **예** | 각 봇 대시보드 → `SLACK_SIGNING_SECRET` |

- 비밀값은 레포, Drive 문서, Slack 메시지, 이 대화, 스프레드시트에 **절대 적지 않는다**. 봇 대시보드(127.0.0.1 전용)나 컨테이너 TTY로만 입력한다.
- 저장은 **AES-256-GCM 암호화**(`/data/runtime.secrets.enc`, 데이터 키 `/data/runtime.secrets.key`, 둘 다 mode 600). 대시보드는 값을 다시 보여주지 않고 **HMAC 지문 8자**와 길이만 표시한다. 지문은 데이터 키 없이는 계산할 수 없다.
- 토큰은 봇별로 다르다. 앱 5개 = `xoxb` 5개 + `xapp` 5개 + signing secret 5개. 봇 하나의 대시보드에는 그 봇의 것만 넣는다.
- `SLACK_SIGNING_SECRET`은 Socket Mode에서는 쓰이지 않고 HTTP 폴백(`/slack/events`) 전용이다. 그래도 저장해 둔다(없으면 HTTP 경로가 전부 401로 닫힘 = 안전).

## 1. 앱 매니페스트 (5개 공통, 이름만 바꿈)

https://api.slack.com/apps → **Create New App** → **From a manifest** → 워크스페이스 선택 → YAML 붙여넣기 → Create.

```yaml
display_information:
  name: Alice-Claude            # 봇마다: Alice-Claude / Alice-Grok / Alice-Gateway / Alice-Router / Alice-PM
  description: Alice AI Agent (iMac local, develop role)
features:
  bot_user:
    display_name: Alice-Claude  # 위와 동일하게
    always_online: false
oauth_config:
  scopes:
    bot:
      - app_mentions:read       # @멘션 이벤트 수신
      - chat:write              # 봇이 들어가 있는 채널에 스레드 답글
settings:
  event_subscriptions:
    bot_events:
      - app_mention
  interactivity:
    is_enabled: false
  org_deploy_enabled: false
  socket_mode_enabled: true
  token_rotation_enabled: false
```

최소 권한 원칙. **넣지 않는 것**: `channels:history`(채널 전체 읽기), `chat:write.public`(미참여 채널 게시), `users:read`, 슬래시 커맨드, 사용자 토큰(xoxp). 봇은 멘션된 메시지 하나만 받고, 자기가 초대된 채널의 스레드에만 답한다.

> Socket Mode만 켜면 Request URL이 필요 없다. HTTP 폴백을 쓰려면 D8(터널)에서 `event_subscriptions.request_url`을 추가한다. 지금은 비워 둔다.

## 2. 봇 하나당 절차 (5회 반복)

1. **매니페스트로 생성** (위 YAML, 이름 변경).
2. **Basic Information** 페이지
   - `App ID` 복사 → `.env`의 `*_SLACK_APP_ID`.
   - `Signing Secret` → Show → 복사 → 봇 대시보드에서 `SLACK_SIGNING_SECRET`으로 저장 (아래 4절).
   - **App-Level Tokens** → Generate Token and Scopes → 이름 `socket` → scope `connections:write` 추가 → Generate → `xapp-…` 복사 → 대시보드 `SLACK_APP_TOKEN`.
3. **Install App** (또는 OAuth & Permissions → Install to Workspace) → 권한 화면에서 Allow → `Bot User OAuth Token` `xoxb-…` 복사 → 대시보드 `SLACK_BOT_TOKEN`.
   - 설치는 워크스페이스에 영구 권한을 만드는 행위다. 워크스페이스 관리자가 앱 설치 승인을 요구하면 그 절차를 따른다.
4. **Bot User ID(`U…`)와 Bot ID(`B…`)**: 봇이 직접 조회한 값을 쓴다. Slack 프로필의 "Copy member ID"는 쓰지 않는다. D5에서 실제 ID와 다른 값이 복사됐다.
   - 토큰 저장(4절) 후 그 봇만 `*_ALLOW_LIVE_SOCKET=true`로 재기동한다(D5 승인 단계).
   - iMac에서 `http://127.0.0.1:<봇 포트>/api/admin/slack/identity`를 연다. 토큰 없이 ID만 돌려준다.
   - `botUserId` → `*_BOT_USER_ID`와 `HANDOFF_TARGETS`, `botId` → 다른 봇들의 `HANDOFF_ACCEPT_BOT_IDS`.
   - 재기동 후 다시 열어 `matches: true`를 확인한다. `live_socket_blocked`가 나오면 소켓 스위치가 닫힌 상태다.
5. **채널 초대**: 작업 채널에서 `/invite @Alice-Claude`. 초대되지 않은 채널에서는 `chat:write`로 답글을 쓸 수 없다(의도된 제한).
6. `HANDOFF_ACCEPT_BOT_IDS`는 비워 두어도 된다. 봇 발신 handoff를 받지 않을 뿐 다른 기능은 정상이다.

## 3. 공통 ID 찾기

- **Team ID**: 브라우저로 Slack을 열면 주소가 `https://app.slack.com/client/T…/C…`. 첫 `T…`.
- **Channel ID**: 채널 이름 클릭 → 채널 세부정보 맨 아래 `채널 ID: C…`.
- **내 사용자 ID**: 내 프로필 → `⋯` → Copy member ID → `U…`. 이 값이 `ALLOWED_USER_IDS`와 `ADMIN_USER_IDS`에 들어간다.

## 4. 비밀값 입력 경로 (D4 뒤에 수행)

대시보드는 봇 컨테이너 안에서 돌아가므로 **D4(compose up, 모의 모드)가 먼저**다. 모의 모드에서도 키 저장은 된다.

| 봇 | 대시보드 |
|---|---|
| Alice-Claude | http://127.0.0.1:8811/admin |
| Alice-Grok | http://127.0.0.1:8812/admin |
| Alice-Gateway | http://127.0.0.1:8813/admin |
| Alice-Router | http://127.0.0.1:8814/admin |
| Alice-PM (보류) | http://127.0.0.1:8815/admin |

각 대시보드에서 "키 설정" → 종류 선택 → 붙여넣기 → **키 저장**. 표가 `저장됨 / 정상`으로 바뀌면 끝. 형식이 틀리면 400으로 거절되고 기존 값은 유지된다.
봇별로 넣을 키: `SLACK_SIGNING_SECRET`, `SLACK_BOT_TOKEN`, `SLACK_APP_TOKEN`, 그리고 그 봇의 공급자 키 1개(`ANTHROPIC_API_KEY` / `XAI_API_KEY` / `OPENGATEWAY_API_KEY` / `OPENROUTER_API_KEY` / `OPENAI_API_KEY`).

TTY 대안(에코 없음): `docker compose exec alice-claude node --experimental-strip-types src/secret-cli.ts SLACK_BOT_TOKEN`

저장 위치: 컨테이너 볼륨 `/data/runtime.secrets.enc`(암호문) + `/data/runtime.secrets.key`(데이터 키). 둘 다 mode 600. 볼륨을 지우면 키도 사라진다(재입력). 키 파일만 사라지면 암호문을 풀 수 없어 봇이 기동을 거부한다(닫힘 기본). 데이터 키를 볼륨 밖에 두려면 `SECRETS_KEY_FILE`로 경로를 지정한다(D9에서 Docker secret 마운트 검토).
잘못 넣은 키는 표의 **삭제** 버튼으로 지우고(암호문 재작성), 해당 공급자 콘솔에서 **폐기·재발급**한다. 삭제는 유출을 되돌리지 않는다.

## 5. 채울 환경변수 (`bot/.env`, 비밀 없음)

`bot/compose.env.example`을 `bot/.env`로 복사해 채운다. compose가 자동으로 읽는다.

| 변수 | 값 | 비고 |
|---|---|---|
| `SLACK_TEAM_ID` | `T…` | 워크스페이스 1개 |
| `ALLOWED_CHANNEL_IDS` | `C…,C…` | 봇이 반응할 채널만 |
| `ALLOWED_USER_IDS` | `U…` | 봇에게 지시할 사람 |
| `ADMIN_USER_IDS` | `U…` | `!role set` `!stop` `!start` 허용자. 비우면 변경 명령 전부 거절 |
| `CLAUDE_SLACK_APP_ID` / `CLAUDE_BOT_USER_ID` | `A…` / `U…` | 봇별 5쌍 (GROK_, GATEWAY_, ROUTER_, GPT_) |
| `HANDOFF_TARGETS` | `claude=U…,grok=U…,gateway=U…,router=U…,gpt=U…` | 모든 봇이 같은 값. `!handoff` 멘션용 |
| `HANDOFF_ACCEPT_BOT_IDS` | `B…,B…` | 다른 봇의 Bot ID. 2절 4번의 `identity` 조회로 채움 |

실연결 스위치(`*_ALLOW_LIVE_SOCKET`, `*_SLACK_POST`, `*_PROVIDER_MOCK`, `*_ALLOW_LIVE_PROVIDER`), 단가(`*_INPUT_USD_PER_1M`, `*_OUTPUT_USD_PER_1M`), 한도(`*_DAILY_BUDGET_USD`, `*_DAILY_TOKEN_LIMIT`, `*_DAILY_CALL_LIMIT`), `DEV_*`는 [`bot/compose.env.example`](../bot/compose.env.example)이 기준이다. 여는 순서는 6절을 따른다.

`.env`는 `.gitignore`에 있다. ID는 비밀이 아니지만 레포에 커밋할 이유도 없다.

## 6. 순서와 승인 지점

1. (사용자) 앱 5개 생성·설치·토큰 발급 — 위 2절. 각 설치는 승인 행위.
2. (사용자) `bot/.env` 채우기 — 5절.
3. **D4** compose up, 모의 모드(`ALLOW_LIVE_SOCKET=false`, `PROVIDER_MOCK=true`). Slack·공급자 연결 없음.
4. (사용자) 대시보드로 활성 봇 4개의 키 16개 입력(Slack 3종 × 4 + 공급자 키 1개 × 4) — 4절. Alice를 연결할 때 Slack 3종이 추가된다.
5. **D5** 봇 1개(권장: Alice-Router, 가장 저렴)만 `ALLOW_LIVE_SOCKET=true`로 소켓 연결 → `!status` 멘션 테스트(모델 호출 없음) → `SLACK_POST=true`로 답글 확인. Bot User ID·Bot ID는 소켓을 연 뒤 `identity`로 확인한다.
6. **D6** 단가 입력 후 `PROVIDER_MOCK=false` + `ALLOW_LIVE_PROVIDER=true`로 실모델 1회.
7. 나머지 봇 반복. GPT는 429 원인 확인 전까지 보류.

## 7. 확인 체크리스트 (비밀 없이 기록 가능)

| 봇 | App ID | Bot User ID | 채널 초대 | xoxb 저장 | xapp 저장 | signing 저장 | 공급자 키 저장 |
|---|---|---|---|---|---|---|---|
| Alice-Claude | | | ☐ | ☐ | ☐ | ☐ | ☐ |
| Alice-Grok | | | ☐ | ☐ | ☐ | ☐ | ☐ |
| Alice-Gateway | | | ☐ | ☐ | ☐ | ☐ | ☐ |
| Alice-Router | | | ☐ | ☐ | ☐ | ☐ | ☐ |
| Alice-PM (보류) | | | ☐ | ☐ | ☐ | ☐ | ☐ |

## 8. 검증 결과 (D5–D7)

- **확인됨:** 다른 봇이 쓴 메시지의 `@멘션`도 `app_mention` 이벤트로 온다. Router → Claude 위임을 실연결로 검증했다(Legacy/01 "위임(handoff) 테스트").
- **확인됨:** 같은 매니페스트로 앱 4개를 만들고 설치했다(Legacy/01 "D3 앱 생성 완료").
- 참고: https://docs.slack.dev/reference/app-manifest/ , https://docs.slack.dev/apis/events-api/using-socket-mode/ , https://docs.slack.dev/reference/scopes/connections.write/

## 9. OWASP 대조 점검표

기준: OWASP Top 10 (2021), ASVS 4.0.3, Secrets Management Cheat Sheet, Secure Headers Project. 대상: `bot/` 패키지 + 이 절차. 이후 판(ASVS 5.0 등)과는 **대조하지 않았다**. 항목 번호가 다르므로 아래 번호를 그대로 옮기지 않는다.
상태: ✅ 구현·테스트됨 / 🟡 부분 / ⏳ 뒤 단계 / ➖ 해당 없음(운영 절차)

| 항목 | 기준 | 적용 | 상태 |
|---|---|---|---|
| 비밀 저장 | Secrets Mgmt §2.3, ASVS 6.4 | 저장 시 AES-256-GCM, 데이터 키 별도 파일(600), 평문 레거시 파일은 1회 이관 후 0으로 덮어쓰고 삭제. 임시파일→rename으로 읽기 가능한 순간 없음 | ✅ |
| 비밀 노출 최소화 | Secrets Mgmt §2.4, Top10 A02 | 상태·키 API·대시보드는 값 대신 HMAC-SHA256 지문 8자·길이만 반환. 응답·로그에 값이 없음을 테스트로 확인 | ✅ |
| 비밀 입력 경로 | Secrets Mgmt §2.2 | 루프백 대시보드(password 필드, autocomplete off) 또는 TTY(에코 없음). 채팅에 비밀값이 오면 `MSG_SECRET_IN_CHAT`으로 거절·폐기 안내 | ✅ |
| 비밀 수명 관리 | Secrets Mgmt §2.5 | 삭제 버튼·엔드포인트. 자동 로테이션은 없음 → 공급자 콘솔에서 수동 재발급 | 🟡 |
| 메모리 내 비밀 | Secrets Mgmt §2.6 | JS 문자열은 0으로 덮을 수 없음. 요청 처리 후 참조 해제만 함 | 🟡 (언어 한계) |
| 접근 제어 | Top10 A01, ASVS 4.1 | 워크스페이스·채널·사용자 허용 목록, 관리자 명령은 `ADMIN_USER_IDS`, 비어 있으면 거절. 관리 UI는 루프백 바인딩 + Host/Origin 검사 + CSRF 토큰. 터널 헤더 요청은 403 | ✅ (Access JWT는 ⏳ D8) |
| 인증 (Slack 측) | ASVS 2.10 | Socket Mode는 xapp 토큰으로 봇이 Slack에 접속(인바운드 포트 없음). HTTP 폴백은 서명 v0 + 타임스탬프 검증. 서명 비밀 없으면 전부 401 | ✅ |
| 암호 알고리즘 | ASVS 6.2 | AES-256-GCM(AEAD) + 무작위 IV 12B + AAD. 키 32B CSPRNG. HMAC-SHA256 지문. 자체 구현 없음(Node crypto) | ✅ |
| 전송 보안 | Top10 A02, ASVS 9.1 | 공급자·Slack API는 https 고정 기본값, `redirect: "error"`, 응답 크기 상한, 타임아웃. 로컬 치환(`ALLOW_LOCAL_MODEL_SUBSTITUTE`)만 http 루프백 허용 | ✅ |
| SSRF | Top10 A10 | 공급자 베이스 URL은 설정값 고정, Slack 메시지로 바꿀 수 없음. 리다이렉트 금지 | ✅ |
| 주입 | Top10 A03 | SQL은 전부 바인딩 파라미터. Slack 답글은 `toSafeSlackText`로 길이·제어문자 제한. 모델 지시(instructions)는 서버 조합, 사용자 텍스트는 user 메시지로만 전달 | ✅ |
| 안전하지 않은 설계 | Top10 A04 | 닫힘 기본(모의·실호출 금지·봇 꺼짐·소켓 금지·게시 금지), commit-before-ack, 직접 지정 봇의 자동 대체 금지, 예산 예약→정산 하드캡 | ✅ |
| 보안 설정 오류 | Top10 A05, ASVS 14.4 | CSP `default-src 'none'; script-src 'self'`(인라인 스크립트 제거), X-Frame-Options DENY, nosniff, no-store, no-referrer, COOP/CORP same-origin, Permissions-Policy. 컨테이너 read_only·cap_drop ALL·no-new-privileges·non-root·루프백 포트 | ✅ |
| 취약 구성요소 | Top10 A06, A08 | 런타임 의존성 0개(Node 내장만). 선택 SDK `@slack/socket-mode` 3.2.1 고정 핀. 이미지 `node:24-bookworm-slim` | 🟡 (SBOM·취약점 스캔은 D9) |
| 식별·인증 실패 | Top10 A07 | 대시보드에는 로그인 없음 → 루프백 전용이 유일한 경계. 터널 공개 전 Cloudflare Access 필수 | ⏳ D8 |
| 로깅·모니터링 | Top10 A09, ASVS 7.1 | 로그는 이벤트명·이벤트 ID·오류 분류·카운터만. 메시지 본문·비밀값·토큰 미기록. 테스트 로그에서 가짜 비밀 0건 확인 | ✅ |
| 데이터 보호 | ASVS 8.3 | 메시지 본문은 SQLite에 TTL 보관(`cleanupExpired`). 백업(`VACUUM INTO`)에는 비밀 파일 미포함. 컨테이너 볼륨은 호스트 로컬 | 🟡 (DB 자체 암호화 없음) |
| 서비스 간 신뢰 | ASVS 2.10.4 | 봇 발신 멘션은 `HANDOFF_ACCEPT_BOT_IDS` 허용 목록만 잡으로 수신, 봇 발신 명령은 무조건 무시(루프 차단) | ✅ |
| 운영 절차 | Secrets Mgmt §4 | 토큰은 사용자가 Slack 화면에서 직접 발급, 레포·Drive·시트에는 ID만 기록. 커밋·푸시·배포는 매번 승인 | ➖ (절차) |

남은 보안 작업: D8 Cloudflare Access JWT 검증 후에만 터널 공개, D9 이미지 취약점 스캔·Docker secret 마운트·DB 암호화 여부 결정, 공급자 키 로테이션 주기 정하기.

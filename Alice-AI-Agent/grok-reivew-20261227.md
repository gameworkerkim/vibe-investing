# Grok 리뷰 — Alice AI Agent 보안·서비스 구동 (2026-12-27)

| 항목 | 내용 |
|---|---|
| 리뷰 시각 | 2026-12-27 12:10 KST |
| 대상 원격 | https://github.com/gameworkerkim/vibe-investing (`main` @ `095e0677`) |
| 대상 코드 | `Alice-AI-Agent/bot/`, `Alice-AI-Agent/doc/` |
| 사용자가 지정한 로컬 작업 | `~/Documents/Skydive/alice-bot-work-20261226` |
| 사용자가 지정한 모의 작업 | `~/Documents/Skydive/alice-bot-work-20261226/Alice-AI-Agent/mock-rehearsal` |
| 요구 | Slack에서 각 LLM 봇에 명령을 내리고, iMac이 서비스를 제어하며, Slack 봇이 iMac의 Claude · OpenCode · ChatGPT에 개발 작업을 지시·분담할 수 있어야 함 |
| 관점 | 보안, 서비스 구동·운영 |
| 판정 | **현재 운영 중인 4봇 Slack API 경로는 개인 운영용으로 경계가 분명하다. 요구한 “iMac 코딩 CLI 제어·분담”은 설계만 있고 구현·구동되지 않았다.** |

이 문서는 토큰·API 키·서명 비밀을 적지 않는다. Slack 워크스페이스·앱·사용자 ID도 반복하지 않는다.

---

## 1. 이번 리뷰가 본 것과 보지 못한 것

### 본 것

- GitHub `main`의 `Alice-AI-Agent/` 전체. 2026-12-27 기준 봇 패키지, compose, 역할 파일, 문서 01–07.
- 수신 게이트, 비밀 저장, 관리 HTTP, 예산, handoff 게시, 백업, Access JWT 원격 리스너 코드.
- 문서에 적힌 D1–D9 운영 기록과 D12(`!dev`) 설계안.

### 보지 못한 것

- iMac 실기. 이 리뷰 환경에는 `~/Documents/Skydive/alice-bot-work-20261226`가 없다.
- 연결된 MacBook Air를 읽기 전용으로 확인했을 때, 그 경로와 `mock-rehearsal`, 로컬 `Alice-AI-Agent` 디렉터리가 없었다. `~/Documents/Skydive`에는 K-Verified PM 이식 패키지와 iMac 인수인계 메모만 있었다.
- iMac에서 컨테이너가 지금 떠 있는지, `.env` 스위치가 문서와 같은지, 볼륨 권한이 600인지.
- `mock-rehearsal/` 소스. 문서 01은 이 폴더를 **미커밋·배포 불가 합성 모의**로 적고, README는 `*-rehearsal/`를 커밋 대상이 아니라고 한다. Git에도 없다.
- Docker 테스트 104건. 이 리뷰 환경에는 Docker가 없어 재실행하지 못했다. 통과 여부는 저장소 문서의 기록을 인용한다.

따라서 **코드·문서 기준의 정적 리뷰**다. iMac 런타임 실측이 아니다.

---

## 2. 요구사항 대비 현재 상태

사용자가 요구한 제어 평면은 두 층이다.

1. Slack에서 봇을 멘션하면 iMac의 해당 LLM이 답하고, iMac이 봇 프로세스·예산·중지를 제어한다.
2. Slack 봇이 iMac의 **Claude Code, OpenCode, ChatGPT(Codex CLI)** 에 개발 명령을 내리고 일을 나눈다.

| 요구 | 현재 | 근거 |
|---|---|---|
| Slack → iMac 봇 | **동작한다고 문서화됨.** Socket Mode, 봇 4개, 공급자 HTTP API | `bot/README.md`, doc/01 D5–D7, doc/05 |
| 봇마다 역할·직접 지시 | **구현됨.** `@Alice-Claude` 등은 자기 공급자만 호출 | `events.ts`, `providers/` |
| iMac이 서비스 제어 | **부분.** 루프백 대시보드, `!stop`/`!start`, compose `restart: unless-stopped` | `server.ts`, `compose.yaml` |
| Slack → Claude/OpenCode/ChatGPT CLI | **미구현.** 코드에 `!dev`, 러너, worktree 실행 경로 없음 | `doc/07`, `doc/02` D12 |
| 개발 분담 | **미구현.** `!handoff`는 다른 **채팅 봇**에게 한 홉 넘길 뿐, CLI 작업을 쪼개 배정하지 않음 | `commands.ts` |
| GPT/ChatGPT 봇 | **보류.** `alice-gpt`는 `profiles: [held]`, 429 원인 미확인 | `compose.yaml` |

지금 Slack에서 되는 일은 “각 API 모델에게 질문하고, 관리자가 봇을 끄고, 허용 사용자가 다른 봇에게 한 번 넘기는 것”이다. iMac 위의 코딩 CLI를 움직이거나 저장소를 고치는 일은 아직 없다.

역할 파일도 그 경계를 지킨다. `roles/claude.md`는 저장소·배포·외부 전송을 사용자가 따로 실행한다고 전제하고, 실행하지 않은 결과를 단정하지 말라고 한다.

---

## 3. 현재 아키텍처

```text
Slack 워크스페이스
  @Alice-Claude / @Alice-Grok / @Alice-Gateway / @Alice-Router
        │  Socket Mode (iMac → Slack wss, 인바운드 없음)
        ▼
iMac  Docker Compose  alice-bots
  127.0.0.1:8811  alice-claude        → api.anthropic.com
  127.0.0.1:8812  alice-grok          → api.grok.com
  127.0.0.1:8813  alice-opengateway   → apis.opengateway.ai
  127.0.0.1:8814  alice-openrouter    → openrouter.ai
  (held)          alice-gpt :8815     → api.openai.com
        │
        ├─ 봇마다 SQLite 볼륨, AES-256-GCM 비밀, 일일 예산
        └─ 127.0.0.1 관리 UI. 원격 리스너 1881x는 ACCESS_* 가 비어 꺼짐
```

처리 순서: 멘션 → 팀·앱·채널·사용자·봇 게이트 → **SQLite 커밋 후 ack** → 큐 → 예산 예약 → 공급자 호출 → 정산 → 스레드 답글.

이 구조는 채팅 봇으로는 맞다. 코딩 CLI 제어에는 호스트 파일시스템·로그인 세션·git이 필요해서, 지금 컨테이너 격리와 충돌한다. 그 충돌은 doc/07이 이미 적어 두었다.

---

## 4. 보안 리뷰

심각도: **High** 즉시 막아야 할 노출, **Medium** 운영 전에 닫을 구멍, **Low** 경화·정리, **Info** 확인된 방어 또는 범위 밖.

이전 저장소 기록(2026-12-27)은 High 0, Medium 2·Low 7 수정 완료라고 한다. 이번 리뷰는 그 수정이 코드에 남아 있는지 다시 읽었고, **코딩 CLI 위임이 없는 현재 범위**에서 High로 올릴 원격 코드 실행 경로는 찾지 못했다. 아래 Medium은 “채팅 봇을 iMac에서 계속 켜 두는 운영”과 “앞으로 CLI를 붙일 때” 기준으로 남긴다.

### 4.1 확인된 방어

| 항목 | 확인 |
|---|---|
| 인바운드 0 | Socket Mode 아웃바운드. HTTP `/slack/events`는 코드만 있고 공개하지 않음 |
| 허용 목록 | 팀·앱·채널·사용자. 비어 있으면 `allowlists_not_ready`로 무시. 선두 멘션 필수 |
| 커밋 후 ack | `ingress/receiver.ts`: 저장 실패 시 ack 없음. HTTP 폴백은 실패 시 503 |
| 실호출 닫힘 | `PROVIDER_MOCK` 기본 true, `ALLOW_LIVE_PROVIDER` 기본 false, 단가·일예산·토큰한도·출력상한이 없으면 `liveCallsAllowed` false |
| 비밀 | `runtime.secrets.enc` AES-256-GCM, 데이터 키 별도 파일, 둘 다 0600 전제. 대시보드는 지문만 |
| 채팅 속 비밀 | `looksLikeSecret`이면 모델에 넣지 않고 거절 문구 |
| 로그 | JSON 한 줄, 토큰 패턴 마스킹. 메시지 본문 없음 |
| handoff 루프 | 봇 발신 명령 거부. 살아 있는 선두 멘션은 `!handoff` 작업에만 허용. 모델 출력의 `<@봇>`은 이스케이프 |
| 컨테이너 | 이미지 `USER node`, read-only, `cap_drop: ALL`, `no-new-privileges`, 메모리 512m, pids 256, 포트 `127.0.0.1` 게시 |
| 원격 관리 | `ACCESS_PORT` 없으면 리스너 없음. 켜면 JWT 필수, 라우트 9개만. 키·채팅·역할 쓰기 없음 |
| 터널 헤더 | 로컬 리스너에서 CF 헤더가 있으면 `/health`와 서명된 Slack 경로 외 403 |
| 백업 | SQLite 온라인 복사 + `runtime.secrets.enc`. **데이터 키는 넣지 않음** |
| 커밋 게이트 | 루트 `.githooks` + `scripts/security_precommit.py`. `.env`·키·비밀 저장소 경로 차단 |

HTTP 서명 검증(`slack-verify.ts`)은 비밀이 비면 실패하고, 5분 스큐, HMAC-SHA256이다. Socket Mode가 1차 경로여도 폴백이 열려 있을 때를 위한 닫힘이 있다.

### 4.2 Medium

#### M1. 로컬 관리 API에 프로세스 인증이 없다

`security.ts`는 Host·Origin이 인증이 아니라고 스스로 적는다. 로컬 리스너(881x)는 루프백 Host와 CSRF 이중 제출만 본다. iMac에서 사용자 권한으로 도는 다른 프로세스, 브라우저 확장, 앞으로 붙일 코딩 CLI는 다음에 닿을 수 있다.

- `POST /api/admin/keys` 키 저장·삭제
- `POST /api/admin/bot`, `/api/admin/stop`
- `POST /api/admin/role`
- `POST /api/chat` (봇이 켜져 있으면 유료 호출)
- `GET /api/admin/keys` 지문·길이

CSRF 토큰은 `GET /api/csrf`로 같은 루프백에서 받을 수 있다. 브라우저 CSRF는 막지만, 로컬 프로세스 인증은 아니다.

**권고:** 관리 API에 루프백 전용 운영자 토큰(0600 파일)을 추가한다. doc/07이 러너에 요구한 방식과 같다. CLI 러너를 붙이기 **전에** 넣는 편이 안전하다.

#### M2. 데이터 키와 암호문이 같은 볼륨에 있다

기본 경로는 `DATA_DIR/runtime.secrets.enc`와 `DATA_DIR/runtime.secrets.key`다. 백업은 키를 빼지만, 볼륨이나 iMac 디스크가 열리면 둘 다 있다. `SECRETS_KEY_FILE`로 키를 밖으로 빼는 절차는 doc/05에만 있고 compose에는 아직 없다.

**권고:** 승인 후 봇별 키를 `~/.alice-keys/` 같은 볼륨 밖 0600 경로로 옮기고, Time Machine·iCloud 동기화에서 제외한다.

#### M3. 백업이 라이브 데이터와 같은 볼륨이다

기본 `BACKUP_DIR=/data/backups`. 볼륨 삭제·손상 시 백업도 같이 사라진다. 키는 빠져 있어도 대화·역할·사용량 장부는 복구되지 않는다.

**권고:** 봇별 백업 볼륨 분리 후, 외장 매체로 주기 복사.

#### M4. Slack 대화 전문이 SQLite에 남는다

`jobs.question`, `turns.user_text`, `turns.assistant_text`에 본문이 저장된다. TTL 정리는 있으나, 비밀 패턴에 안 걸린 내부 정보·미공개 코드는 평문으로 남는다. 볼륨은 컨테이너 전용이지만 iMac 디스크·백업 매체에는 남는다.

**권고:** 보존 기간을 운영 문서에 숫자로 고정하고, 백업 매체 암호화를 절차에 넣는다.

#### M5. `!handoff`가 관리자 전용이 아니다

기획 문서 01 §3.5는 `!handoff`를 관리자로 적었다. 현재 `bot/README.md`와 `commands.ts`는 **허용 사용자**에게 연다. 허용 사용자가 한 명이면 실질 차이는 작다. 허용 사용자를 늘리는 순간, 관리자가 아닌 사람이 다른 봇의 일일 예산을 쓸 수 있다.

**권고:** 허용 사용자를 늘리기 전에 `!handoff`를 `ADMIN_USER_IDS`로 되돌리거나, 대상 봇 예산을 별도 상한으로 묶는다.

#### M6. 공개 저장소에 Slack 운영 ID가 남아 있다

토큰은 검색되지 않았다. 다만 `doc/01`, `doc/02`에 워크스페이스·앱·봇·채널·사용자 ID가 있다. ID만으로 봇을 조작할 수는 없지만, 공개 레포에서 운영 대상을 특정하기 쉬워진다.

**권고:** 공개 문서의 실 ID를 자리표시자로 바꾸고, 실값은 iMac `.env`에만 둔다. 이미 푸시된 값은 회전할 비밀은 아니나, 채널·허용 사용자를 바꿀 때 문서를 같이 고친다.

#### M7. 코딩 CLI 위임을 지금 컨테이너에 바로 붙이면 High가 된다

현재 봇은 셸을 실행하지 않는다. Slack 텍스트는 질문이다. `!dev`가 호스트에서 `claude`/`opencode`/`codex`를 실행하는 순간, 프롬프트 주입이 곧 코드 실행이 된다. doc/07의 pull 러너·관리자 전용·worktree·푸시 분리 방향은 맞다. 다만 러너가 **로그인 사용자 계정**으로 돌면 격리는 OS 경계가 아니다.

**권고:** D12는 P2 전에 러너 전용 macOS 계정을 만든다. 허용 저장소 목록, 동시 1건, 푸시는 `!dev push` 후에만. 봇 컨테이너에 Docker 소켓이나 호스트 마운트를 주지 않는다.

### 4.3 Low

| ID | 내용 | 권고 |
|---|---|---|
| L1 | `compose.yaml`에 로그 로테이션이 없다. doc/05는 추가 예정으로 남겨 둠 | `json-file` `max-size`/`max-file` |
| L2 | 예산은 일일 상한만. 월 상한 없음 | 월 누계를 `!status`에 표시하거나 월 캡 추가 |
| L3 | `config.example.env`가 아직 평문 `runtime.secrets`를 안내. 실제 저장은 `.enc` | 예시 문구를 현재 저장 형식에 맞춤 |
| L4 | `server.ts` 주석이 “Access JWT 검증이 아직 없다”고 남아 있음. 원격 리스너에는 검증이 있음 | 주석을 현재 두 리스너 모델에 맞춤 |
| L5 | `doc/01` 머리말은 “미구현·미배포”인데 뒷부분은 D7 실운영 기록 | 문서 상태를 현재 운영에 맞게 고침 |
| L6 | compose가 `ACCESS_PORT`가 비어도 1881x를 게시 | 원격 리스너를 안 쓸 때는 포트 매핑을 빼거나, 매핑만 있고 프로세스는 안 뜬다는 점을 운영 메모에 고정 |
| L7 | `bindHostAllowed`가 컨테이너 내부용으로 `0.0.0.0`을 허용. 호스트 게시는 compose가 루프백으로 제한 | 호스트에서 Node를 직접 띄울 때는 `HOST=127.0.0.1`을 강제 |
| L8 | `.githooks`는 클론마다 `git config core.hooksPath .githooks`가 필요 | iMac 외 작업 머신에서도 동일 적용 여부 확인 |
| L9 | `POST /api/admin/keys/check`는 요청한 공급자 키를 그 봇 저장소에서 읽음. 문서상 일부 봇 대시보드에 쓰지 않는 공급자 키가 들어갔음 | 봇마다 자기 Slack 3종 + 자기 공급자 키만 남김 |
| L10 | `mock-rehearsal` 등 리허설 폴더가 로컬에만 있음. 재현·리뷰가 Git으로 안 됨 | D10에서 아카이브하거나 폐기. 배포 경로와 섞지 않음 |

### 4.4 Info

- 저장소에서 `xoxb-`/`xapp-`/`sk-ant-` 실토큰은 발견되지 않았다. 테스트 픽스처의 `xoxb-fake-local-token` 등은 가짜 값이다.
- GPT 봇 보류는 장애 은폐가 아니라 명시적 차단이다.
- `!price`는 키 없는 공개 목록만 조회하고, 명령 때만 나간다.
- MacBook Air 쪽 iCloud 공유 폴더에 권한 600의 키 파일 이름이 보였다. 값은 읽지 않았다. Alice 볼륨과 별개라도, 동기화 폴더에 키를 두는 습관은 M2와 같은 종류의 위험이다.

---

## 5. 서비스 구동 리뷰

### 5.1 기동 모델

문서상 기동 순서는 안전하다.

1. `compose.env.example`을 `.env`로 복사. ID만 채움.
2. `docker compose up -d --build` — 기본은 모의, 봇 꺼짐, 소켓 차단, 게시 금지.
3. `http://127.0.0.1:8811`–`8814/admin`에서 토큰 입력.
4. 봇마다 소켓 → 게시 → 단가·예산 → 실호출 순으로 스위치를 연다.

실연결 스위치가 봇별(`CLAUDE_*`, `GROK_*`, `GATEWAY_*`, `ROUTER_*`)로 나뉜 점은 한 봇만 시험하기에 좋다. `restart: unless-stopped`와 Docker Desktop 로그인 시 자동 시작이 재부팅 복귀 경로다.

### 5.2 구동 리스크

| 항목 | 상태 | 운영 영향 |
|---|---|---|
| 호스트 Node | 문서상 iMac에 없음. 실행은 컨테이너 | 호스트에 Node를 깔아 봇을 직접 띄우면 compose 격리가 빠짐 |
| 절전 | Socket Mode는 잠든 동안의 멘션을 재전송하지 않음 | 24시간 응답이 필요하면 절전 금지. 잠자기 유실은 재시도로 복구되지 않음 |
| FileVault | 재부팅 후 현장 로그인이 필요할 수 있음 | 정전 복구 시험을 한 번도 안 하면 아침까지 봇이 죽어 있을 수 있음 |
| 헬스 | `GET /health` → `{ok:true, productionReady:false}` | 프로세스 생존만 봄. 소켓 끊김·예산 소진은 `/api/admin/status` |
| 단일 워커 | 봇마다 큐 워커 1 | 한 작업이 막히면 그 봇의 다음 멘션이 대기. Retry-After는 60초로 잘림 |
| 로그 | `docker logs`만, 로테이션 미적용 | 디스크가 로그로 찰 수 있음 |
| 백업 | 대시보드 수동, 주 1회 권고 | 자동 cron 없음. 역할 변경 직후 백업이 빠지기 쉬움 |
| GPT | held 프로필 | PM 조정 역할이 비어 있음. 분담의 중심이 없음 |
| 기존 서비스 | 문서상 8790 K-Verified PM 보존 | 새 봇은 8811–8815만 사용. 포트 충돌 시 기존 서비스를 건드리지 말 것 |
| 코딩 CLI | 이 리뷰가 iMac PATH를 보지 못함. doc/07은 당시 세션에서 `claude`/`opencode`/`codex`를 못 찾았다고 기록 | CLI 위임 전에 로그인 셸에서 설치·로그인 확인이 선행 |

### 5.3 중지·복구

- 봇 단위: Slack `!stop` 또는 대시보드 긴급 중지. 중지 중 멘션은 저장 없이 무시되고, 관리자 `!start`만 통과.
- 프로세스 단위: `docker compose down`. 볼륨은 남음. `down -v`는 키까지 삭제.
- 소켓: 재연결 루프가 문서화되어 있음. 끊긴 동안의 미전달 멘션은 Socket Mode 특성상 유실될 수 있음.
- 큐: 리스·재시도·DLQ·재시작 복구가 스키마와 런타임에 있음. 전송 결과 불명은 `unknown`으로 남기고 자동 재전송하지 않음. 중복 과금·중복 게시를 막는 쪽으로 맞다.

### 5.4 관측

`!status`로 켜짐, 모의/실호출, 하드캡, 오늘 호출·토큰·비용을 볼 수 있다. 로그는 사유 코드 중심이라 장애 분류에는 충분하고, 사용자 질문 재현에는 부족하다. 재현이 필요하면 DB TTL 안의 turns를 로컬에서만 본다.

---

## 6. 요구한 “Slack → iMac CLI 개발 분담” 공백

doc/07 설계는 요구와 방향이 같다.

- 봇 컨테이너는 지금처럼 Slack과 API만 상대한다.
- 호스트 러너가 루프백에서 작업을 **당겨** 간다.
- `!dev`는 관리자만.
- worktree 격리, main 직접 커밋 없음, 푸시는 별도 명령.
- Router만 `!dev`를 받아 큐를 한곳에 모은다.
- `!dev plan`으로 하위 작업을 제안하고, 승인 후에만 실행.

구현은 없다. 그래서 현재 Slack 봇은 Claude **API**에게 코드 초안을 물을 수는 있어도, iMac의 Claude Code가 저장소를 고치게 할 수는 없다. OpenCode·ChatGPT/Codex도 같다.

구현 전에 닫을 것:

1. **러너 전용 macOS 계정.** 일상 로그인 계정으로 CLI를 돌리면 메일·브라우저·기존 토큰과 권한이 겹친다.
2. **CLI 실체 확인.** 사용자 셸에서 `claude`, `opencode`, `codex` 위치·버전·로그인. ChatGPT 데스크톱 앱은 Codex CLI와 다르다.
3. **저장소 허용 목록.** 기본은 `vibe-investing` 하나.
4. **권한 파일.** Claude는 worktree 전용 설정, OpenCode는 루트 `opencode.json`의 `bash: allow` / `git: ask`를 러너용으로 더 좁힘. 지금 루트 설정은 셸을 넓게 허용한다.
5. **비밀 환경 제거.** 러너에 `*_API_KEY`를 넣지 않고 CLI 자체 로그인을 쓴다.
6. **관리 API 토큰(M1).** 러너와 다른 로컬 프로세스를 구분한다.
7. **분담은 실행이 아니라 계획 승인.** `!dev plan` → 사람이 `!dev run`. 모델이 스스로 여러 CLI를 동시에 띄우지 않게 한다.

이 순서를 건너뛰고 Slack 메시지에서 바로 CLI를 호출하면, 현재 채팅 봇의 Medium 이하 위험이 High로 바뀐다.

---

## 7. `mock-rehearsal`에 대해

문서 01 기준 `mock-rehearsal`은 역할 바인딩, 장애 시 위임 순서, 봇 분리 정체성, 예산 원장, outbox 상태기계를 **합성 데이터로** 검증한 폴더다. 설계 검증용이며 배포 불가로 적혀 있다.

이번 리뷰에서 그 폴더를 열지 못했다. MacBook Air의 지정 경로에도 없었다. GitHub `Alice-AI-Agent/`에도 없다. 따라서 mock-rehearsal의 100/100 통과 기록은 문서 인용일 뿐, 이번 리뷰가 재실행한 결과가 아니다.

운영 판단은 커밋된 `bot/`을 기준으로 한다. 리허설 폴더를 iMac에 남겨 둘 경우, 실봇 볼륨·`.env`와 섞이지 않게 분리하고, 그 안의 옛 `runtime.secrets` 평문 경로를 쓰지 않는다.

---

## 8. 우선순위

운영을 유지한 채 할 일:

1. iMac에서 절전 금지, FileVault 재부팅 복구 1회, `docker compose ps`와 8811–8814 `/health` 확인.
2. 봇별 대시보드에서 **쓰지 않는 공급자 키 삭제**(L9).
3. 키 파일 볼륨 밖 분리, 백업 볼륨 분리(M2, M3). 승인 후 compose 변경.
4. 로그 로테이션(L1).
5. 공개 문서의 Slack 실 ID 정리(M6).
6. 로컬 관리 API 토큰(M1).

CLI 분담을 시작하기 전:

7. doc/07 §9 결정(허용 저장소, CLI 로그인, 승인 모델, 푸시, 상한, 전용 계정 시점).
8. 러너 전용 계정(M7).
9. P2: `!dev` 큐와 echo 러너만. 모델 호출·파일 변경 없음.
10. 그다음 읽기 전용 Claude, 그다음 worktree 쓰기, 그다음 OpenCode·Codex, 마지막에 `!dev plan` 분담.

하지 말 것:

- 봇 컨테이너에 호스트 저장소·Docker 소켓 마운트
- Slack 공개 채널에서 `!dev` 허용
- 터널로 881x 관리 UI 공개
- `down -v`를 일반 재시작 절차로 사용

---

## 9. 결론

Alice 봇의 **현재 커밋된 런타임**은 가정용 iMac에서 개인 Slack 봇을 돌리기 위한 닫힘 기본값, 루프백 관리, 공급자 분리, 예산 하드캡, 커밋 후 ack를 갖추고 있다. 원격에서 호스트를 여는 경로는 정책상 꺼져 있다.

다만 사용자가 요구한 서비스 구동의 핵심, 즉 **Slack이 iMac의 Claude · OpenCode · ChatGPT 코딩 에이전트에 일을 시키고 나누는 제어**는 아직 없다. 지금은 네 개의 API 채팅 봇과, 그 다음 단계의 설계 문서만 있다.

`mock-rehearsal`은 지정 경로가 이번 리뷰 머신과 연결된 MacBook에 없었고 Git에도 없어, 그 폴더 자체의 보안 실측은 하지 못했다. iMac에서 해당 경로를 다시 열어 주면 모의 코드와 실봇의 차이를 이어서 대조할 수 있다.

**종합:** 채팅 봇 운영은 조건부 가능(위 Medium 운영 항목을 닫을 것). 코딩 CLI 위임은 설계 승인·전용 계정·관리 API 인증 전에는 켜지 말 것.

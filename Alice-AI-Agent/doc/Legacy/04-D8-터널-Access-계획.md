# D8 — Cloudflare Tunnel + Access 계획 (2026-12-27, 생성 전)

> **구버전.** 현재 기준은 [상위 폴더](../README.md)를 본다.

> **문서 상태: 기록·보류 (기준일 2026-12-27).** 외부 노출은 추진하지 않는다. §1의 터널 현황만 참고한다.

> **2026-12-27 정책 변경**: 외부 노출(터널 경로·Access 앱·Public Hostname)은 [06-네트워크-접속-정책.md](../06-네트워크-접속-정책.md)에 따라 추진하지 않는다. 이 문서의 앱 측 JWT 검증 설계(§2.1·§3)와 코드는 유지하되 `ACCESS_*`를 비워 비활성 상태로 둔다. §1.1의 터널 소유 확인 결과는 기록으로 남긴다.

> 상태: **계획만**. 이 문서의 어떤 단계도 아직 실행하지 않았다. 터널·DNS·Access 앱·launchd 변경은 각각 실행 시점에 사용자 승인이 필요하다. 비밀값(터널 토큰, cert.pem, Access 서비스 토큰)은 이 문서와 레포에 적지 않는다.

## 1. 현황 (2026-12-27 iMac에서 확인)

| 항목 | 확인 결과 |
|---|---|
| cloudflared | `/opt/homebrew/bin/cloudflared` 2026.12.2 |
| 로그인 상태 | `~/.cloudflared` 없음 → `cloudflared tunnel login` 미실행, cert.pem 없음 |
| **실행 중인 터널** | **있음.** launchd 시스템 데몬 `com.cloudflare.cloudflared`(root)가 `tunnel run --token-file /Library/Application Support/com.cloudflare.cloudflared/token`로 2026-12-26 19:36 KST부터 실행 중. 터널 ID `<터널 ID>`, QUIC 4연결(icn) |
| 그 터널의 설정 | **원격 관리형**(대시보드 토큰 방식). 로컬 config.yml 없음. 로그에 "No ingress rules were defined … 503 for all incoming HTTP requests" → 현재 공개 호스트명 0개, 아무것도 노출되지 않음 |
| 봇 서버 쪽 | `server.ts`: `cf-access-jwt-assertion`/`cf-connecting-ip`/`cf-ray` 중 하나라도 있으면 `/health`·`/slack/events` 외 전부 403 `tunnel_blocked`. Access JWT 검증 코드 **없음** |
| 기존 서비스 | K-Verified PM portable 127.0.0.1:8790(보존 대상). 이 터널이 K-Verified용으로 만들어졌는지는 iMac에서 확인 불가(대시보드에서 확인 필요) |

기획 문서 01 §5는 "로그인 → `tunnel create alice-imac` → 로컬 config.yml" 방식을 썼으나, 이미 원격 관리형 터널이 돌고 있으므로 **그 방식은 쓰지 않는다**(cert.pem·자격증명 JSON을 새로 디스크에 만들 이유가 없고, 데몬 2개가 충돌한다).

## 1.1 터널 소유 확인 결과 (2026-12-27, 사용자 읽기 전용 확인)

| 항목 | 결과 |
|---|---|
| 계정 | Cloudflare One 계정 1개(사용자 본인 계정). 같은 계정 Domains에 **vibequant.cc 활성** |
| 터널 | `<터널 ID>` 이름 **<터널명>**, 정상, 활성 복제본 1, cloudflared 2026.12.2 darwin_arm64, 호스트 <iMac 호스트명>(이 iMac) |
| 경로 | 통합 경로 탭·개요 모두 **구성된 경로 0개**(새 UI는 Public Hostname과 Private Network를 한 탭으로 합침 → 둘 다 없음). 로컬에도 config.yml 없음(§1) |
| Access 앱 | 없음(첫 앱 추가 안내만 표시) |
| 생성 | 감사 로그: 사용자 본인 계정, 대시보드 작업, **2026-12-26 19:27:46 KST**. iMac 데몬 첫 기동은 19:36 KST → 생성 후 9분 뒤 커넥터 설치, 서로 다른 이벤트라 시각 차이는 자연스러움 |
| 변경 | 없음(설정 저장·토큰 복사/재발급·경로 변경 안 함) |

판단: 소유(본인 계정·vibequant.cc 존)와 비어 있음(경로 0, 로컬 ingress 없음)은 확인됨. **만든 의도는 기록이 없어 단정 불가**(IMAC-STAGING-HANDOFF의 "터널 구성됨" 보고와 시점이 맞아 이 프로젝트용으로 만들었을 가능성이 높지만, 사용자 확인 필요). 사용자 요청에 따라 **재사용·외부 노출 보류**.

노출 없이 할 수 있는 검증: (a) 팀 도메인(Zero Trust Settings → Custom Pages의 team domain)만 알면 공개 JWKS `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`를 읽어 키 형식(kid/RSA/RS256)이 구현과 맞는지 확인 가능. (b) 실제 Access 발급 JWT 검증은 Access 앱 + 호스트명이 있어야만 가능 → 최소 노출은 "호스트명 1개(claude) → 18811, Access 정책 선적용" 상태에서의 첫 요청이며, 그 전 단계는 없다. 따라서 §4-4 전까지의 상태는 "코드 준비 완료"로 유지한다.

## 2. 결정 제안

| # | 결정 | 제안 | 이유 |
|---|---|---|---|
| 1 | 터널 | **기존 터널 <터널 ID> 재사용.** 대시보드에서 Public Hostname만 추가 | 새 자격증명 0개, 데몬 변경 0, 롤백은 호스트명 삭제로 끝 |
| 2 | 호스트명 | 봇별 서브도메인 `claude.alice.vibequant.cc`, `grok.…`, `gateway.…`, `router.…` | 경로 분기는 앱에 BASE_PATH가 필요하고 CSP/정적 경로가 꼬임. 서브도메인은 코드 변경 없음 |
| 3 | 노출 범위 | `/admin` 읽기 + 봇 on/off + 긴급중지만. `/api/admin/keys*`, `/api/admin/keys/check`, `/api/chat*`, `/api/admin/role` POST, `/api/admin/slack/identity`는 터널 경유 시 **항상 403** | 키 입력·모델 호출·역할 변경은 iMac 앞에서만 |
| 4 | Access 정책 | 앱 4개(또는 와일드카드 `*.alice.vibequant.cc` 1개), Allow: Emails = 사용자 1명, One-time PIN, 세션 24h, 국가 제한 KR(선택) | 사용자 1명 전용 |
| 5 | 앱 측 검증 | Cloudflare 헤더만 믿지 않고 `Cf-Access-Jwt-Assertion`을 **팀 JWKS로 서명·aud·exp·iss 검증**. 검증 실패·키 조회 실패·설정 누락은 전부 403 | Host/Origin/CF 헤더는 인증이 아님(01 §2.3) |
| 6 | Events API 폴백 | **이번에 안 함.** `slack.alice.vibequant.cc` 호스트명을 만들지 않음 | Socket Mode 4/4 정상. 공격면만 늘어남 |
| 7 | 8790 등 | 터널 호스트명에 8790·8791·18795·18796 절대 추가 안 함 | 기존 서비스 보존 |

대시보드 작업 전 확인할 것: 터널 <터널 ID>이 **어느 Cloudflare 계정·존**에 속하는지(vibequant.cc 존이어야 서브도메인 CNAME이 자동 생성됨). 다른 용도의 터널이면 호스트명을 섞지 않고 신규 터널(아래 대안)을 쓴다.

## 2.1 계획 변경 (2026-12-27, 코드 단계 전 검토)

처음 계획은 같은 포트(881x)에서 `Cf-*` 헤더 유무로 "터널 경유"를 판정하고, 헤더가 있을 때만 JWT를 요구하는 것이었다. 이 판정은 **신뢰할 수 없는 입력(Host·Origin·CF 헤더)에 의존**한다: 헤더가 누락·위조되거나 cloudflared 설정이 바뀌어 헤더가 빠지면 터널 요청이 로컬 권한(키 저장·채팅·역할 변경)으로 폴백할 수 있다. 그래서 **신뢰 경계를 포트로 분리**했다.

| 리스너 | 포트 | 누가 접속 | 권한 판정 |
|---|---|---|---|
| 로컬 | 881x (8811–8814, **매핑 불변**) | iMac 브라우저 | 기존 그대로: 루프백 Host/Origin 검사 + CF 헤더 보이면 `/health` 외 전부 403. JWT는 **무시**(있어도 권한 없음) |
| 원격 | 1881x (18811–18814, 127.0.0.1에만 공개) | 터널 ingress만 | **모든 요청**에 유효한 Access JWT 필수. Host·Origin·CF 헤더는 권한 판정에 쓰지 않음. 허용 라우트 표 외 전부 403. 로컬 권한으로 떨어지는 경로 없음 |

결과: 터널이 실수로 881x를 가리키면 기존 규칙으로 403, 1881x에 헤더 없이 도달해도 JWT가 없으면 403. 어느 쪽도 "헤더가 없으니 로컬"이 되지 않는다. 터널 Public Hostname은 **반드시 `http://127.0.0.1:1881x`**를 가리킨다.

## 3. 앱 코드 변경 — 구현 완료 (2026-12-27, env 비움 상태로 재기동, 노출 없음)

새 env (기본 비움 = 원격 리스너 없음, 동작 변화 없음):

| env | 뜻 | 예 |
|---|---|---|
| `ACCESS_PORT` (봇별 `CLAUDE_ACCESS_PORT` 등) | 원격 리스너 포트. 비우면 리스너를 열지 않음 | 18811 / 18812 / 18813 / 18814 |
| `ACCESS_TEAM_DOMAIN` | Zero Trust 팀 도메인(형식 검증) | `<team>.cloudflareaccess.com` |
| `ACCESS_AUD` (봇별 `CLAUDE_ACCESS_AUD` 등) | Access 앱의 Application Audience 태그(hex 32–128자) | 봇별로 다름 |
| `ACCESS_ALLOWED_EMAILS` | JWT `email` 클레임 허용 목록(소문자 비교) | 사용자 이메일 1개 |

`ACCESS_PORT`가 있는데 나머지 셋 중 하나라도 비면 **기동 거부**(`access_config_incomplete`). 보호 없는 원격 리스너는 절대 열리지 않는다.

구현 파일: `src/access.ts`(AccessVerifier, 라우트 표), `src/config.ts`(ACCESS_* 파싱·검증), `src/server.ts`(로컬/원격 핸들러 분리, 원격 전용 CSRF 토큰, Secure 쿠키, 원격 status에서 keys 제거), `public/admin.{html,js}`(원격 세션 배지, 키·공급자 확인·역할 섹션 숨김), `compose.yaml`(ACCESS_* env, `127.0.0.1:1881x:1881x` 매핑 추가, 881x 불변), `tests/access.test.ts`.

검증 규칙(모두 fail-closed): 헤더 없음/형식 오류/`alg`≠RS256/`kid` 미지/JWKS 조회 실패(캐시 없음)/서명 불일치/`iss`≠`https://<team>`/`aud` 불포함/`exp` 경과/`nbf`·`iat` 미래(60초 허용)/`email` 없음·미허용 → 403 `access_denied`, 로그에는 사유 코드만. JWKS는 10분 캐시, 재조회는 60초에 1회, 5초 타임아웃, 리다이렉트 거부.

허용 라우트(정확한 메서드+경로만, `%`·`\`·`//`·끝 슬래시 변형 거부): `GET /health /admin /static/admin.js /api/csrf /api/admin/status /api/admin/usage /api/admin/role`, `POST /api/admin/bot /api/admin/stop`. 키·채팅·역할 쓰기·identity·`/slack/events`·chat 페이지는 403 `tunnel_blocked`.

테스트(오프라인, RSA 키쌍·JWKS 모킹): 단위 — 정상/만료/nbf/aud/iss/서명 위조/alg none·HS256/kid/이메일 없음·미허용/JWKS 실패·500·빈 목록/캐시 재사용/미설정/불완전 env 기동 거부/라우트 변형 21종. 통합 — env 비움 시 원격 리스너 없음·로컬 규칙 불변(위조 CF 헤더 403, 위조 Host 403, Host 없음 400), 원격 리스너에서 토큰 없음·위조 헤더·루프백 Host·토큰 불량 5종 403, 유효 토큰 시 허용 라우트 200·keys 제거·CSP·Secure 쿠키·on/off·긴급중지, 로컬 CSRF 토큰 교차 사용 403, 민감·변형 경로 18종 403, 로컬 포트는 JWT 무시. 전체 **88/88**.

### 3.1 원래 설계 항목(참고)

동작:

1. `viaTunnel(req)`가 참이면 `Cf-Access-Jwt-Assertion` 필수. 없으면 403.
2. JWT 헤더 `kid`로 `https://<team>/cdn-cgi/access/certs` JWKS에서 공개키 선택(RS256). `node:crypto` `createPublicKey({key: jwk, format: "jwk"})` + `verify`. 의존성 추가 없음. JWKS는 10분 캐시, 조회 실패 시 캐시 없으면 403(fail-closed).
3. 클레임: `aud`에 `ACCESS_AUD` 포함, `iss === https://<team>`, `exp > now`, `nbf/iat` 허용 오차 60초, `email ∈ ACCESS_ALLOWED_EMAILS`.
4. 통과 시 터널 허용 라우트 표만 통과: `GET /`, `/admin`, `/static/admin.js`, `/api/admin/status`, `/api/admin/usage`, `/api/admin/role`(GET), `POST /api/admin/bot`, `POST /api/admin/stop`. 그 외는 403 `tunnel_blocked`(현재와 동일).
5. 터널 경유 POST는 기존 CSRF 토큰·쿠키 검사를 그대로 요구하고, 쿠키에 `Secure`를 붙인다(루프백 http에서는 생략).
6. 로그: `access_denied {reason}`(이메일·토큰 값 없음), `access_ok {sub 해시 8자}`.
7. admin.html에 "원격(Access) 세션" 배지 표시, 키 설정 섹션은 터널 경유 시 숨김(서버 403이 1차 방어, UI는 안내용).

테스트(오프라인): 테스트 안에서 RSA 키쌍 생성 → JWKS 모킹 → 정상/만료/aud 불일치/다른 이메일/서명 위조/JWKS 실패/허용 외 경로 7건. `viaTunnel`+JWT 없는 요청 403 유지.

## 4. 실행 절차 (각 단계 승인 ✋)

| 순서 | 누가 | 작업 | 승인 |
|---|---|---|---|
| 0 | Claude | ✅ 2026-12-27 §3 코드 + 테스트 구현, 이미지 재빌드, env 비운 채 4봇 재기동. 상태 `access.listener=false`, 1881x 연결 거부, 로컬 회귀(위조 CF 403·keys 200·위조 Host 403) 확인 | 완료 |
| 1 | 사용자 | Zero Trust 대시보드 → Networks → Tunnels에서 `<터널 ID>`의 계정·존·용도 확인 | ✋ 결과 공유(ID만) |
| 2 | 사용자 | Access → Applications → Self-hosted 4개(또는 와일드카드 1개): 도메인 `claude.alice.vibequant.cc` 등, 세션 24h, 정책 Allow Emails=본인, 로그인 방법 One-time PIN. 각 앱의 **AUD 태그**를 복사 | ✋ AUD는 비밀 아님, `.env`에 기록 |
| 3 | Claude | `.env`에 `ACCESS_TEAM_DOMAIN`, `ACCESS_ALLOWED_EMAILS`, 봇별 `*_ACCESS_PORT=1881x`·`*_ACCESS_AUD` 설정, 4봇 재기동, 1881x에서 토큰 없이 403·로컬 881x 불변 확인 | 재기동 확인 |
| 4 | 사용자 | 터널 `<터널 ID>` → Public Hostname 추가: `claude.alice.vibequant.cc → http://127.0.0.1:18811`, grok→**18812**, gateway→**18813**, router→**18814**. **881x는 절대 넣지 않음.** HTTP Host Header 비움, No TLS Verify 불필요 | ✋ 외부 노출 시작 지점 |
| 5 | Claude+사용자 | 검증: (a) 외부(폰 LTE)에서 `https://claude.alice.vibequant.cc/admin` → Access 로그인 → 상태 표시 (b) `/api/admin/keys` → 403 (c) `/api/chat` → 403 (d) Access 로그에 기록 (e) 로컬 8811은 그대로 | — |
| 6 | 사용자 | 필요 없을 때 Public Hostname 4개 삭제 = 즉시 롤백 | — |

대안(터널 <터널 ID>이 다른 용도일 때): 대시보드에서 새 터널 `alice-imac` 생성 → 토큰을 **사용자가** `/Library/Application Support/com.cloudflare.cloudflared/alice-token`(600, root)에 저장 → 두 번째 launchd plist `com.cloudflare.cloudflared.alice`로 실행. 이 경우 지속 자격증명 1개가 디스크에 추가되므로 별도 승인.

## 5. 하지 않는 것 / 위험

- `cloudflared tunnel login`, `tunnel create`, `service install`은 실행하지 않는다(기존 데몬과 충돌, cert.pem 생성).
- `/Library/Application Support/com.cloudflare.cloudflared/token`은 읽지 않는다(root 600, 그대로 둔다).
- 터널 뒤에서 `Cf-Connecting-Ip` 등 헤더를 IP 허용 목록으로 쓰지 않는다(위조 가능한 신호를 인증에 쓰지 않음). 같은 이유로 헤더로 "터널 경유"를 판정해 권한을 나누지 않고 포트로 나눈다(§2.1).
- 1881x 포트도 127.0.0.1에만 공개되므로 iMac 밖에서는 터널로만 닿는다. iMac 안의 다른 프로세스가 1881x를 두드려도 JWT가 없으면 403.
- 미검증: 실제 Cloudflare가 발급한 JWT로는 아직 검증하지 않았다(JWKS 형식·`aud`·`iss`는 Cloudflare 문서 기준). §4-5 외부 검증 전까지 "배포 준비 완료"가 아니라 "코드 준비 완료"다.
- iMac 절전 시 Socket Mode·터널 모두 끊긴다 → D9에서 `caffeinate`/에너지 설정 결정.
- Access 세션 쿠키가 있는 브라우저를 다른 사람이 쓰면 on/off가 가능하다 → 세션 24h, 키·모델 호출은 어차피 차단.

## 6. 이 문서로 끝나는 것

D8 코드 단계(§3)는 승인 후 바로 구현 가능하고 env가 비어 있는 동안 동작 변화가 없다. 대시보드 단계(§4의 1·2·4)는 사용자가 직접 하며, 4번이 실제 외부 노출 시점이다.

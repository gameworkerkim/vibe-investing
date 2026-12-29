# AI 뉴스 허브

**뉴스의 다음 독자는 AI입니다. 그래서 먼저 확인합니다.**

뉴스를 문장 단위로 원문과 대조하고, 확인 상태·출처·정정 이력을 붙여 AI에게 전달한다. 원문을 대체하지 않고 출처로 연결하며, 학습은 별도로 동의받고, 제휴 기사의 이용료는 권리자에게 배분하는 것을 원칙으로 한다.

첫 서비스는 K-pop 팬덤과 한국 문화 팬이 AI 뉴스의 오류를 근거와 함께 수정하고, 검증된 기여에 포인트와 배지를 받는 참여형 뉴스 허브다. 운영 주체는 베타랩스(Betalabs Inc.).

- `Doc/`: 사업·제품·개발 기획서
- `DEPLOYMENT_TASKS.md`: Supabase + Cloudflare 배포 작업·설정 목록 (영문, 다른 LLM/엔지니어 실행용)
- `DEPLOYMENT_REVIEW.md`: 2026-12-29 UTC 배포 설정 관찰·검수 보고서와 재검수 체크리스트 (영문)
- `HANDOFF_TASKS.md`: Worker·Supabase·Cloudflare 구현 현황과 다른 LLM/운영자용 남은 작업 체크리스트 (영문)
- `QA-CHECKLIST.md`: 기능 체크리스트와 TDD 검수 리스트
- `src/`, `public/`, `test/`: 비운영 MVP
- 팬 화면: 기사 열람, 문장 단위 수정 제안, 내 기여(포인트·배지·알림) `/`
- 관리자 콘솔: 대시보드, 기사 등록·게시·철회·승인 되돌림, 검토 큐 필터, 출처 권리 관리, 포인트 원장, 신고 처리, 감사 로그, 구성원·설정 `/` 의 `#dash`, `#articles`, `#queue` 등
- LLM 고객사 페이지: 데이터 공급 제안, 검증 문장 샘플, 가격, 8주 실증, 문의 폼. 한국어·English·中文와 모바일·웹뷰 지원 `/partners`

## 실행

Node.js 22.18 이상이 필요하다. 외부 패키지는 없다.

    cp .env.example .env.local   # 로컬 관리자 이메일·비밀번호를 직접 채운다. 커밋하지 않는다.
    npm run seed
    npm run seed:local           # .env.local의 이메일·비밀번호로 로컬 관리자 계정 준비
    npm start

브라우저에서 http://127.0.0.1:8787 을 열고 `이메일 로그인`에서 로컬 관리자 계정으로 로그인하거나, 비운영 가상 계정을 고른다. 데이터는 `dev.sqlite`에 저장된다. 다른 위치나 포트는 `DB_PATH`, `PORT`로 정한다.
LLM 고객사 페이지는 http://127.0.0.1:8787/partners 이다.

## 보안

- `.env.local`, `dev.sqlite` 등 비밀값·로컬 데이터는 `.gitignore`로 제외한다. 실제 비밀번호·키를 저장소에 넣지 않는다.
- 로컬 비밀번호는 scrypt로 해시하고 비교는 타이밍 안전 방식으로 한다. 5회 연속 실패 시 10분 잠금.
- 세션 토큰은 해시만 DB에 저장한다. 로그아웃 시 삭제한다.
- Supabase Auth 연동 후 로컬 비밀번호 인증은 비활성화하고, service role key는 서버 비밀 저장소에만 둔다.
- 기능·TDD 검수 현황은 `QA-CHECKLIST.md`에 기록한다.

## 시험

    npm test
    npm run test:worker-runtime   # cached wrangler + isolated local D1 + mock auth; no download
    python3 test/browser_e2e.py
    python3 test/mfa_ui_e2e.py

브라우저 시험에는 Python Playwright와 Chromium이 이미 설치되어 있어야 한다.

## 구조

- `src/service.ts`: 상태, 권한, 근거, 포인트 규칙
- `src/db.ts`: 테이블과 수정 금지 제약
- `src/server.ts`: HTTP API. 127.0.0.1에서만 연다
- `src/draft.ts`: 외부 호출이 없는 모의 AI 초안
- `public/app.js`, `public/style.css`: 팬 화면과 관리자 콘솔
- `public/partners.html`, `partners.js`, `partners.css`: LLM 고객사 페이지 (ko/en/zh)
- `public/teaser.html`, `teaser.css`, `teaser.js`, `teaser-i18n.js`: Cloudflare 루트 소개 페이지(한국어·영어·중국어)
- `public/motion.js`, `flag-*.svg`: 소개 페이지와 `/LLMLab`이 함께 쓰는 움직임·언어 선택 코드와 국기
- `public/terms.html`, `terms-en.html`, `terms-zh.html`, `terms.css`: 데이터 이용약관 초안 `/terms`, `/terms/en`, `/terms/zh`
- `public/privacy.html`, `privacy-en.html`, `privacy-zh.html`: 개인정보 처리방침 초안 `/privacy`, `/privacy/en`, `/privacy/zh`
- `scripts/lab-docs/`: LLM 연동 문서 `/LLMLab/docs`의 원고(ko/en/zh)와 생성기. `Doc/llm-lab-integration/`의 명세나 원고, `partners.js`의 요금을 바꾸면 `npm run docs:build`로 `public/lab-docs/`를 다시 만든다. `public/lab-docs/`는 직접 고치지 않는다. 결과가 다르면 `npm test`가 실패한다
- `src/lab_docs_routes.ts`, `public/lab-docs.css`: 연동 문서의 주소와 모양
- `src/worker.ts`, `worker_api.ts`, `worker_auth.ts`, `worker_domain.ts`, `worker_types.ts`: Cloudflare Worker 진입점·라우팅·Supabase 인증·로그인 로그·팬/관리자 도메인 API·관리자 MFA
- `migrations/0001_init.sql`, `0002_worker_tx.sql`: D1 스키마와 트랜잭션 가드 / `supabase/migrations/0001_login_logs.sql`: 로그인 로그·RLS
- `wrangler.jsonc`: Cloudflare Worker·D1·Static Assets 설정 (D1 database_id는 배포 전 실제 값으로 교체)
- LLM 고객사 문의는 `partner_inquiries` 테이블에 저장되고 관리자 구성원·설정 화면에서 확인한다.

## 제한

- 개발용 로그인은 비밀번호가 없다. `DEV_LOGIN=1`일 때만 열리고 `NODE_ENV=production`이면 닫힌다. 외부에 노출하지 않는다.
- Node 22의 내장 SQLite는 실험 기능이다.
- 뉴스 자동 수집, 실제 LLM, Slack, Cloudflare, 실제 로그인, 문의 알림 발송은 연결하지 않았다.

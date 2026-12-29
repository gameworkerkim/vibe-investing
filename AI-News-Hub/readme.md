# AI 뉴스 허브

K-pop 팬덤과 한국 문화 팬이 AI 뉴스의 오류를 근거와 함께 수정하고, 검증된 기여에 포인트와 배지를 받는 서비스. 운영 주체는 베타랩스(Betalabs Inc.).

- `Doc/`: 사업·제품·개발 기획서
- `src/`, `public/`, `test/`: 비운영 MVP
- 팬 화면: 기사 열람, 문장 단위 수정 제안, 내 기여(포인트·배지·알림) `/`
- 관리자 콘솔: 대시보드, 기사 등록·게시·철회·승인 되돌림, 검토 큐 필터, 출처 권리 관리, 포인트 원장, 신고 처리, 감사 로그, 구성원·설정 `/` 의 `#dash`, `#articles`, `#queue` 등
- LLM 고객사 페이지: 데이터 공급 제안, 검증 문장 샘플, 가격, 8주 실증, 문의 폼. 한국어·English·中文와 모바일·웹뷰 지원 `/partners`

## 실행

Node.js 22.18 이상이 필요하다. 외부 패키지는 없다.

    npm run seed
    npm start

브라우저에서 http://127.0.0.1:8787 을 열고 오른쪽 위에서 가상 계정을 고른다. 데이터는 `dev.sqlite`에 저장된다. 다른 위치나 포트는 `DB_PATH`, `PORT`로 정한다.
LLM 고객사 페이지는 http://127.0.0.1:8787/partners 이다.

## 시험

    npm test
    python3 test/browser_e2e.py

브라우저 시험에는 Python Playwright와 Chromium이 이미 설치되어 있어야 한다.

## 구조

- `src/service.ts`: 상태, 권한, 근거, 포인트 규칙
- `src/db.ts`: 테이블과 수정 금지 제약
- `src/server.ts`: HTTP API. 127.0.0.1에서만 연다
- `src/draft.ts`: 외부 호출이 없는 모의 AI 초안
- `public/app.js`, `public/style.css`: 팬 화면과 관리자 콘솔
- `public/partners.html`, `partners.js`, `partners.css`: LLM 고객사 페이지 (ko/en/zh)
- LLM 고객사 문의는 `partner_inquiries` 테이블에 저장되고 관리자 구성원·설정 화면에서 확인한다.

## 제한

- 개발용 로그인은 비밀번호가 없다. `DEV_LOGIN=1`일 때만 열리고 `NODE_ENV=production`이면 닫힌다. 외부에 노출하지 않는다.
- Node 22의 내장 SQLite는 실험 기능이다.
- 뉴스 자동 수집, 실제 LLM, Slack, Cloudflare, 실제 로그인, 문의 알림 발송은 연결하지 않았다.

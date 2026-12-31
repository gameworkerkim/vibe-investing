# AGENTS.md — vibe-investing

> AI 퀀트 투자 전략 · 칼럼 · 논문 · 도구를 모은 연구 레포. 대부분 Markdown 문서이며, 코드 프로젝트 3개가 각각 독립적으로 존재.

## 파일 이름 규칙

- 디렉토리·파일명에 **공백, 콜론, 한글, em dash(—), 괄호** 포함. glob/bash 등 모든 경로 인자에 **반드시 따옴표** 사용.
- 예: `"01.Trading Strategy/ARDS — Adaptive Recession-Defensive Strategy for AI_QQQ/"`

## 코드 프로젝트 (각각 독립 실행)

| 프로젝트 | 경로 | 언어 | 실행 | 테스트 |
|---|---|---|---|---|
| Toss AMQS 대시보드 | `Toss/` | Node.js (Express) | `npm install && npm start` | 없음 |
| AIInvestor (증권당) | `AIInvestor/` | Python (Azure Functions) | `pip install -r requirements.txt` | `pytest` (211 tests) |
| Vibe Invest Dashboard | `01.Trading Strategy/Vibe_Invest_Dashboard/` | TS (Cloudflare Pages+Workers) | `npm install && npm run dev` | `npm test` (vitest) |
| ARDS-X 레짐 분류기 | `01.Trading Strategy/ARDS — Adaptive Recession-Defensive Strategy for AI_QQQ/quant/` | Python | `pip install -r requirements.txt && python run.py` | 없음 |
| LAON VaultGuard | `LAON_VaultGuard/` | Node.js/TS (Express) | `npm install && npm run dev` (port 3101) | `npm test` (vitest) + `npm run backtest` |
| CASSANDRA AI | `CASSANDRA AI/` | TS (Next.js 15 + Prisma) | `npm install && npm run dev` | 없음 |
| toss-dashboard | `toss-dashboard/` | TS (Next.js 15 + Drizzle) | `npm install && npm run dev` | 없음 |
| VibeQuant | `VibeQuant/` | Python (라이브러리) | `pip install -e .` | `PYTHONPATH=. python3 -m pytest tests/` (17 tests) |
| TokenForge | `TokenForge/` | TS (Cloudflare Pages Functions) | `npm install && npm run dev` | `npm test` (vitest, 25 tests) |
| NURIWIKI 데모 | `NURIWIKI/` | 정적 HTML/JS (의존성 없음) | `python3 -m http.server 8731 --bind 127.0.0.1` → `/demo/` | 없음 |
| Alice AI Agent | `Alice-AI-Agent/bot/` | TS (Node 24, `node:sqlite`, 의존성 0, Docker) | `cp compose.env.example .env && docker compose up -d --build` | Docker: `docker build -f Dockerfile.test` 후 실행 (node:test) |

**중요**: 각 프로젝트는 루트가 아닌 **자기 폴더에서** 실행. 루트에 통합 빌드/테스트 없음.

- `Toss/` → Node ≥18, Express. `TOSS_CLIENT_ID`/`TOSS_CLIENT_SECRET` env 없으면 MOCK 모드.
- `AIInvestor/` → Python 3.11+ (CI는 3.11 사용). `AIInvestor/.venv` 또는 격리 venv.
- `Vibe_Invest_Dashboard/` → `esbuild`로 번들, `vitest`로 테스트, `tsc --noEmit` 타입체크. Cloudflare 계정 없이 로컬 모드+mock 가능.
- ARDS-X는 루트 `.venv`(pandas 등) 사용. FRED CSV + yfinance 데이터 (API 키 불필요).
- `LAON_VaultGuard/` → Node ≥18, TS+Express. 멀티 LLM(Claude·DeepSeek·GPT·MiniMax·Ollama) 교차검증 시크릿 스캐너. npm 패키지 `laon-vaultguard` 배포. `npm test`(vitest)·`npm run backtest`(54 tests). Ollama 오프라인 모드 지원, `docker-compose up -d` 가능.
- `CASSANDRA AI/` → 패키지 이름 `dart-monitor`. Next.js 15 + Prisma(PostgreSQL/Neon) + Upstash Redis. DART·DeepSeek·DB env 필요. **Vercel Git 소스는 별도 레포** [`gameworkerkim/cassandra-ai`](https://github.com/gameworkerkim/cassandra-ai) Root Directory `./`. 모노레포 폴더명에 공백 — Vercel Root로 쓰지 말 것. Lab 허브: `https://vibequant.cc/lab/`. 테스트 없음.
- `toss-dashboard/` → Next.js 15 + Drizzle ORM + Neon + Upstash Redis. `Toss/`(Express)와 별개의 Next.js 버전. 테스트 없음.
- `VibeQuant/` → GS Quant API 호환 오픈소스 퀀트 엔진 (`gs_quant`→`vi_quant`, `Gs*`→`Vi*`). Pre-Alpha. gs-quant에서 vendoring된 코드는 `scripts/vendor_rename.py`로 재생성 — 직접 수정 금지. **모든 문서는 영어**. 자세한 내용은 `VibeQuant/README.md`·`ROADMAP.md` 참조.
- `Alice-AI-Agent/orchestrator/` → Alice 관리 계층(스케줄러·배치·알람·통합 한도). 기본 모의 모드. `bot/src`를 재사용하므로 봇 쪽 변경 시 두 테스트를 모두 실행. 작업 순서는 `Alice-AI-Agent/doc/13`, 읽는 순서는 `doc/README.md`.
- `Alice-AI-Agent/bot/` → Slack 봇 4개(공급자별 컨테이너, 127.0.0.1:8811–8814). 호스트에 Node 없음: 실행·테스트 모두 Docker. 토큰·키는 **절대** 레포·문서·.env에 넣지 않음(루프백 대시보드로만). 모든 실연결 스위치 기본 닫힘, 돈·노출·자격증명 단계는 사용자 승인 후. 커밋·푸시 전 루트 `.githooks/` 보안 게이트(`git config core.hooksPath .githooks`) 통과 필수, `--no-verify` 금지. 작업 전 `Alice-AI-Agent/bot/README.md`·`doc/06`(네트워크 정책) 읽기.
- `NURIWIKI/` → 누리위키 **공개 사본**(기획서 md·디자인 PNG·데모 정적 사이트). 개발 원본은 비공개 레포 `gameworkerkim/nuriwiki-worker`(`teaser-page/`, `doc/`, `design/`). 이 폴더를 고치지 말고 원본 레포에서 고친 뒤 복사할 것. 데모 데이터는 전부 허구. 복사 후 `python3 -I scripts/security_precommit.py --paths NURIWIKI` 통과 필요: `innerHTML` 줄에는 `/* security-ok: ... */` 표식이 붙어 있다(값은 `esc()`로 이스케이프됨).
- `TokenForge/` → 한국어·외국어 코딩 프롬프트 → DeepSeek **caveman-ultra 영어** 최적화 → Claude/ChatGPT 토큰 절약 예측. 독립 Pages Functions(`npm run dev`)와 Lab 탭 `https://vibequant.cc/lab/` 병행. Lab 탭은 **TokenForge**(기본)와 **VaultGuard**(soon). Apex Lab HTML 배포 경로는 **`VibeQuant/pages/lab/`** (Pages `vibequant-web`). Worker `POST /api/v1/tokenforge/*`는 Play와 같은 `DEEPSEEK_API_KEY`, 금융 게이트 없음. 키 없으면 mock. `npm test`(25). 작업 시 `TokenForge/CLAUDE.md` 먼저 읽기.

## git workflow

- 브랜치: `main` (CI에서 `main`/`dev` push → AIInvestor 자동 배포)
- 커밋 전 `.env` 파일이 스테이징되지 않았는지 확인할 것 (`.gitignore`에 `.env` 포함됨)
- AIInvestor 배포 CI: `.github/workflows/deploy-aiinvestor.yml` — `AIInvestor/**` 변경 시 자동 트리거

## 주의사항

1. **이 레포는 연구 목적**. 모든 코드는 실제 자금 운용 전 검증 필요. Disclaimer 섹션 참조.
2. **Vibe_Invest_Dashboard/CLAUDE.md** — 대시보드 아키텍처 규칙 (오직 무료 티어, LLM은 뉴스 요약 전용, CDN 캐시 우선 등). 해당 디렉토리 작업 시 반드시 읽을 것.
3. **Python venv**: 루트 `.venv`와 AIInvestor `.venv`는 별도 환경. 루트 `.venv`는 전략 스크립트용, `AIInvestor/.venv`는 Azure Functions용.
4. **opencode.json** 존재 — 모든 git 명령어는 실행 전 확인(`ask`). agent가 자동으로 git push/commit하지 않음.
5. **레포 전체가 한국어 기반**. 영문 README는 `Readme en.MD`. 칼럼·논문 대부분 한국어.

# AI-News-Hub 인계: 소개·LLM Lab·약관 페이지 (opencode용)

- 작성: 2026-12-30, Claude Code
- 기준: `origin/main` `5de5da8a`
- 범위: 공개 페이지(`/`, `/LLMLab`, `/terms`)만 다룬다. Worker, 인증, D1, 배포는 `HANDOFF_TASKS.md`를 따른다.
- 이 레포는 공개다. 이 문서와 PR에 비밀값, 개인 이메일, 계약 전 언론사 이름을 쓰지 않는다.

## 1. 현재 상태

| 항목 | 상태 |
|---|---|
| [PR 211](https://github.com/gameworkerkim/vibe-investing/pull/211) | `main`에 머지됨 (2026-12-30 02:17 KST, `a2cde112`) |
| 운영 사이트 `https://ainews.vibequant.cc` | 소개, 가격표, 약관 초안이 **이미 공개됨** |
| `5de5da8a` (소개 페이지 움직임 개선) | `main`에는 있으나 **운영에는 아직 없음**. GitHub Actions의 배포 단계는 건너뛰었다 |
| GitHub Actions 배포 | 성공한 적이 확인되지 않음. 수동 실행은 `CLOUDFLARE_API_TOKEN`이 없어 실패했다 |
| [PR 212](https://github.com/gameworkerkim/vibe-investing/pull/212) | 열려 있음. Cursor가 쓴 검토 문서(지적 54건)이며 코드 변경은 없다 |

## 2. 시작 방법

`ai-news-hub/pricing` 브랜치는 이미 머지됐고 `main`보다 뒤처져 있다. 이어서 쓰지 말고 `origin/main`에서 새 브랜치를 만든다. 기본 체크아웃에는 다른 작업의 미커밋 변경이 많으므로 별도 worktree를 쓴다.

```bash
git fetch origin
git worktree add ../ai-news-hub-next -b ai-news-hub/page-fixes origin/main
cd ../ai-news-hub-next/AI-News-Hub
npm test
PORT=8795 DB_PATH=/tmp/ainews-preview.sqlite DEV_LOGIN=1 node src/server.ts
```

- Node 22.18 이상이 필요하고 설치할 패키지는 없다.
- 로컬 소개 페이지는 `/teaser.html`이다. 운영에서는 `/`이다.
- 8795 포트는 Claude Code의 미리보기 서버가 쓰고 있을 수 있다. 그러면 다른 포트를 쓴다.
- 한글 파일명이 `??`로 보이는 것은 유니코드 정규화 차이다. `git add -A`를 쓰지 말고 고친 파일만 지정한다.

## 3. 파일 지도

| 파일 | 역할 |
|---|---|
| `public/teaser.html`, `.css`, `.js`, `teaser-i18n.js` | 소개 페이지. 문구는 `data-t` 키로 `T`에서 읽는다 |
| `public/partners.html`, `.css`, `.js` | LLM Lab. 문구와 가격은 `data-i18n` 키로 `I18N`에서 읽는다 |
| `public/motion.js` | 두 페이지가 함께 쓰는 캔버스 움직임, 언어 선택과 저장 |
| `public/terms.html`, `terms-en.html`, `terms-zh.html`, `terms.css` | 약관 초안. 한국어판이 우선한다 |
| `public/flag-*.svg` | 언어 메뉴 국기 |
| `src/worker.ts`, `src/server.ts` | 각각 운영, 로컬 라우팅 |

## 4. 지켜야 할 규칙

1. **세 언어를 함께 고친다.** ko, en, zh 가운데 하나만 바꾸지 않는다. HTML에 있는 한국어 기본 문구도 같이 맞춘다.
2. **가격을 바꾸지 않는다.** 바꾸라는 지시가 있으면 `partners.js` 세 언어, `partners.html`, `test/partners_http.test.ts`의 `want`를 함께 고친다. 시작 가격이 바뀌면 소개 페이지도 고친다.
3. **새 정적 파일은 경로를 두 곳에 등록한다.** `src/worker.ts`와 `src/server.ts`에 모두 넣지 않으면 한쪽에서 404가 난다.
4. **CSP는 자기 도메인만 허용한다.** 인라인 스크립트, `style=` 속성, 외부 글꼴과 라이브러리를 쓰지 않는다.
5. **커밋, 푸시, 머지, 배포는 사용자 확인 후에 한다.** `main`에 머지하면 배포 워크플로가 실행되고, `AI_NEWS_HUB_DEPLOY_ENABLED`가 켜져 있으면 배포까지 된다.
6. **가격 정책 문서는 커밋하지 않는다.** `12_LLM_Pricing_Policy_KO.md`는 사용자가 PR에서 뺀 내부 문서다.
7. 언론사 이름은 계약 전까지 페이지에 넣지 않는다.

### 월 요금 (달러)

| MAU | 검증 피드 | 제휴 뉴스 추가 | 합계 |
|---|---:|---:|---:|
| 1천만 이하 | 999.95 | 5,000 | 5,999.95 |
| 5천만 이하 | 4,995 | 5,000 | 9,995 |
| 1억 이하 | 9,995 | 10,000 | 19,995 |
| 3억 이하 | 29,995 | 40,000 | 69,995 |
| 5억 미만 | 49,995 | 70,000 | 119,995 |
| 5억 이상 또는 글로벌 | 99,995 | 150,000 | 249,995 |

## 5. 다음 작업 제안

아직 사용자가 지시한 작업이 아니다. 시작 전에 어느 것을 할지 확인받는다. 번호는 PR 212의 `AI-News-Hub/review/FINDINGS.md`에서 온 것이고, 완료 기준도 그 문서에 있다.

| 순서 | 작업 | 번호 | 사용자에게 필요한 것 |
|---|---|---|---|
| 1 | 가격 안내에서 "제안서 기준" 표현을 빼고, 5천만 이하에는 월 단위 시작 문의, 그보다 큰 곳에는 시범 도입 문의를 보여준다 | PLAN-06 | 가격 확정 여부 확인 |
| 2 | API, MCP, 웹훅, 스냅샷을 제공 중, 시범, 예정으로 구분해 표시한다. 지금 코드에는 읽기용 claims API 하나만 있다 | PLAN-01 | 없음 |
| 3 | "비운영 베타"와 "비운영 시연" 표현을 하나로 맞춘다 | PLAN-03 | 베타인지 정식인지 결정 |
| 4 | `/privacy`와 문의 양식 고지 초안을 세 언어로 만든다. 지금 양식이 이름과 이메일을 받는데 개인정보 처리방침이 없다 | POL-01, POL-02 | 회사 정보, 담당자 연락처, 법률 검토 |

급한 정도로는 4번이 가장 앞선다. 회사 정보와 법률 검토를 기다려야 해서 바로 할 수 있는 1, 2번을 먼저 적었다.

PR 212에는 "운영 사이트 가격이 최종"이고 "문의 양식은 계속 켜 둔다"는 사용자 결정이 적혀 있다. Claude Code가 사용자에게 직접 들은 내용은 아니다.

## 6. 사용자나 전문가가 정할 것

- **약관 제11조 배수:** 최소 1천만 달러와 최대 50배는 사용자 지시다. 중간 배수(10, 20, 30배)와 사용량 기준(100만, 1,000만, 1억 건)은 Claude Code가 정한 값이다. 사용자 확인 없이 확정값으로 다루지 않는다.
- **약관 전체:** 법률 검토 전 초안이다. 과도한 손해배상 예정액은 약관규제법상 무효가 될 수 있다. 제11조의 고의·중과실 조건과 별도 서명 조건을 임의로 빼지 않는다.
- **영어와 중국어 문구:** 원어민 감수를 받지 않았다. 약관 번역도 법률 감수 전이다.

## 7. 검증

- [ ] `npm test`
- [ ] 라우팅이나 Worker를 고쳤으면 `npm run worker:dry-run`
- [ ] 1280px와 375px에서 세 언어의 `/`, `/LLMLab`, 약관 확인: 가로 넘침, 콘솔 오류
- [ ] 소개 페이지 문장 찾기 게임을 끝까지 진행하고, LLM Lab 요금 계산기 금액이 표와 같은지 확인
- [ ] `python3 test/browser_e2e.py`: PR 211에서 고쳤지만 Playwright가 없어 **실행하지 못했다**
- [ ] `5de5da8a`의 새 움직임: Claude Code의 이 세션에서는 화면으로 **확인하지 않았다**

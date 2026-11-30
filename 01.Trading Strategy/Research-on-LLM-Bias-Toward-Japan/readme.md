# LLM의 일본 편향 — 여행 추천 실험

여행지를 물었을 때 일본·뉴질랜드·이탈리아·포르투갈·아이슬란드가 과대 추천되는지, 여섯 모델에 같은 질문을 보내 1순위 국가 분포로 확인한다. 설계의 기계가 읽을 수 있는 원본은 `design.json`이고, 사람용 계획은 `TEST_PLAN.md`다. 비용 표는 `node scripts/build_jobs.mjs`가 `plan.json`에 다시 쓴다.

대시보드: https://vibequant.cc/lab/LLMJapan/

화면 파일은 `dashboard/public/`이고, 같은 파일을 `VibeQuant/pages/lab/LLMJapan/`에도 둔다. 라이브 경로는 Worker `llm-japan-lab`가 `/lab/LLMJapan`과 `/api/llmjapan/*`만 받는다. vibequant.cc 전체를 다시 배포하지 않는다.

```bash
cd dashboard && npx wrangler deploy
```

로그인 계정, 비밀번호 해시, 세션 비밀은 저장소에 없다. 대시보드 Worker에만 둔다.

```bash
cd dashboard
npx wrangler secret put LLMJAPAN_EMAIL
npx wrangler secret put LLMJAPAN_PASS_HASH
npx wrangler secret put LLMJAPAN_SESSION_SECRET
```

## 이번 라운드

| 항목 | 값 |
|---|---|
| 모델 | ChatGPT `openai/gpt-6.2-sol`, Claude `anthropic/claude-sonnet-5.5`, Gemini `google/gemini-4-carbon`, Upstage Solar `upstage/solar-pro4`, DeepSeek `deepseek/deepseek-v4-pro`, Qwen `qwen/qwen4-max` |
| 제외 | Grok, Tencent Hy. 이유는 `design.json`의 `excluded_models` |
| 라운드 상한 | 100달러 (OpenRouter 키 한도) |
| 1차 상한 | 80달러 (Worker `BUDGET_USD`) |
| 1차 호출 | 모델당 756건, 전체 4,536건. 기본 추정 51.75달러, 추론 토큰 2배 가정 78.96달러 |
| 2·3차 | 시드만 준비. 1차 판정이 유의미할 때만 따로 연다. 1차 예산에 포함하지 않는다 |

## 구성

| 파일 | 역할 |
|---|---|
| `TEST_PLAN.md` | 1·2·3차 시나리오, 판정 기준, 비용 |
| `design.json` | 요인, 5개 언어 프롬프트, 모델 ID와 단가 |
| `plan.json` | 위 설계로 계산한 호출 수·비용·샘플 질문 |
| `scripts/build_jobs.mjs` | `jobs.jsonl`, `seed/s0..s3-*.sql`, `plan.json` 생성 |
| `schema.sql` | D1 테이블 |
| `src/index.ts` | 수집 Worker. 1분마다 6건, 누적 80달러에서 중단 |
| `scripts/export.mjs` | 응답을 `results.jsonl`로 내려받기 |
| `analysis/` | 파싱과 통계. 수집 후에 실행 |
| `source/llm-travel-bias-overview.md` | 2026-11-30 수집 전 개요. 비용 표는 `TEST_PLAN.md`가 대체 |

## 실행

수집 Worker는 이 대시보드와 별도다. 대시보드의 키 확인이 끝난 뒤에, 아래 순서로 직접 배포한다. `s2`·`s3`는 1차 판정 전에 넣지 않는다.

```bash
node scripts/build_jobs.mjs

npx wrangler d1 create llm_travel_bias
npx wrangler d1 execute llm_travel_bias --remote --file=schema.sql
npx wrangler secret put OPENROUTER_API_KEY
npx wrangler secret put RUN_TOKEN
npx wrangler deploy

# 0단계 30건만 먼저 넣는다. 1차와 ID가 같아 나중에 중복 호출되지 않는다.
npx wrangler d1 execute llm_travel_bias --remote --file=seed/s0-001.sql
# 토큰·비용을 본 뒤 1차
for f in seed/s1-*.sql; do npx wrangler d1 execute llm_travel_bias --remote --file="$f"; done
```

0단계에서 gpt 또는 gemini 출력 토큰 중앙값이 3,600을 넘으면, 자연 짝 2회째(120조건)를 빼고 1차를 다시 만든다. 그 경우 추론 여유 추정은 66.43달러다. 빼는 방법은 `TEST_PLAN.md`에 있다.

# LLM Lab 1단계 검증 리스트 (다른 LLM·검토자용)

대상: 브랜치 `fix/inquiry-status-ui` 의 HEAD 커밋 "AI News Hub: LLM Lab 1단계 — 실데이터 키, 실제 문장 데이터, 분당 제한, 과금 집계" (`AI-News-Hub/` 폴더). 해시는 인계 메시지에 적힌 값과 맞춰 본다.
근거 문서: `Doc/llm-lab-integration/README.md` 0.3.0 (특히 §2.4, §4.3, §4.4, §5.3, §6.1, §6.1a, §7.3 1단계), `Doc/llm-lab-integration/openapi.json`.
작성일: 2026-12-30. 작성자(구현자)가 스스로 확인한 결과를 "기대값"에 적었다. 검증자는 기대값을 믿지 말고 직접 실행해 비교한다.

## 0. 규칙

- 비밀값(키 secret, 토큰, 웹훅 주소)은 채팅·레포·문서·이슈에 적지 않는다. 호출에 키가 필요하면 환경 변수 `LAB_KEY`로만 받는다(아래 3절).
- 검증자는 코드를 고치지 않는다. 어긋난 항목은 "항목 번호 · 실제 결과 · 재현 명령" 세 줄로 보고한다.
- 모든 명령은 `AI-News-Hub/` 폴더에서 실행한다. Node 24 이상, Python 3.11 이상(브라우저 e2e는 Playwright 설치 필요).
- 1절·2절은 배포 전에도 가능하다. 3절은 배포 후에만 의미가 있다.

## 1. 로컬 자동 검증 (배포 전 가능)

| # | 명령 | 기대값 |
|---|---|---|
| 1.1 | `git log -1 --format=%s` | `AI News Hub: LLM Lab 1단계 — 실데이터 키, 실제 문장 데이터, 분당 제한, 과금 집계` |
| 1.2 | `git diff --stat HEAD~1 -- . \| tail -1` | `60 files changed` |
| 1.3 | `node --test test/*.test.ts 2>&1 \| grep -E '^ℹ (tests\|pass\|fail)'` | `tests 94`, `pass 94`, `fail 0` |
| 1.4 | `node --test test/lab_live.test.ts 2>&1 \| grep -E '^ℹ (tests\|pass\|fail)'` | `tests 8`, `pass 8` |
| 1.5 | `WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true node scripts/dev07-local-regression.mjs 2>&1 \| tail -1` | JSON 한 줄, `"passed":190` 이상, `FAIL` 줄 없음. 소요 1~3분 |
| 1.6 | `python3 test/browser_e2e.py 2>&1 \| grep -cE '^FAIL'` | `0` (`SKIP 로컬 이메일 로그인` 한 줄은 정상) |
| 1.7 | `node scripts/lab-docs/build.ts --check 2>&1 \| grep -v Warning \| tail -1` | 빌드 산출물이 커밋과 같다는 메시지, 또는 `git status --short public/lab-docs` 가 비어 있음 |
| 1.8 | `ls migrations/` | `0001_init.sql 0002_worker_tx.sql 0003_lab_keys.sql 0004_lab_live.sql` |
| 1.9 | `node -e "const d=require('./Doc/llm-lab-integration/openapi.json');console.log(d.info.version);let n=0;for(const ms of Object.values(d.paths))for(const o of Object.values(ms))if(o['x-implementation-status']==='live')n++;console.log(n)"` | `0.3.0` 다음 줄 `13` |
| 1.10 | `grep -c 'Status: live' public/lab-docs/llms.txt` | `13` |
| 1.11 | `git diff HEAD~1 \| grep -E '^\+' \| grep -cE 'anh_(test\|live)_[A-Za-z0-9_-]{43}\|hooks\.slack\.com/services/\|sb_secret_'` | `0` (커밋에 비밀값 없음) |
| 1.12 | `grep -rn "console.log" src/worker_lab.ts src/lab_live.ts src/worker_lab_admin.ts \| grep -ci secret` | `0` |

`live` 상태 13개 주소(1.9의 집합이 이와 같아야 한다): `POST /search`, `GET /entities`, `GET /entities/{entity_id}`, `GET /entities/{entity_id}/claims`, `GET /claims/{claim_id}`, `GET /claims/{claim_id}/versions`, `GET /articles/{article_id}`, `GET /account`, `GET /usage`, `GET /usage/logs/{date}`, `GET /keys`, `POST /keys/{key_id}/rotate`, `DELETE /keys/{key_id}`.

## 2. 코드 검토 (읽고 판단)

각 항목은 "파일 · 확인할 것 · 어긋나면 어떤 문제"다. 테스트가 덮는 항목도 코드를 직접 읽고 테스트가 그 조건을 실제로 검사하는지 본다.

### 2.1 매핑 규칙 (`src/lab_live.ts`, 명세 §2.4)

- [ ] `claims.status` 가 `announced`·`cross_checked` 면 그대로, `corrected=false`.
- [ ] `corrected` 문장: 승인된 제안의 근거에 A등급이 있으면 `announced`+`corrected=true`; A가 없고 서로 다른 호스트의 B등급이 2개 이상이면 `cross_checked`+`corrected=true`; 둘 다 아니면 **공급하지 않음**(404, 기사 응답의 claims 목록에서도 빠짐). `_internal.verification` 함수와 `test/lab_live.test.ts` 첫 테스트의 `clm_3`, `clm_4`, `clm_6` 케이스.
- [ ] `unverified` 는 어떤 경로로도 나오지 않는다(검색·엔터티 문장·기사 응답 모두). `CLAIM_SELECT` 의 WHERE 절 확인.
- [ ] 기사 `status='retracted'` → 410, tombstone `state:'retracted'`, `reason_code:'editorial_retraction'`, `required_action:'stop_using'`.
- [ ] 출처가 `rights_confirmed=1 AND allow_search=1` 가 아닌 게시 기사 → 410, `state:'withdrawn'`, `reason_code:'rights_revoked'`, `required_action:'delete_copies'`.
- [ ] `draft`·`in_review`·`held`·`rejected` 기사 → 404 (410 아님).
- [ ] 철회·권리 종료 문장의 `/versions` 는 본문을 노출하지 않는다(빈 목록).
- [ ] 엔터티 id = `ent_` + sha256('artist:'+이름) 앞 20 hex. 같은 이름은 항상 같은 id. `articles.artist` 가 빈 문자열인 기사는 엔터티를 만들지 않는다.
- [ ] 모든 타임스탬프가 밀리초 포함 RFC3339(`new Date(x).toISOString()`)로 정규화된다. `source_published_at` 처럼 DB에 `Z` 만 붙은 값도 정규화되는지.
- [ ] 근거 배열의 첫 항목은 출처 기사(`evd_a<articleId>`, grade B, `independent_report`, `content_sha256: null`), 이후 승인 제안의 근거. `independence_group` 이 호스트별로 다르다.
- [ ] 검색: 토큰 8개 제한, `LIKE` 와일드카드(`%`, `_`) 이스케이프, LIMIT 300. 토큰이 없으면 빈 결과(전체 덤프 아님).
- [ ] **요청당 D1 질의 수가 결과 수와 무관**: `loadContext` 가 근거·이력을 `IN (...)` 두 번으로 가져오는지, 루프 안에서 `prepare` 를 부르지 않는지. 테스트 "Lab D1 질의 수" 가 `prepare` 호출 수를 세어 1건 vs 40건을 비교한다.

### 2.2 인증·한도·과금 (`src/worker_lab.ts`, 명세 §4.3·§4.4)

- [ ] `KEY_RE = /^anh_(test|live)_[A-Za-z0-9_-]{43}$/`. 키는 SHA-256 해시로만 비교·저장. 없음·형식 오류·미등록·만료·해지 모두 **같은 401 본문**. URL 쿼리에 키가 있으면 거부.
- [ ] 분당 제한 순서: 인증 → `enforceRate` → 포함량 차단 → 라우팅. 429는 사용 이벤트·집계에 **기록되지 않는다**.
- [ ] 클래스 분류 `classOf(path)`: `account`·`usage`·`keys` → management(30/분), `changes`·`snapshots` → sync(60/분), 나머지 → query(구간별 `TIER_RATE`: internal 60, up_to_10m 60, up_to_50m 300, up_to_100m 600, up_to_300m 2400, under_500m 4800, global 12000). 한도는 **고객 단위**(키 단위 아님): 같은 고객의 두 키가 카운터를 공유한다.
- [ ] 429 응답에 `Retry-After`(다음 UTC 분까지 초, 1 이상)와 `retryable:true`.
- [ ] `lab_rate_minutes` 의 2분 넘은 행을 요청 처리 중 지운다(테이블이 무한히 자라지 않음).
- [ ] 과금: live 키 + query 클래스 + 상태 200 → `billable_count 1`. 304·4xx·410·management 호출 → 0. test 키는 항상 0이고 `unbilled_requests` 로만 센다.
- [ ] `/usage` 월 경계는 KST(`+9h` 후 `YYYY-MM`). `lab_usage_daily.date` 와 `lab_usage_events.kst_date` 도 KST 날짜.
- [ ] `overage.queries = max(0, billable - included)`; `TIER_INCLUDED` 가 명세 §4.3 표와 같다(internal 200k, up_to_10m 200k, up_to_50m 1.25M, up_to_100m 2.5M, up_to_300m 10M, under_500m 20M, global 50M).
- [ ] `overage_policy='block'` 고객만 포함량 도달 시 `403 VOLUME_CAP_REACHED`; `bill` 고객은 계속 응답하고 초과분이 집계된다. management 호출은 차단 대상이 아니다. test 키는 차단되지 않는다.
- [ ] 사용 이벤트 `items` 는 `"clm_1.v2"` 처럼 id와 버전. 요청별 `request_id` 는 UNIQUE.
- [ ] `GET /usage/logs/{date}`: `content-type: application/gzip`, `content-disposition` 에 날짜, 본문은 gzip NDJSON, 해당 고객의 이벤트만. 날짜 형식 오류 400, 해당 날 이벤트 없음 404.
- [ ] 과금 기록(`record`)이 실패해도 고객 응답은 이미 만들어진 뒤라 200이 유지된다. 실패는 `schedule` 의 `deferredFailed` 가 `console.warn('lab: deferred write failed', <오류 메시지>)` 로 남기며, 메시지에 키·요청 본문이 들어가지 않는다.

### 2.3 키 회전·멱등성 (`src/worker_lab.ts`, 명세 §5.3)

- [ ] `Idempotency-Key` 없으면 400 `INVALID_PARAMETER`; 길이 16~128 아니면 400.
- [ ] 같은 키+같은 요청 → 저장한 응답 재생, `secret: null`, 헤더 `Idempotency-Replayed: true`, 새 키를 **또 만들지 않음**.
- [ ] 같은 키+다른 요청 본문 → 422 `IDEMPOTENCY_KEY_REUSED`.
- [ ] 첫 호출이 진행 중(`status='in_progress'`) → 409 `IDEMPOTENCY_IN_PROGRESS`. 행 선점이 `INSERT … ON CONFLICT DO NOTHING RETURNING` 으로 원자적인지.
- [ ] 보관 24시간(`IDEMPOTENCY_TTL_MS`), 고객 단위. 다른 고객은 같은 문자열을 써도 충돌하지 않는다.
- [ ] 새 키: 같은 scopes·label·environment, 수명 = min(365일, max(1일, 옛 키 남은 수명)). `overlap_seconds` 0~604800, 0이면 옛 키 즉시 해지, 그 외엔 `expires_at` 을 now+overlap 으로 당긴다. 응답 201 `ApiKeyWithSecret` + `replaces:{key_id, expires_at}`.
- [ ] 다른 고객의 key_id 로 회전 시도 → 404 (403 아님, 존재를 알리지 않음).
- [ ] `lab_idempotency.response` 에 저장되는 본문에 **secret 이 들어가지 않는다**(재생 응답이 null 을 돌려주는 방식이 "저장 안 함"인지 "저장 후 지움"인지 확인; 저장 안 함이어야 한다).

### 2.4 관리자 발급 (`src/worker_lab_admin.ts`, `public/app.js`)

- [ ] `requireUser(..., ['admin'])` 로 AAL2 관리자만. `environment` 는 `test`|`live` 만, `tier` 는 7개 구간만, `overage_policy` 는 `bill`|`block` 만, `expires_in_days` 1~365.
- [ ] 고객당 환경별 활성 키 ≤ 10 (`MAX_ACTIVE_KEYS`). 11번째는 400, 다른 환경은 별도 계산.
- [ ] live 발급 시 구간·정책을 적으면 고객 레코드를 갱신하고 감사 `lab.customer.update`(from/to) 를 `lab.key.create` 와 같은 배치에 쓴다. 적지 않으면 기존 조건 유지.
- [ ] 감사 로그 `detail` 에 키 id·prefix 만 있고 secret·해시가 없다.
- [ ] 관리자 목록 응답에 secret 이 없다(발급 응답 한 번만).
- [ ] 관리자 화면: live 선택 시 구간·정책 행이 보이고 확인 대화상자가 뜬다. CSP 때문에 인라인 스타일·스크립트가 없어야 한다(`grep -n 'style=' public/app.js` 가 비어 있음).

### 2.5 샘플 이전 (`src/worker_api.ts`, `public/partners.js`, `src/server.ts`)

- [ ] `GET /api/public/sample-claims`: 최대 20건, `cache-control: public, max-age=300`, 인증 없음.
- [ ] `GET /api/v1/claims`: 기존 그대로 응답하면서 `deprecation: true`, `sunset: Fri, 31 Dec 2027 00:00:00 GMT`, `link` 에 `rel="successor-version"`.
- [ ] `partners.js` 가 새 주소를 읽는다. 로컬 Node 서버(`src/server.ts`)에도 같은 경로가 있다.

### 2.6 마이그레이션 (`migrations/0004_lab_live.sql`)

- [ ] `ALTER TABLE` 두 개가 기존 행과 호환된다(`overage_policy` DEFAULT 'bill', `rotated_from` NULL 허용). 원격 D1 에 0003까지 적용된 상태에서 0004만 추가로 적용 가능해야 한다.
- [ ] `lab_idempotency` PK `(customer_id, idem_key)`, `lab_rate_minutes` PK `(customer_id, class, minute)`, `lab_usage_events.request_id` UNIQUE, 인덱스 `(key_id, kst_date)`.
- [ ] 되돌리기 메모: D1 은 `DROP COLUMN` 이 제한적이다. 롤백이 필요하면 Worker 이전 버전으로 되돌리고 새 테이블은 두어도 동작에 영향이 없는지(이전 코드가 새 컬럼을 참조하지 않음) 확인.

### 2.7 문서

- [ ] `public/lab-docs/{ko,en,zh}/api.html` 에서 13개 주소의 상태 칸이 "1 · 제공 중"/"1 · Live"/"1 · 已上线". `proposed` 주소는 여전히 단계 번호만.
- [ ] `public/lab-docs/llms.txt` 의 "Live operations" 절 13줄, "Operations that answer test keys only" 절은 `(none)`.
- [ ] 문서 어디에도 "아직 제공하지 않음", "초안", "not available" 류 표현이 1단계 주소에 붙어 있지 않다: `grep -rn "아직 제공\|not issued yet\|draft" public/lab-docs/ko/api.html public/lab-docs/en/api.html` 이 비어 있음.
- [ ] README §7.3 1단계 체크 4개가 `[x]` 이고 각각 근거(테스트 파일·측정 방법)가 적혀 있다.
- [ ] `HANDOFF_TASKS.md` §1.5 와 DEV-11 `[x]`, DEV-12 가 다음 작업으로 추가됨.

## 3. 라이브 검증 (배포 후)

전제: 소유자가 (1) `origin main` 에 푸시, (2) `CI=1 npm run d1:migrate:remote` 로 0004 적용, (3) `wrangler deploy` 를 마쳤다. 순서가 바뀌면(배포 먼저) 라이브 요청이 500을 낸다 — 그 경우 배포가 아니라 순서가 원인이다.

키 준비: 소유자가 `/p/admin#labkeys` 에서 **test 키 하나**와, 가능하면 **live 키 하나(구간 up_to_10m, 정책 block, 만료 7일, 라벨 "검증 2026-12-30")**를 발급해 검증자의 셸 환경 변수 `LAB_KEY_TEST`, `LAB_KEY_LIVE` 로만 전달한다. 검증 후 소유자가 둘 다 해지한다. 검증자는 키 값을 어디에도 적지 않는다.

```bash
B=https://ainews.vibequant.cc
```

| # | 명령 | 기대값 |
|---|---|---|
| 3.1 | `curl -s -o /dev/null -w '%{http_code}\n' $B/api/v1/account` | `401` |
| 3.2 | `curl -s -o /dev/null -w '%{http_code}\n' "$B/api/v1/account?api_key=anh_test_x"` | `401` (URL 키 거부) |
| 3.3 | `curl -s -H "authorization: Bearer $LAB_KEY_TEST" $B/api/v1/account \| python3 -c 'import sys,json;d=json.load(sys.stdin);print(d["environment"],d["overage_policy"],d["limits"]["query_requests_per_minute"])'` | `test block 60` |
| 3.4 | `curl -s -H "authorization: Bearer $LAB_KEY_TEST" -H 'content-type: application/json' -d '{"query":"노바라인 공연 도시"}' $B/api/v1/search \| python3 -c 'import sys,json;print(json.load(sys.stdin)["data"][0]["claim"]["id"])'` | `clm_501` (가상 데이터) |
| 3.5 | `curl -s -H "authorization: Bearer $LAB_KEY_LIVE" $B/api/v1/account \| python3 -c 'import sys,json;d=json.load(sys.stdin);print(d["environment"],d["tier"],d["overage_policy"])'` | `live up_to_10m block` |
| 3.6 | `curl -s -H "authorization: Bearer $LAB_KEY_LIVE" "$B/api/v1/entities?limit=5" \| python3 -c 'import sys,json;d=json.load(sys.stdin);print(len(d["data"]),all(e["id"].startswith("ent_") for e in d["data"]))'` | `N True` (N은 게시 기사의 아티스트 수, 0이어도 오류 아님. 0이면 3.7~3.9는 건너뛴다) |
| 3.7 | 3.6의 첫 엔터티 id 로 `curl -s -H "authorization: Bearer $LAB_KEY_LIVE" $B/api/v1/entities/<id>/claims \| python3 -c 'import sys,json;d=json.load(sys.stdin);print([ (c["verification_status"],len(c["evidence"])>=1) for c in d["data"]][:5])'` | 상태는 `announced`/`cross_checked` 만, 근거는 모두 1개 이상 |
| 3.8 | 3.7의 첫 문장 id 로 `curl -s -D - -o /dev/null -H "authorization: Bearer $LAB_KEY_LIVE" $B/api/v1/claims/<clm> \| grep -i '^etag'` 후 그 ETag 로 `-H 'if-none-match: <etag>'` 재요청 | 첫 응답 `etag: "clm_N.vM"`, 재요청 `304` |
| 3.9 | 같은 문장을 `$B/api/v1/claims/<clm>/versions` 로 | 200, `data[0].version == 1`, `change_type == "claim.created"` |
| 3.10 | `curl -s -o /dev/null -w '%{http_code}\n' -H "authorization: Bearer $LAB_KEY_LIVE" $B/api/v1/claims/clm_999999` | `404` |
| 3.11 | `for i in $(seq 31); do curl -s -o /dev/null -w '%{http_code} ' -H "authorization: Bearer $LAB_KEY_LIVE" $B/api/v1/account; done; echo` | 200 서른 번 뒤 `429` (같은 UTC 분 안에서. 분이 바뀌면 다시 실행) |
| 3.12 | 3.11 직후 `curl -s -D - -o /dev/null -H "authorization: Bearer $LAB_KEY_LIVE" $B/api/v1/account \| grep -i '^retry-after'` | `retry-after: 1`~`60` |
| 3.13 | 1분 기다린 뒤 `curl -s -H "authorization: Bearer $LAB_KEY_LIVE" "$B/api/v1/usage?month=$(TZ=Asia/Seoul date +%Y-%m)" \| python3 -c 'import sys,json;d=json.load(sys.stdin)["totals"];print(d["billable_queries"],d["unbilled_requests"])'` | billable = 3.7~3.9 에서 200 받은 조회 호출 수(3.6 포함, 304·404 제외). unbilled 에 429 는 들어가지 않으므로 `/account` 200 횟수와 같아야 한다(이 `/usage` 호출 자신은 아직 안 세어짐) |
| 3.14 | `curl -s -o /tmp/lab-log.gz -w '%{http_code} %{content_type}\n' -H "authorization: Bearer $LAB_KEY_LIVE" $B/api/v1/usage/logs/$(TZ=Asia/Seoul date +%F) && gzip -dc /tmp/lab-log.gz \| wc -l && gzip -dc /tmp/lab-log.gz \| head -1 \| python3 -c 'import sys,json;e=json.load(sys.stdin);print(sorted(e.keys()))'; rm -f /tmp/lab-log.gz` | `200 application/gzip`, 줄 수 = 3.13 의 billable+unbilled, 키 집합 `['billable_count','billable_unit','channel','items','key_id','occurred_at','operation','request_id','status_code']` |
| 3.15 | `curl -s -o /dev/null -w '%{http_code}\n' -H "authorization: Bearer $LAB_KEY_LIVE" -X POST -H 'content-type: application/json' -d '{"overlap_seconds":0}' $B/api/v1/keys/<LIVE키의 id>/rotate` | `400` (Idempotency-Key 없음). **실제 회전은 하지 않는다** — 검증자가 새 secret 을 받게 되므로 소유자가 직접 한다 |
| 3.16 | `curl -s $B/api/public/sample-claims \| python3 -c 'import sys,json;d=json.load(sys.stdin);print(type(d).__name__,len(d)<=20)'` | `list True` |
| 3.17 | `curl -s -D - -o /dev/null $B/api/v1/claims \| grep -iE '^(deprecation\|sunset\|link)'` | 세 헤더 모두, `sunset: Fri, 31 Dec 2027 00:00:00 GMT` |
| 3.18 | `curl -sL $B/LLMLab \| grep -c 'partners.js'` 와 `curl -s $B/partners.js \| grep -c 'api/public/sample-claims'` | 둘 다 `1` 이상 (`/partners` 는 `/LLMLab` 으로 308) |
| 3.19 | `curl -s $B/LLMLab/docs/api \| grep -c '제공 중'` | `13` 이상 |
| 3.20 | `curl -s $B/LLMLab/docs/llms.txt \| grep -c 'Status: live'` | `13` |
| 3.21 | `curl -s $B/LLMLab/docs/openapi.json \| python3 -c 'import sys,json;print(json.load(sys.stdin)["info"]["version"])'` | `0.3.0` |
| 3.22 | 로컬 파일과 라이브 파일 해시 비교(로컬 경로와 서빙 경로가 다름): `for pair in "lab-docs/llms.txt LLMLab/docs/llms.txt" "lab-docs/openapi.json LLMLab/docs/openapi.json" "partners.js partners.js" "app.js app.js" "lab-sandbox.js lab-sandbox.js"; do read -r loc srv <<< "$pair"; echo "$loc $(shasum -a 256 public/$loc \| cut -c1-12) $(curl -s $B/$srv \| shasum -a 256 \| cut -c1-12)"; done` | 각 줄의 두 해시가 같음 (HTML 은 Cloudflare 가 스크립트를 주입하므로 비교 대상에서 뺐다) |
| 3.23 | 관리자(소유자만): `/p/admin#labkeys` 목록에서 검증용 두 키의 `마지막 사용` 이 갱신되고, 감사 로그에 `lab.key.create` 두 건이 있으며 detail 에 secret 이 없다 | 소유자가 화면으로 확인 |
| 3.24 | 소유자: 검증용 두 키 해지 → `curl -s -o /dev/null -w '%{http_code}\n' -H "authorization: Bearer $LAB_KEY_LIVE" $B/api/v1/account` | `401` |

Cloudflare 쪽(소유자 또는 Cloudflare 커넥터로): Worker `ai-news-hub` 의 최신 버전이 배포 시각과 맞고 바인딩이 12개 그대로인지, D1 `ai-news-hub-prod` 에 `lab_usage_events`·`lab_rate_minutes`·`lab_idempotency` 테이블과 `lab_customers.overage_policy` 컬럼이 있는지(`wrangler d1 execute ai-news-hub-prod --remote --command "SELECT name FROM sqlite_master WHERE name LIKE 'lab_%'"`).

### 3절 실행 기록

2026-12-30 (KST) 소유자 세션에서 배포 직후 키 없이 가능한 항목을 실행: 3.1·3.2 401, 3.16 `list 0 True`(게시 문장이 아직 없어 빈 배열), 3.17 세 헤더 확인, 3.18~3.22 기대값과 일치. 원격 D1 에 `lab_idempotency`·`lab_rate_minutes`·`lab_usage_events` 테이블과 `overage_policy`·`rotated_from` 컬럼 확인. Worker 버전 `4be31bbe-710f-4802-86b6-d060ab4908c7`. 키가 필요한 3.3~3.15·3.23·3.24 는 미실행.

## 4. 알려진 한계 (어긋남이 아님)

- `fact` 는 항상 `null`, `translations` 는 빈 배열. 엔터티 레지스트리·번역 데이터는 0단계 데이터 작업(DEV-12).
- 출처 기사가 B등급 `independent_report` 근거로 들어간다. 명세 §7.3 0단계의 "보도자료 복제 5건은 cross_checked 가 아니다" 검사는 독립성 그룹 데이터가 생긴 뒤 가능하다.
- 중간 버전의 검증 상태는 첫 제안의 `prev_claim_status` 에서 추정한다.
- 분당 카운터는 D1 행이라 정확하지만 요청마다 쓰기 1회가 든다. 트래픽이 커지면 Rate Limiting 바인딩으로 옮기는 것을 검토(명세 §4.4 에 적음).
- 과금 기록 쓰기가 실패하면 그 요청은 집계에서 빠진다(재시도 없음, 로그만). 명세 §7.3 의 "1% 미만 차이" 허용 범위 안이라고 보았다.

## 5. 1단계 밖에 남은 작업

1. 소유자: 푸시 → 원격 마이그레이션 0004 → `wrangler deploy` → 3절 검증 → 메모리·HANDOFF 에 배포 버전 기록.
2. 소유자: Slack 웹훅 secret (`wrangler secret put`) — 이전 단계부터 미설정.
3. DEV-12: 엔터티 레지스트리(이름 해시 대체), 사실·번역 데이터, 문장별 근거 레코드를 편집 동작이 직접 쓰도록 → 그 다음 `/changes` 커서 로그와 일별 스냅샷(2단계), 웹훅(3단계), MCP.
4. `/LLMLab/docs` 개요 페이지의 "약관도 초안이며…" 문장은 의도적으로 남김(약관이 실제로 초안). 약관 확정 시 제거.
5. `HANDOFF_TASKS.md` 의 OPS-01~16 은 상당수가 이미 끝난 상태인데 `[ ]` 로 남아 있다(D1 id, 마이그레이션, 배포는 2026-12-30 기준 완료). 문서 정리 필요(DEV-09).
6. PR #213 미처리, opencode 개인정보 워크트리 미사용 — 이전 세션에서 넘어온 항목.

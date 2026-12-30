# AI News Hub — Deployment Implementation Handoff and Task Checklist

- Date: 2026-12-30
- Repository path: `AI-News-Hub/`
- Baseline report: `DEPLOYMENT_REVIEW.md` (2026-12-29 UTC)
- Specification: `DEPLOYMENT_TASKS.md`
- Local verification: `QA-CHECKLIST.md`
- Secret rule: never commit passwords, tokens, keys, personal emails, or service credentials. This document contains placeholders only.

## 1. What is implemented in this change

The repository now contains the deployable Worker foundation and deployment assets.

| Area | Implemented | Files |
|---|---|---|
| Worker entry and routing | `GET /` teaser, `/LLMLab`, `/partners`→308 `/LLMLab`, `/llmlab`→308, `/p/admin`, `/news`, `/login`, `/api/*`, `/favicon.ico` | `src/worker.ts` |
| Security headers | CSP self-only, nosniff, no-referrer, X-Frame-Options DENY, Permissions-Policy, `X-Robots-Tag: noindex` on admin/login/API | `src/worker.ts` |
| Teaser page | Korean teaser with links to `/LLMLab`, `/news`, `/login`; mobile/webview-safe; no third-party scripts | `public/teaser.html`, `public/teaser.css` |
| Route path preparation | Client defaults for `/p/admin` (`#dash`), `/login` (`#login`), `/news` (`#list`); admin login/logout redirects to `/p/admin` and `/news#list`; links updated to `/LLMLab` and `/news` | `public/app.js`, `public/partners.html` |
| Supabase auth API | `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/me`; password grant through Supabase Auth; JWKS signature verification for protected requests | `src/worker_api.ts`, `src/worker_auth.ts` |
| Role mapping | Supabase `sub` → D1 `users.supabase_user_id`; auto-provision contributor; `ADMIN_EMAILS` is the authoritative admin allowlist: members are promoted (`admin.granted`), removed members are demoted to contributor on existing sessions and login (`admin.revoked`); suspended account rejected | `src/worker_api.ts`, `src/worker_domain.ts` |
| Login log writer | Writes `login_success`, `login_failed`, `logout`, `refresh_failed` to Supabase `public.login_logs` via service role; HMAC-SHA-256 hashes for email/IP/user-agent; no raw passwords/tokens/PII; logging failure does not block login | `src/worker_auth.ts` |
| Public read APIs | `GET /api/health`, `GET /api/types`, `GET /api/v1/claims`, `GET /api/articles`, `GET /api/articles/{id}` (published/corrected rules; admin scope supported) | `src/worker_api.ts` |
| Fan/reviewer/admin domain APIs | Suggestions, evidence, appeals, reports, review queue/detail/start/approve/reject/hold/overturn/uphold, admin sources/articles/publish/retract/revert, dashboard/metrics/points/audit/reports/users/settings/inquiries, points adjust/confirm-due, report resolve, user suspend | `src/worker_domain.ts`, `src/worker_api.ts` |
| D1 transactions and concurrency | Mutations read state, compute all writes, then commit in one `D1Database.batch()`; `_tx_assert` CHECK guards and conditional updates fail closed; every batch ends with `DELETE FROM _tx_assert` so successful transactions do not accumulate guard rows; audit uniqueness and optimistic retries preserve single approval, single award, audit hash chain and rollback | `src/worker_domain.ts`, `migrations/0002_worker_tx.sql` |
| Admin MFA enforcement | Password login for admin returns `mfa_required`/`mfa_enrolled`/`mfa_factors` (verified factors only) at AAL1; admin APIs require `aal2`; MFA management (list/enroll/delete) requires `aal2` once a verified TOTP factor exists; initial enrollment is allowed at AAL1 only when no verified factor exists; verifying an unverified factor while a verified factor exists is blocked at AAL1; factor list reads Supabase `GET /auth/v1/user` → `user.factors` and fails closed (502) on unknown shapes; login UI lets AAL1 select an existing verified factor and verify to AAL2 | `src/worker_api.ts`, `public/app.js`, `test/mfa_ui_e2e.py` |
| Supabase API key compatibility | New `sb_publishable_...`/`sb_secret_...` keys are sent only in `apikey`; user access tokens are sent in `Authorization: Bearer`; legacy JWT anon/service_role keys keep the historical Bearer compatibility; preferred env names `SUPABASE_PUBLISHABLE_KEY`/`SUPABASE_SECRET_KEY` with fallback to `SUPABASE_ANON_KEY`/`SUPABASE_SERVICE_ROLE_KEY` | `src/worker_auth.ts`, `src/worker_api.ts` |
| Partner APIs | `POST /api/partners/inquiries` (public, D1), `GET /api/admin/inquiries` (admin JWT) | `src/worker_api.ts` |
| Shared rules | Validation, error class, types, policy, badges extracted for both local server and Worker | `src/rules.ts` |
| D1 migration | Full production schema, indexes, append-only triggers; excludes `local_credentials` and dev `sessions`; adds `users.supabase_user_id` and `users.email` unique index | `migrations/0001_init.sql` |
| Supabase migration | `public.login_logs`, indexes, RLS, own-row select policy, service-role-only writes, `cleanup_login_logs(retention_days)` function | `supabase/migrations/0001_login_logs.sql` |
| Wrangler config | `name=ai-news-hub`, compatibility date `2026-12-29`, `nodejs_compat`, assets binding, D1 binding `DB`→`ai-news-hub-prod`, production vars, observability | `wrangler.jsonc` |
| Local Worker env example | Placeholders for `wrangler dev` | `.dev.vars.example` |
| CI workflow | Test job (41 tests + Worker dry-run build) and gated deploy job (D1 migrations + deploy) | `.github/workflows/ai-news-hub-deploy.yml` |
| Tests | Migrations, Worker routing, static asset serving, public APIs, inquiries, Supabase login/refresh/logout flow with mocked Supabase, JWT verification, HMAC log hashing, security headers | `test/worker.test.ts`, `test/worker_auth.test.ts`, `test/migrations.test.ts`, `test/d1_emulator.ts`, `test/jwt_helper.ts` |

Verified locally on 2026-12-30:

- `npm test` → 41 tests passed.
- Browser regression (with local env) → 17 checks passed, including local email login/logout.
- `npx -y wrangler@4 deploy --dry-run --outdir=.wrangler-dist` → bundle built successfully (30.93 KiB / 8.85 KiB gzip, assets read from `public/`).

### 1.1 Current status and remaining limits

- DEV-01 is implemented: the fan, reviewer, and admin domain APIs previously returning `501 NOT_IMPLEMENTED` are ported to Worker+D1 with atomic D1 batches, optimistic guards, retry handling, and tests for permissions, rejection paths, concurrency, rollback, point caps, audit hash chain, and MFA.
- DEV-02 is implemented: admin API access requires a Supabase token with `aal2`; password-only admin login returns `mfa_required`; MFA management requires `aal2` when a verified factor already exists; initial enrollment is allowed at AAL1 only before any verified factor exists; unverified-factor verification alongside an existing verified factor is blocked at AAL1; factor delete requires AAL2; MFA API responses/behavior against real Supabase remain to be verified in OPS-07/OPS-13.
- Admin role is governed by `ADMIN_EMAILS` as the authoritative admin allowlist while request authorization reads D1 `users.role`; removal demotes an admin immediately on the next authenticated request and on login with `admin.revoked` audit; re-adding promotes on login with `admin.granted` audit. Direct manual D1 admin promotion without allowlist membership is not durable.
- These Worker paths are verified with an in-process D1 emulator and mocked Supabase endpoints, not against the remote Cloudflare/Supabase services. Staging verification (OPS-02, OPS-03, OPS-12, OPS-13) is still required.
- D1 does not allow explicit `BEGIN`/`COMMIT`; the Worker uses `D1Database.batch()` plus `_tx_assert` guards. `migrations/0002_worker_tx.sql` must be applied with `0001_init.sql`.
- MFA enforcement applies to the admin role; reviewer MFA is not enabled in this change.
- The Supabase MFA API response shapes and `aal` claims are implemented against the documented flow and mocked tests; verify against the real Supabase project during OPS-07/OPS-13.
- Supabase factor listing was corrected to the documented `GET /auth/v1/user` response (`user.factors`); `GET /auth/v1/factors` is not a listing endpoint in the official Supabase Auth OpenAPI. Unknown/malformed factor responses now return 502 instead of being treated as an empty list.
- Actual Supabase project verification is still required for new API keys, `GET /user` factor payloads, MFA enroll/challenge/verify/delete responses, and PostgREST insert with a `sb_secret_...` key.
- Remaining non-operator items: `token_revoked` log event (DEV-03), optional Turnstile (DEV-04), teaser i18n (DEV-05), production browser smoke tests (DEV-06), `wrangler dev` integration check (DEV-07), observability counters (DEV-08), and doc sync (DEV-09).
- Merged 2026-12-30: admin LLM inquiry filtering/detail/status handling with audit logging, stricter inquiry input validation, and admin UI/tests.
- Operator setup remains blocked until OPS-01 through OPS-16 are completed (D1 database_id, migrations, Supabase URL/anon/JWKS vars, secrets, admin bootstrap/TOTP enrollment, Access/rate-limit checks, deploy, smoke checks, logs privacy, rollback rehearsal).

### 1.2 User-confirmed live verification (not independently re-verified in this local worktree)

The following are owner-confirmed (사용자 확인) results for the deployed service; verification path details were not re-run or independently reproduced in this local workspace.

- Two-factor authentication (admin TOTP login) works on the live service, as confirmed by the owner. This is **user-confirmed**, not an independently re-executed verification result in this workspace.
- Supabase `public.login_logs` exists, and a dummy login-failure record was observed by the owner. Therefore `supabase/migrations/0001_login_logs.sql` does **not** need to be re-applied. Actual log values, account identifiers, and secrets are intentionally not recorded here.
- `OPS-03` remains open only for any remaining RLS/policy/retention verification not covered by the owner confirmation; do not re-run the migration blindly.

### 1.3 LLM inquiry admin notification (Slack webhook)

When `POST /api/partners/inquiries` stores a new row, the Worker posts one Slack message from `ctx.waitUntil` (`src/worker_notify.ts`, hooked in `createInquiry`), so the customer's response is never delayed and a webhook failure never turns into an inquiry failure. The message contains only the inquiry number `I-<id>`, company, product, language, and the link `https://ainews.vibequant.cc/p/admin#inquiries`; the customer's email, name, and message text are intentionally left out so no personal data leaves Cloudflare. Setup: create a Slack Incoming Webhook for the admin channel, then from `AI-News-Hub/` run `npx -y wrangler@4 secret put INQUIRY_NOTIFY_WEBHOOK` and paste the URL (the value is never written to `wrangler.jsonc` or Git; `.dev.vars.example` only has the empty key for `wrangler dev`). If the secret is unset or not a valid URL, notifications are skipped silently. Verify after deploy by submitting a test inquiry on `/LLMLab` and confirming one Slack message with the matching `I-<id>`; delete the test inquiry record afterwards if needed. Covered by `test/worker.test.ts` (webhook called once, 400/network failure still returns 200) and `npm run test:worker-runtime` (mock webhook receives one payload without customer data).

### 1.4 LLM Lab test environment (phase A of the integration spec)

Added 2026-12-30. Administrators issue `anh_test_` keys from `/p/admin#labkeys` (`POST /api/admin/lab/keys`, list, revoke; AAL2 required; audit `lab.key.create` / `lab.key.revoke` record the key id, never the secret). Keys are stored as SHA-256 only (`migrations/0003_lab_keys.sql`: `lab_customers`, `lab_api_keys`, `lab_usage_daily`). `src/worker_lab.ts` answers `/api/v1/search`, `/entities*`, `/claims/{id}*`, `/articles/{id}`, `/account`, `/usage`, `/keys` from the fixed fictional data set in `src/lab_fixture.ts` (NOVALINE: a correction, a dispute, a retraction with `stop_using`, a withdrawal with `delete_copies`, a merged entity and a namesake). Test requests count as `unbilled_requests`; nothing is billed. Live keys are refused at issue time, and would get `503 UNAVAILABLE`. The legacy `GET /api/v1/claims` still answers, now with `Deprecation: true`. Browser sandbox: `/LLMLab/sandbox` (`public/lab-sandbox.{html,css,js}`, key kept in `sessionStorage` only). Docs pages now say "callable with test keys", link the sandbox, carry Open Graph and JSON-LD metadata; `public/lab-docs/llms.txt` lists what answers today; `robots.txt` and `sitemap.xml` are served. Tests: `test/lab_api.test.ts` (every answer validated against `openapi.json` by `test/openapi_schema.ts`), `test/migrations.test.ts`, `scripts/dev07-local-regression.mjs` (176 checks).

Not done yet (phase B = spec §7.3 phase 1 proper): live keys with real data from the editorial tables, enforced per-minute limits, key rotation, `Idempotency-Key`, metering of billable queries, `/changes`, snapshots, webhooks, MCP, partner news. Remote D1 needs migration 0003 (`npm run d1:migrate:remote`) before or with the deploy of this change.

### 1.5 LLM Lab phase 1: live keys, metering, limits (spec §7.3 phase 1)

Added 2026-12-30 after 1.4. `migrations/0004_lab_live.sql` adds `lab_customers.overage_policy`, `lab_api_keys.rotated_from`, `lab_rate_minutes` (per customer/class/UTC minute counter), `lab_idempotency` (24 h outcomes for `Idempotency-Key`) and `lab_usage_events` (one line per authenticated request). `src/lab_live.ts` maps the editorial tables to the spec objects per README §2.4 (corrected claims need grade A evidence or two independent grade B hosts, else held back; retracted → 410 `stop_using`; source rights lost → 410 `delete_copies`; entities derived from `articles.artist`). `src/worker_lab.ts` now serves live keys, enforces the tier's per-minute query limit and 30/min management limit (429 + `Retry-After`), bills one query per successful 200 query-class call for live keys, blocks at the included volume when the customer chose `overage_policy: block` (403 `VOLUME_CAP_REACHED`), serves `GET /usage/logs/{date}` (gzip NDJSON) and `POST /keys/{id}/rotate` (idempotent; replay returns `secret: null` with `Idempotency-Replayed: true`). Admins issue live keys with tier and overage policy from `/p/admin#labkeys`; at most 10 active keys per customer and environment. The partner page sample moved to `/api/public/sample-claims` (20 items); `GET /api/v1/claims` keeps answering with `Deprecation`, `Sunset` (2027-12-31) and `Link`. Spec version 0.3.0; implemented operations carry `x-implementation-status: live`.

Deployed 2026-12-30 (KST): commit `c268d88e` on main, remote migration 0004 applied, Worker version `4be31bbe-710f-4802-86b6-d060ab4908c7`. Keyless live checks of `VERIFY_LAB_PHASE1.md` §3 passed; the key-based checks (3.3–3.15, 3.23–3.24) are for the owner or a reviewer with issued keys.

Known limits: `fact` is always null and `translations` empty (no entity registry or translation data yet; phase 0 work), the source article is supplied as grade B `independent_report` evidence, and the verification status of intermediate claim versions is inferred from the first suggestion's `prev_claim_status`. Remote D1 needs migration 0004 before the deploy.

## 2. Task checklist

Check boxes only when the task is completed with evidence. Add date, owner, and a sanitized evidence note; never paste secrets or personal data.

### 2.1 Operator / other LLM — Supabase and Cloudflare setup

- [ ] **OPS-01 D1 database ID**: replace `REPLACE_WITH_AI_NEWS_HUB_PROD_D1_DATABASE_ID` in `wrangler.jsonc` with the real `database_id` of D1 database `ai-news-hub-prod` (from Cloudflare dashboard or `npx wrangler@4 d1 list`). The ID is not a secret, but do not overwrite it with a different database.
- [ ] **OPS-02 D1 migration**: apply all migrations (`0001_init.sql`, `0002_worker_tx.sql`) to remote D1: `npx wrangler@4 d1 migrations apply ai-news-hub-prod --remote` (authenticated through Cloudflare). Verify tables, indexes, `_tx_assert`, `uq_audit_prev`, and append-only triggers in D1. Confirm `local_credentials` and `sessions` do not exist.
- [ ] **OPS-03 Supabase login-log migration**: table existence and a dummy failed-login record are **user-confirmed** on the live project; do **not** re-apply `supabase/migrations/0001_login_logs.sql`. Remaining: verify RLS/policies/grants and retention cleanup if not already checked. Project: `AI-News-Projet`, Seoul.
- [ ] **OPS-04 Login-log retention**: schedule `select public.cleanup_login_logs(90);` daily via Supabase pg_cron if available on Free; otherwise add a Cloudflare Worker Cron Trigger or scheduled GitHub Action. Log retention is 90 days; monitor Supabase 500 MB database usage.
- [ ] **OPS-05 Worker non-secret vars**: set `SUPABASE_URL` and `SUPABASE_ANON_KEY` for the Supabase project (JWKS URL can be derived from `SUPABASE_URL` or set explicitly as `SUPABASE_JWKS_URL`). Keep `ENVIRONMENT=production`, `APP_BASE_URL=https://ainews.vibequant.cc`, `DEV_LOGIN=0`, `EMAIL_LOGIN=0`, `LOG_RETENTION_DAYS=90`. Add these to Wrangler config or dashboard and confirm dashboard and repo agree.
- [ ] **OPS-06 Worker secrets**: set via `npx wrangler@4 secret put <NAME>` or dashboard:
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `LOG_IP_HASH_SALT` (generate a random 32+ byte value, e.g. `openssl rand -hex 32`; store in password manager)
  - `ADMIN_EMAILS` (comma-separated owner/admin emails; do not commit real addresses)
  - `TURNSTILE_SECRET_KEY` only if Turnstile is enabled later
  - `INQUIRY_NOTIFY_WEBHOOK` (Slack Incoming Webhook URL for new LLM inquiry alerts; optional, see 1.3)
- [ ] **OPS-07 Admin bootstrap**: create/confirm the owner admin user in Supabase Auth (email confirmed), enroll TOTP, and record the admin email out-of-band for `ADMIN_EMAILS` and Cloudflare Access allowlist. Do not store the password in Git or tickets. The owner's email in `ADMIN_EMAILS` is promoted to `admin` on login/first login.
- [x] **OPS-08 MFA enforcement**: Worker enforces AAL2 for admin APIs and the login UI supports TOTP enrollment/verification (DEV-02). Owner must still enroll TOTP in OPS-07 and verify with a real Supabase project before launch.
- [ ] **OPS-09 Access policy verification**: confirm Cloudflare Access application still covers `/p/admin` and `/p/admin/*` with the approved admin email allowlist and 6-hour session. Test: anonymous challenge, approved admin pass, non-approved account deny, session expiry re-challenge. WARP-only restriction remains Phase 2.
- [ ] **OPS-10 Rate limit verification**: after deploy, from a controlled test IP, verify normal login/inquiry traffic passes and requests above the configured threshold are temporarily blocked and recover after the window. Confirm Cloudflare event logs match. Do not test with real customer traffic.
- [ ] **OPS-11 GitHub deployment setup**: create GitHub secrets `CLOUDFLARE_API_TOKEN` (least privilege: Workers Scripts edit, Workers Routes edit, D1 edit, account read as needed) and `CLOUDFLARE_ACCOUNT_ID`. Set repository variable `AI_NEWS_HUB_DEPLOY_ENABLED=true` only when ready to deploy on `main` push. Protect the `production` environment if available. Do not store Supabase secrets in GitHub.
- [ ] **OPS-12 Deploy**: run `npx wrangler@4 deploy` from `AI-News-Hub/` or trigger the gated workflow. Record Worker version/deployment ID.
- [ ] **OPS-13 Post-deploy smoke checks**:
  - `GET https://ainews.vibequant.cc/` → teaser page (not Hello World)
  - `GET /LLMLab` → trilingual LLM page; `/partners` → 308 `/LLMLab`
  - `GET /p/admin` → Cloudflare Access challenge when unauthenticated
  - `GET /api/health` → `{"ok":true,"env":"production"}`
  - `GET /api/v1/claims` → `[]` or seeded verified claims
  - Login with approved test account, logout, refresh; confirm wrong password returns 401 generic
  - Confirm `public.login_logs` receives hashed `login_success` / `login_failed` / `logout` rows and no raw email/IP/token
  - Confirm `POST /api/partners/inquiries` stores a D1 row and admin can read `/api/admin/inquiries`
  - Confirm `/api/dev/login` returns 404/501-style failure (not available)
- [ ] **OPS-14 Logs privacy review**: inspect Workers Logs and invocation logs after real requests. Confirm absence of passwords, JWTs, refresh tokens, auth codes, raw emails, and secrets. Record result.
- [ ] **OPS-15 Backup and rollback**: record deployed Worker version, D1 export/backup, Supabase auth/RLS snapshot; rehearse Worker rollback and D1 restoration on a copy before launch. Verify data consistency after rollback.
- [ ] **OPS-16 Documentation sync**: update `DEPLOYMENT_REVIEW.md` checklist statuses with dates, owners, sanitized evidence. Confirm Supabase actual project name `AI-News-Projet` is used consistently in deployment notes.

### 2.2 Developer / other LLM — remaining implementation tasks

- [x] **DEV-01 D1 transactional application port** (done 2026-12-30; see `src/worker_domain.ts` and Worker tests): port the fan, reviewer, and admin domain APIs from local Node/SQLite `Service` to Worker+D1. Requirements:
  - Preserve all existing business rules and error codes from `src/service.ts` and current tests.
  - D1 does not allow explicit SQL transaction control; use `D1Database.batch()` for atomic multi-statement writes and unique constraints/idempotency keys for concurrency (double approve, concurrent review, point award once, audit hash chain).
  - Ensure append-only triggers remain satisfied; rollback must leave claim version, article version, suggestion, ledger, notifications, and audit log consistent.
  - Implement list: `POST /api/articles/{id}/suggestions`, `POST /api/suggestions/{id}/appeal`, `POST /api/suggestions/{id}/evidence`, `POST /api/reports`, `GET /api/review/queue`, `GET /api/review/suggestions/{id}`, `POST /api/review/suggestions/{id}/{action}`, `POST /api/admin/articles/{id}/{action}`, `POST /api/admin/suggestions/{id}/revert`, `GET /api/admin/dashboard`, `/metrics`, `/points`, `/audit`, `/reports`, `/sources`, `/users`, `/suggestions`, `/settings`, `POST /api/admin/sources`, `/api/admin/articles`, `/api/admin/points/adjust`, `/api/admin/points/confirm-due`, `/api/admin/users/{id}/suspend`, `/api/admin/reports/{id}/resolve`.
  - Add D1 tests for double-approve, 4-way concurrency, stale-base rejection, ledger idempotency, and failed-write rollback (D1 batch semantics).
- [x] **DEV-02 MFA enforcement (admin)** (done 2026-12-30; admin AAL2 enforced; TOTP endpoints and login UI added): Supabase `aal2` is required for admin APIs; admin password login returns `mfa_required`; TOTP list/enroll/challenge/verify endpoints and login UI are implemented. Reviewer MFA is not enabled in this change.
- [ ] **DEV-03 Login log event completeness**: add `token_revoked` logging where applicable; ensure `refresh_failed` records no PII; verify retention cleanup job result count and failure handling.
- [ ] **DEV-04 Turnstile (optional)**: add server-side Siteverify for partner inquiry and/or login when owner approves; keep secret in Worker secrets; test mobile/webview compatibility.
- [ ] **DEV-05 Teaser/i18n**: optional English/Chinese teaser variants and login/help copy; add OG metadata validation; no third-party scripts.
- [ ] **DEV-06 Production browser tests**: add Playwright smoke tests against staging/preview URL for `/`, `/LLMLab`, `/p/admin` (Access-compatible manual step), `/news`, login/logout, mobile widths, `noindex` headers.
- [x] **DEV-07 Worker dev verification** (done 2026-12-30; cached Wrangler 4.177.0 `wrangler dev --local`, isolated temp D1, mock Supabase): 111 runtime checks passed including 0001→0002 migrations, writes, concurrent approvals/writes, forced rollback, daily/monthly caps, audit chain, `_tx_assert` cleanup, mock AAL1 denial/AAL2 allow. Re-run with `npm run test:worker-runtime` (no downloads; uses cached wrangler).
- [ ] **DEV-08 Observability**: add safe error metrics/counters without PII; ensure logging failures from login log writer surface as sanitized warnings and do not break login.
- [x] **DEV-10 LLM Lab test environment** (done 2026-12-30; see 1.4): admin-issued `anh_test_` keys, fixture-backed `/api/v1` lookup and account endpoints, sandbox page, docs/llms.txt/SEO pass.
- [x] **DEV-11 LLM Lab phase 1 (live keys)** (done 2026-12-30; see 1.5): live data source, live key issue with tier and overage policy, enforced per-minute limits, rotation with overlap and `Idempotency-Key`, billable metering, usage log download, schema-validated tests.
- [ ] **DEV-12 LLM Lab phase 0 data and phase 2 sync**: entity registry (replace the artist-name hash), facts and translations, evidence records per claim written by editorial actions, then `/changes` cursor log and daily snapshots per spec §6.4 and §6.5.
- [ ] **DEV-09 Documentation**: update `QA-CHECKLIST.md` with Worker implementation rows and test counts after DEV-01; keep `DEPLOYMENT_TASKS.md`, `DEPLOYMENT_REVIEW.md`, and this file consistent.

### 2.3 Already verified locally (do not redo unless code changes)

- [x] Unit/HTTP/migration/Worker tests: `npm test` → 53 passed (2026-12-30).
- [x] Browser regression: local login flow was previously verified with local env; this run without credentials → 15 PASS + 1 SKIP (login).
- [x] Worker dry-run bundle after DEV-01/DEV-02 (cached wrangler, no download): success — 89.53 KiB / 20.97 KiB gzip.
- [x] Local runtime regression: `npm run test:worker-runtime` (cached wrangler only, isolated temp D1 + mock Supabase that enforces new-key header rules) → 123 checks passed; final `_tx_assert` rows 0; audit chain valid (55 rows); AAL1 selects existing verified factor→AAL2, MFA management AAL1/AAL2, live `ADMIN_EMAILS` revocation verified with mock auth; repo `wrangler.jsonc` preserved.
- [x] MFA UI regression: `python3 test/mfa_ui_e2e.py` → AAL1 admin chooses existing verified factor, enters normal code, reaches AAL2 session.
- [x] Independent edge checks (2026-12-29 UTC): TLS certificate valid, HTTP→HTTPS 308 preserves path/query, `/p/admin` and `/p/admin/` redirect anonymously to Cloudflare Access (documented in `DEPLOYMENT_REVIEW.md`).
- [x] Secret scan: no passwords, personal email, or service keys in repository files.

## 3. Useful commands

```bash
cd AI-News-Hub
npm test
npm run worker:dry-run
npm run d1:migrate:local
npm run worker:dev          # needs .dev.vars with placeholders filled
npx -y wrangler@4 d1 list
npx -y wrangler@4 secret put SUPABASE_SERVICE_ROLE_KEY
npx -y wrangler@4 deploy
npm run d1:migrate:remote      # once per new migration, before the deploy that needs it
```

Supabase SQL Editor: execute `supabase/migrations/0001_login_logs.sql`.

## 4. Evidence template

| Task ID | Date (UTC) | Owner | Result | Sanitized evidence |
|---|---|---|---|---|
| OPS-01 | | | | |
| OPS-02 | | | | |
| OPS-03 | | | | |
| OPS-05 | | | | |
| OPS-06 | | | | (secret names only, no values) |
| OPS-07 | | | | |
| OPS-09 | | | | (redact emails and Access URLs) |
| OPS-10 | | | | |
| OPS-12 | | | | Worker version/deployment id |
| OPS-13 | | | | HTTP status/header summary only |
| OPS-14 | | | | |
| OPS-15 | | | | |
| DEV-01 | | | | |
| DEV-02 | | | | |

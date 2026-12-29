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
| Role mapping | Supabase `sub` → D1 `users.supabase_user_id`; auto-provision contributor; owner email in `ADMIN_EMAILS` becomes admin; suspended account rejected | `src/worker_api.ts` |
| Login log writer | Writes `login_success`, `login_failed`, `logout`, `refresh_failed` to Supabase `public.login_logs` via service role; HMAC-SHA-256 hashes for email/IP/user-agent; no raw passwords/tokens/PII; logging failure does not block login | `src/worker_auth.ts` |
| Public read APIs | `GET /api/health`, `GET /api/types`, `GET /api/v1/claims`, `GET /api/articles`, `GET /api/articles/{id}` (published/corrected rules; admin scope supported) | `src/worker_api.ts` |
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

### 1.1 Known limitation in this change (important)

The Worker currently implements **auth, login logs, teaser, LLM page serving, public read APIs, inquiries, health, and `/api/me`**. It does **not** yet port these existing local application APIs to D1:

- Fan write flows: `POST /api/articles/{id}/suggestions`, `POST /api/suggestions/{id}/evidence`, `POST /api/suggestions/{id}/appeal`, `POST /api/reports`
- Review flow: `GET /api/review/queue`, `GET /api/review/suggestions/{id}`, `POST /api/review/suggestions/{id}/*`
- Admin flows: articles register/action/revert, sources, dashboard, metrics, points, audit, reports resolve, users suspend, settings
- Local dev login / local email login (intentionally excluded from production)

These endpoints return `501 NOT_IMPLEMENTED` on the Worker until the async D1 port is completed (Section 2.2). D1 supports transactions only through `batch()`, not explicit `BEGIN`/`COMMIT`, so the port must preserve the existing single-approval, single-award, audit-chain, and rollback guarantees using D1 batches and unique constraints. Do not deploy the full admin/fan workflow as complete until this task is done and verified.

## 2. Task checklist

Check boxes only when the task is completed with evidence. Add date, owner, and a sanitized evidence note; never paste secrets or personal data.

### 2.1 Operator / other LLM — Supabase and Cloudflare setup

- [ ] **OPS-01 D1 database ID**: replace `REPLACE_WITH_AI_NEWS_HUB_PROD_D1_DATABASE_ID` in `wrangler.jsonc` with the real `database_id` of D1 database `ai-news-hub-prod` (from Cloudflare dashboard or `npx wrangler@4 d1 list`). The ID is not a secret, but do not overwrite it with a different database.
- [ ] **OPS-02 D1 migration**: apply `migrations/0001_init.sql` to remote D1: `npx wrangler@4 d1 migrations apply ai-news-hub-prod --remote` (authenticated through Cloudflare). Verify tables, indexes, and append-only triggers in D1. Confirm `local_credentials` and `sessions` do not exist.
- [ ] **OPS-03 Supabase login-log migration**: run `supabase/migrations/0001_login_logs.sql` in Supabase SQL Editor (project `AI-News-Projet`, Seoul). Verify `public.login_logs`, indexes, RLS enabled, `login_logs_select_own` policy, no anon insert policy, and `cleanup_login_logs` execute grant to service_role only.
- [ ] **OPS-04 Login-log retention**: schedule `select public.cleanup_login_logs(90);` daily via Supabase pg_cron if available on Free; otherwise add a Cloudflare Worker Cron Trigger or scheduled GitHub Action. Log retention is 90 days; monitor Supabase 500 MB database usage.
- [ ] **OPS-05 Worker non-secret vars**: set `SUPABASE_URL` and `SUPABASE_ANON_KEY` for the Supabase project (JWKS URL can be derived from `SUPABASE_URL` or set explicitly as `SUPABASE_JWKS_URL`). Keep `ENVIRONMENT=production`, `APP_BASE_URL=https://ainews.vibequant.cc`, `DEV_LOGIN=0`, `EMAIL_LOGIN=0`, `LOG_RETENTION_DAYS=90`. Add these to Wrangler config or dashboard and confirm dashboard and repo agree.
- [ ] **OPS-06 Worker secrets**: set via `npx wrangler@4 secret put <NAME>` or dashboard:
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `LOG_IP_HASH_SALT` (generate a random 32+ byte value, e.g. `openssl rand -hex 32`; store in password manager)
  - `ADMIN_EMAILS` (comma-separated owner/admin emails; do not commit real addresses)
  - `TURNSTILE_SECRET_KEY` only if Turnstile is enabled later
- [ ] **OPS-07 Admin bootstrap**: create/confirm the owner admin user in Supabase Auth (email confirmed), enroll TOTP, and record the admin email out-of-band for `ADMIN_EMAILS` and Cloudflare Access allowlist. Do not store the password in Git or tickets. The owner's email in `ADMIN_EMAILS` is promoted to `admin` on login/first login.
- [ ] **OPS-08 MFA enforcement**: Supabase TOTP is enabled, but the Worker currently does not enforce an AAL2/MFA challenge for admin login. Add MFA enforcement (see DEV-02) before production admin use, or explicitly accept the interim risk with owner sign-off.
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

- [ ] **DEV-01 D1 transactional application port**: port the fan, reviewer, and admin domain APIs from local Node/SQLite `Service` to Worker+D1. Requirements:
  - Preserve all existing business rules and error codes from `src/service.ts` and current tests.
  - D1 does not allow explicit SQL transaction control; use `D1Database.batch()` for atomic multi-statement writes and unique constraints/idempotency keys for concurrency (double approve, concurrent review, point award once, audit hash chain).
  - Ensure append-only triggers remain satisfied; rollback must leave claim version, article version, suggestion, ledger, notifications, and audit log consistent.
  - Implement list: `POST /api/articles/{id}/suggestions`, `POST /api/suggestions/{id}/appeal`, `POST /api/suggestions/{id}/evidence`, `POST /api/reports`, `GET /api/review/queue`, `GET /api/review/suggestions/{id}`, `POST /api/review/suggestions/{id}/{action}`, `POST /api/admin/articles/{id}/{action}`, `POST /api/admin/suggestions/{id}/revert`, `GET /api/admin/dashboard`, `/metrics`, `/points`, `/audit`, `/reports`, `/sources`, `/users`, `/suggestions`, `/settings`, `POST /api/admin/sources`, `/api/admin/articles`, `/api/admin/points/adjust`, `/api/admin/points/confirm-due`, `/api/admin/users/{id}/suspend`, `/api/admin/reports/{id}/resolve`.
  - Add D1 tests for double-approve, 4-way concurrency, stale-base rejection, ledger idempotency, and failed-write rollback (D1 batch semantics).
- [ ] **DEV-02 MFA enforcement**: enforce AAL2 for admin/reviewer (Supabase MFA challenge flow) or gate admin APIs on `aal === 'aal2'`; write tests and document fallback if the chosen Supabase flow requires additional endpoints.
- [ ] **DEV-03 Login log event completeness**: add `token_revoked` logging where applicable; ensure `refresh_failed` records no PII; verify retention cleanup job result count and failure handling.
- [ ] **DEV-04 Turnstile (optional)**: add server-side Siteverify for partner inquiry and/or login when owner approves; keep secret in Worker secrets; test mobile/webview compatibility.
- [ ] **DEV-05 Teaser/i18n**: optional English/Chinese teaser variants and login/help copy; add OG metadata validation; no third-party scripts.
- [ ] **DEV-06 Production browser tests**: add Playwright smoke tests against staging/preview URL for `/`, `/LLMLab`, `/p/admin` (Access-compatible manual step), `/news`, login/logout, mobile widths, `noindex` headers.
- [ ] **DEV-07 Worker dev verification**: run `npx wrangler@4 dev` with local D1 and `.dev.vars` placeholders; verify `/api/health`, static routes, auth against a test Supabase project (or mocked JWKS), and D1 migration apply locally (`npm run d1:migrate:local`).
- [ ] **DEV-08 Observability**: add safe error metrics/counters without PII; ensure logging failures from login log writer surface as sanitized warnings and do not break login.
- [ ] **DEV-09 Documentation**: update `QA-CHECKLIST.md` with Worker implementation rows and test counts after DEV-01; keep `DEPLOYMENT_TASKS.md`, `DEPLOYMENT_REVIEW.md`, and this file consistent.

### 2.3 Already verified locally (do not redo unless code changes)

- [x] Unit/HTTP/migration/Worker tests: `npm test` → 41 passed (2026-12-30).
- [x] Browser regression: `python3 test/browser_e2e.py` with local env → 17 checks passed (2026-12-30).
- [x] Worker dry-run bundle: `npx -y wrangler@4 deploy --dry-run --outdir=.wrangler-dist` → success.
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

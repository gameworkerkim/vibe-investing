# AI News Hub — Supabase & Cloudflare Deployment Task List and Settings Specification

Status: ready for implementation (not yet deployed)
Observed baseline (2026-12-29 UTC): see `DEPLOYMENT_REVIEW.md`. Actual Supabase project is `AI-News-Projet` (planned name in Section 3 was `ai-news-hub-prod`); Cloudflare D1 database is `ai-news-hub-prod`.
Audience: the engineer or LLM agent who will provision Supabase, Cloudflare, and the production cutover
Repository path: `AI-News-Hub/`
Owner: Betalabs Inc. (Dennis Kim)
Last updated: 2026-12-29

## 0. Read this first

- Follow every unchecked task in order. Do not skip the verification step attached to a task.
- Never commit real credentials, personal email addresses, API keys, service role keys, database passwords, or `.env` files. Use placeholders in this document and store real values in Supabase/Cloudflare secret stores or the team password manager.
- The existing local app must keep working: `npm test` (34 tests) and `python3 test/browser_e2e.py` (17 checks) are the regression baseline.
- Production must not use the local password login, the local SQLite file, or the development account selector. Those are local-only tools.
- If a Cloudflare free-tier limit differs from what is written here, check the current Cloudflare dashboard and record the actual value in the deployment notes. Do not upgrade to a paid plan without owner approval.

## 1. Target outcome

Primary public URLs:

| URL | Content | Access |
|---|---|---|
| `https://ainews.vibequant.cc/` | Teaser page | Public |
| `https://ainews.vibequant.cc/LLMLab` | LLM company page (current `/partners`) | Public |
| `https://ainews.vibequant.cc/p/admin` | Admin console (current admin shell) | Admin only; later WARP-only |
| `https://ainews.vibequant.cc/news` | Fan news hub (proposed path, pending owner confirmation) | Public read, logged-in write |
| `https://ainews.vibequant.cc/login` | Email login page | Public |

Notes:

- DNS hostnames are case-insensitive; the canonical host is lowercase `ainews.vibequant.cc`. The path `/LLMLab` is case-sensitive; keep it exactly as written and add `/llmlab` → `/LLMLab` redirect.
- `/p/admin` is the admin route from the first deployment. Cloudflare WARP-only access is Phase 2. Phase 1 must already restrict `/p/admin` with Cloudflare Access and admin-role authorization.
- Do not expose `/p/admin` in public navigation, sitemap, or `robots.txt` allow lists. Return `X-Robots-Tag: noindex, nofollow` on `/p/admin*`.

Target architecture:

```
Browser (mobile / webview / desktop)
        │ HTTPS
        ▼
Cloudflare edge for ainews.vibequant.cc
  - DNS, TLS, WAF, rate limiting, Turnstile (optional)
  - Cloudflare Access in front of /p/admin (Phase 1)
  - WARP-only policy for /p/admin (Phase 2)
        │
        ▼
Cloudflare Worker "ai-news-hub" (Free plan)
  - Static Assets: teaser, /LLMLab, /p/admin, fan hub
  - API routes: /api/*
  - JWT verification using Supabase JWKS
  - D1 binding for application data
        │                                   │
        ▼                                   ▼
Cloudflare D1 (app data, SQLite schema)     Supabase
                                              - Auth: email/password, sessions, MFA
                                              - Postgres: login_logs only
```

Separation of responsibilities:

- Supabase Auth owns identities, passwords, email confirmation, MFA, token issuance, and refresh.
- Supabase Postgres stores only authentication/login logs (`public.login_logs`) for this phase. Application business data stays in Cloudflare D1.
- Cloudflare D1 is the source of truth for application roles (`users.role`), articles, claims, suggestions, points, reports, and the existing hash-chained `audit_log`.
- If the owner later decides to move all application data to Supabase Postgres, stop and get a new design review. Do not mix both silently.

## 2. Free-tier budget and constraints (verify at setup)

### 2.1 Supabase Free plan

| Item | Free limit | Impact on this project |
|---|---|---|
| Database size | 500 MB per project | Store only lean login logs; keep retention 90 days; do not store article bodies or media in Supabase |
| Active projects | 2 per organization | Use one project `ai-news-hub-prod`; keep a second slot for staging only if truly needed |
| Inactivity pause | 7 days | Staging may pause; resume manually. Do not add aggressive keepalive traffic |
| API requests | Unlimited | Still rate-limit login endpoints at Cloudflare |
| Auth MAU | 50,000 | Sufficient for MVP; monitor |
| File storage | 1 GB | Not used in this phase |
| Egress | 5 GB | Login log reads are admin-only; keep responses small |

SSO constraint (already confirmed):

- SAML 2.0 SSO is not included in Free. Do not attempt to enable SAML on the Free plan.
- Custom OAuth/OIDC providers are limited to 3 on Free and can be added with the `custom:` prefix. Use this later for Google Workspace or Microsoft Entra ID if SSO is needed. It is optional for the first deployment.

### 2.2 Cloudflare Free plan (verify current dashboard limits)

| Item | Free limit (verify) | Impact on this project |
|---|---|---|
| Workers requests | 100,000/day | Fine for MVP; static asset requests are free |
| Workers CPU time | 10 ms per invocation | Do not run scrypt/bcrypt in the Worker. Supabase handles password hashing; Worker verifies JWTs against cached JWKS |
| Workers Static Assets | Included | Serve HTML/CSS/JS from the Worker asset binding |
| D1 storage | 5 GB | Sufficient; current SQLite data is tiny |
| D1 reads/writes | 5,000,000 rows read/day, 100,000 rows written/day | Login log writes go to Supabase, not D1 |
| KV | 100,000 reads/day, 1,000 writes/day, 1 GB | Use only for small caches (JWKS, throttles) |
| R2 | 10 GB-month storage, free egress | Not needed for this phase |
| Cloudflare Access | Zero Trust Free, up to 50 users | Protect `/p/admin` |
| WARP | Free client | Phase 2 WARP-only admin access |
| WAF rate limiting | Check current Free rule allowance | Apply at least one rule to `/api/auth/login`; fallback to Worker/D1/KV throttle |
| Turnstile | Free | Optional on login and partner inquiry forms |

## 3. Supabase settings checklist

### 3.1 Project provisioning

- [ ] **SB-01** Create (or confirm) the Supabase organization and project.
  - Project name: `ai-news-hub-prod`
  - Region: closest to Korea, preferably `ap-northeast-2` (Seoul) if available
  - Database password: generate a long random password, store it in the team password manager, never in the repository
  - Organization plan: Free (confirm current limits in dashboard)
- [ ] **SB-02** Record the project reference and URLs in the deployment notes (not secrets):
  - Project URL: `https://<PROJECT_REF>.supabase.co`
  - JWKS URL: `https://<PROJECT_REF>.supabase.co/auth/v1/.well-known/jwks.json`
  - JWKS URL is needed by the Cloudflare Worker.
- [ ] **SB-03** Choose one signing-key mode and document it:
  - Preferred: asymmetric JWT signing keys (ECC/RSA) with JWKS; the Worker verifies with JWKS.
  - Legacy shared `JWT secret` is not allowed in source code. If it must be used temporarily, store it as a Cloudflare Worker secret only and record a migration task to asymmetric keys.

### 3.2 Authentication settings

- [ ] **SB-04** Authentication → URL Configuration:
  - Site URL: `https://ainews.vibequant.cc`
  - Additional Redirect URLs:
    - `https://ainews.vibequant.cc/**`
    - `http://127.0.0.1:8787/**` (only if local Supabase login testing is needed; remove before public launch if unused)
  - Do not use wildcard redirects for unrelated domains.
- [ ] **SB-05** Authentication → Providers:
  - Enable **Email** provider (email + password).
  - Disable anonymous sign-ins.
  - Phase 1 policy: **invite-only**. Turn off public self-signup until the owner approves public registration, terms, age policy, and email sending.
  - Admin creates accounts with the Supabase Admin API or dashboard and sets `email_confirm: true` for approved users.
- [ ] **SB-06** Authentication → Email:
  - Phase 1: built-in email is acceptable only for owner-triggered admin invitations/password reset tests. Do not rely on it for public traffic.
  - Before public signup: configure a custom SMTP provider within free quota (for example Resend/Brevo free tier), set sender name/address, and test verification and reset emails.
  - Prepare email templates later in Korean, English, and Chinese if multilingual auth is enabled.
- [ ] **SB-07** Authentication → Password and session policy:
  - Minimum password length: 12 for production users (do not reuse the short local dev password).
  - Require a mix of character classes if the dashboard option is available.
  - JWT expiry: short-lived access token (for example 1 hour); refresh token rotation enabled.
  - Revoke sessions on password change.
- [ ] **SB-08** Authentication → Rate Limits:
  - Record and set explicit limits for email/password sign-in, token refresh, and email sending.
  - Keep stronger per-IP throttling at Cloudflare for `/api/auth/login`.
- [ ] **SB-09** Authentication → Multi-Factor Authentication:
  - Enable TOTP MFA.
  - Require MFA for admin accounts. Admin bootstrap must guide the owner to enroll TOTP during first login.
- [ ] **SB-10** Custom OIDC providers (optional, later):
  - Free plan allows up to 3 custom providers with `custom:` prefix.
  - If owner requests workspace SSO, register the OIDC issuer URL (Google Workspace or Microsoft Entra ID) and client credentials in the dashboard.
  - Do not build SAML SSO; that requires a paid plan.
- [ ] **SB-11** Bootstrap the owner/admin account:
  - Create the owner's admin user by email through the Supabase dashboard or Admin API.
  - Set `email_confirm: true`; do not write the password into any file or document.
  - Add the owner email to the Cloudflare `ADMIN_EMAILS` secret (comma-separated). Do not hardcode it in the repository.
  - Require MFA enrollment on first login.

### 3.3 Login log database (Supabase Postgres)

- [ ] **SB-12** Create the login log table with the following SQL (run in SQL Editor; adjust nothing silently without recording the change):

```sql
create table if not exists public.login_logs (
  id bigint generated always as identity primary key,
  user_id uuid null references auth.users(id) on delete set null,
  email_hash text null,
  event text not null check (event in ('login_success','login_failed','logout','refresh_failed','token_revoked')),
  provider text not null default 'email',
  ip_hash text null,
  user_agent_hash text null,
  reason text null,
  created_at timestamptz not null default now()
);

create index if not exists ix_login_logs_created_at on public.login_logs (created_at desc);
create index if not exists ix_login_logs_user_created on public.login_logs (user_id, created_at desc);
create index if not exists ix_login_logs_event_created on public.login_logs (event, created_at desc);

alter table public.login_logs enable row level security;
revoke all on public.login_logs from anon, authenticated;
grant select on public.login_logs to authenticated;

drop policy if exists "login_logs_select_own" on public.login_logs;
create policy "login_logs_select_own"
  on public.login_logs for select
  to authenticated
  using (user_id = auth.uid());

-- Service role bypasses RLS and is used only by the Cloudflare Worker server-side.
-- Do not create anon insert/update/delete policy.
```

- [ ] **SB-13** Retention and storage budget:
  - Retain login logs for 90 days.
  - Add a scheduled cleanup job (Supabase cron/pg_cron if available on Free, otherwise a Cloudflare Worker Cron Trigger or scheduled GitHub Action) that deletes rows older than 90 days, in batches.
  - Never store passwords, access tokens, refresh tokens, JWTs, raw IP addresses, or raw emails in `login_logs`. Store `email_hash` and `ip_hash` using HMAC-SHA-256 with `LOG_IP_HASH_SALT` from Worker secrets.
  - `email_hash` and `ip_hash` must be computed server-side; the Worker must not log secrets or tokens.
- [ ] **SB-14** Decide the preferred log writer implementation:
  - Recommended: the Cloudflare Worker calls Supabase PostgREST (`https://<PROJECT_REF>.supabase.co/rest/v1/login_logs`) with the service role key after each auth event.
  - Write logging failures without blocking login success; use `ctx.waitUntil()` and emit a sanitized error metric.
  - Verify RLS: `anon` cannot select/insert; `authenticated` can select only rows where `user_id = auth.uid()`; service role can insert. Test from the SQL Editor using `set role authenticated` carefully or via API tests.

### 3.4 Supabase secrets and values

| Name | Where | Value / example | Notes |
|---|---|---|---|
| `SUPABASE_URL` | Cloudflare Worker variable (non-secret) | `https://<PROJECT_REF>.supabase.co` | Public project URL |
| `SUPABASE_PUBLISHABLE_KEY` (preferred; fallback `SUPABASE_ANON_KEY`) | Cloudflare Worker variable (non-secret) | project `sb_publishable_...` key | Safe for browser, still do not commit real value; send only in `apikey`, never as `Authorization: Bearer` |
| `SUPABASE_SECRET_KEY` (preferred; fallback `SUPABASE_SERVICE_ROLE_KEY`) | Cloudflare Worker secret | project `sb_secret_...` key | Server only; send only in `apikey`, never as `Authorization: Bearer`; never expose to browser or logs |
| `LOG_IP_HASH_SALT` | Cloudflare Worker secret | 32+ random bytes | HMAC salt for login log hashing; rotate carefully |
| `ADMIN_EMAILS` | Cloudflare Worker secret | comma-separated owner emails | Do not commit real addresses |
| `SUPABASE_JWKS_URL` | Cloudflare Worker variable | `https://<PROJECT_REF>.supabase.co/auth/v1/.well-known/jwks.json` | Cache after first fetch |

## 4. Cloudflare settings checklist

### 4.1 Domain and zone

- [ ] **CF-01** Confirm the `vibequant.cc` zone is active in Cloudflare and use Cloudflare nameservers.
- [ ] **CF-02** SSL/TLS:
  - Encryption mode: Full (strict)
  - Always Use HTTPS: on
  - Minimum TLS version: 1.2 (or 1.3 if available)
  - Automatic HTTPS Rewrites: on
- [ ] **CF-03** Attach `ainews.vibequant.cc` to the Worker as a Custom Domain (recommended) or create the DNS record/route required by the chosen Worker deployment method. Do not create a conflicting A/AAAA/CNAME record.
- [ ] **CF-04** Set cache behavior:
  - HTML and API responses: `Cache-Control: no-store` or appropriate revalidation so auth/session pages are not cached.
  - Static JS/CSS: content-hashed assets if possible; short caching plus versioned filenames is preferred.
- [ ] **CF-05** Confirm the domain resolves over HTTPS and the certificate is valid before configuring Access/WAF.

### 4.2 Worker and route setup

- [ ] **CF-06** Create the Worker project:
  - Worker name: `ai-news-hub`
  - Compatibility date: current stable date at implementation time
  - Compatibility flag: `nodejs_compat`
  - Static assets directory: `public/` (or the build output directory)
- [ ] **CF-07** Implement the URL map from Section 1:
  - `/` → teaser page
  - `/LLMLab` → current LLM partner page (rename/reuse `partners.html` assets as appropriate)
  - `/partners` → 301 redirect to `/LLMLab`
  - `/llmlab` → redirect to `/LLMLab`
  - `/p/admin` and `/p/admin/` → admin console shell; support hash routes (`#dash`, `#queue`, `#articles`, etc.)
  - `/news` → fan hub (proposed path; confirm with owner before launch)
  - `/login` → email login page (or hash route exposed from fan hub)
  - `/api/*` → Worker API handler
- [ ] **CF-08** Request routing requirements:
  - Serve static assets through the Workers Static Assets binding.
  - Use a single Worker `fetch` handler; remove the Node-only `node:http` server dependency from production code.
  - Keep local Node server working for development and tests.
  - Add `GET /api/health` returning `{ "ok": true }` without secrets.
  - Add `X-Robots-Tag: noindex, nofollow` on `/p/admin*` and API responses.
  - Preserve security headers: CSP (`default-src 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` on API.
- [ ] **CF-09** D1 setup:
  - Create database `ai-news-hub-prod`.
  - Binding name: `DB`.
  - Port the current SQLite schema to D1 migrations:
    - Preserve append-only triggers for `point_ledger`, `audit_log`, `article_versions`.
    - Add `users.supabase_user_id TEXT UNIQUE` (nullable) and keep `users.email`; store role in D1.
    - Do not migrate `local_credentials` to production; local email auth is disabled in production.
    - Keep `session` handling out of D1 for Supabase users; tokens are verified per request from the Authorization header.
  - D1 does not support interactive `BEGIN IMMEDIATE` transactions across requests the same way as local SQLite. Rework the DB layer:
    - Keep unique constraints and idempotency keys for single-approval and single-award behavior.
    - Use D1 batch/atomic statements where possible; add tests for double-approve, concurrent review, and failed write rollback on D1/local binding.
    - Never silently drop the existing concurrency guarantees.
  - Apply migrations to local D1 and remote D1; record migration version.
  - Seed production only with the owner admin mapping and reference/demo data approved by the owner. Never copy test passwords or local `dev.sqlite`.
- [ ] **CF-10** Worker secrets and vars:
  - Set via `wrangler secret put` or dashboard:
    - `SUPABASE_SERVICE_ROLE_KEY`
    - `LOG_IP_HASH_SALT`
    - `ADMIN_EMAILS`
    - `TURNSTILE_SECRET_KEY` (only if Turnstile is enabled)
  - Set as plain vars:
    - `ENVIRONMENT=production`
    - `APP_BASE_URL=https://ainews.vibequant.cc`
    - `DEV_LOGIN=0`
    - `EMAIL_LOGIN=0`
    - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_JWKS_URL`
    - `LOG_RETENTION_DAYS=90`
  - Fail closed at Worker startup if required production secrets are missing.
  - Confirm `/api/dev/login` returns 404 in production and local password login is disabled.

### 4.3 Admin protection (`/p/admin`)

Phase 1 (must ship with first deployment):

- [ ] **CF-11** Create a Cloudflare Access application for `ainews.vibequant.cc/p/admin` (and `/p/admin/*`).
  - Policy: Allow, email allowlist containing only owner/admin email(s) stored in Access settings (not in git).
  - Authentication method: one-time PIN or an OIDC provider configured in Zero Trust. Prefer OIDC/Google Workspace if available.
  - Confirm session duration and re-authentication policy.
- [ ] **CF-12** Double-check authorization in the Worker:
  - Static `/p/admin` is protected by Access; all `/api/admin/*` and review/admin mutations must independently verify the Supabase JWT and require `users.role === 'admin'` (review queue may also allow `reviewer` exactly as today).
  - Never trust a role or email supplied in request JSON, headers, or `user_metadata`.
  - Return 401 for missing/invalid token and 403 for insufficient role; do not reveal sensitive details.

Phase 2 (WARP-only, later):

- [ ] **CF-13** When the owner schedules Phase 2, restrict `/p/admin*` to company-managed WARP devices.
  - Verify which device-posture/WARP conditions are available on the current Zero Trust Free plan.
  - Preferred: Access policy that requires WARP/device posture plus an email allowlist.
  - Fallback if posture is not available on Free: keep Access email allowlist and add an edge rule that blocks `/p/admin*` unless the request comes through the approved WARP route; document the exact rule and test from both on-WARP and off-WARP clients.
  - Never weaken API authorization; edge restriction is additive to JWT + role checks.
  - Record a test result: admin page blocked from off-WARP network, allowed from approved WARP device.

### 4.4 WAF, rate limiting, and bot protection

- [ ] **CF-14** Add Cloudflare rate limiting rules (or the free-plan equivalent):
  - `/api/auth/login`: e.g., 10 requests per minute per IP, block or challenge on exceed.
  - `/api/auth/refresh`: conservative limit to prevent abuse.
  - `/api/partners/inquiries`: e.g., 5 requests per minute per IP.
  - `/api/reports` and suggestion creation: e.g., 20 requests per minute per IP.
  - Record the actual rule IDs and thresholds. If the Free plan limits rule count, prioritize login and inquiries and add application-level throttling in the Worker/D1/KV.
- [ ] **CF-15** Enable Bot Fight Mode if it does not break normal browser/webview login. Test mobile Safari, Chrome, and an embedded webview user agent.
- [ ] **CF-16** Optional: add Turnstile to the partner inquiry form and login form.
  - Server-side Siteverify must run in the Worker.
  - Keep the site key public and the secret key in Worker secrets.
  - Do not enable Turnstile until the owner approves the UX impact.

### 4.5 CI/CD and GitHub security

- [ ] **CF-17** Choose deployment automation:
  - Recommended: GitHub Actions in the monorepo with working directory `AI-News-Hub`, using `cloudflare/wrangler-action` and path filters for `AI-News-Hub/**`.
  - Alternative: Cloudflare Workers Builds connected to the repository with the same working directory.
- [ ] **CF-18** GitHub secrets to create (names only; values never in repo):
  - `CLOUDFLARE_API_TOKEN`: least-privilege token with Workers Scripts edit, Workers Routes edit, D1 edit, and account read as needed.
  - `CLOUDFLARE_ACCOUNT_ID`: account ID.
  - Do not put Supabase service role key in GitHub Actions; set it directly in Cloudflare secrets.
- [ ] **CF-19** Protect `main` and deployment:
  - Require pull request or at least a passing test workflow before production deploy if the repository plan allows.
  - Use a GitHub Environment named `production` with required reviewers if available.
  - Deployment logs must not print secrets; enable secret masking.
  - Run `npm test` and browser tests before deploy; run `wrangler deploy --dry-run` where practical.
- [ ] **CF-20** D1 migrations in CI:
  - Apply migrations with `wrangler d1 migrations apply <DB_NAME> --remote` only from the approved production workflow/environment.
  - Keep migration files in the repo; never edit production data manually without a migration or audit note.

### 4.6 Observability and incident basics

- [ ] **CF-21** Enable Workers Logs/analytics within free limits; verify no passwords, JWTs, cookies, service keys, or raw emails appear in logs.
- [ ] **CF-22** Define a simple check for:
  - Login failures spike, Supabase API 5xx, D1 errors, Worker exceptions, Access denials.
  - Login logs table growth relative to the 500 MB Supabase budget.
- [ ] **CF-23** Document rollback: previous Worker version, D1 backup/export, Supabase auth settings snapshot, and Access policy export.

## 5. Application changes required before production deploy

These are implementation tasks for the engineering LLM. Keep local behavior and tests passing.

- [ ] **APP-01** Create Worker entry point (`src/worker.ts`) with fetch routing, static assets, security headers, and `/api/health`. Keep `src/server.ts` for local development only.
- [ ] **APP-02** Replace `node:sqlite` runtime access with a storage adapter:
  - Local adapter: existing `Db`/SQLite.
  - Production adapter: D1 binding.
  - Keep the domain rules in `Service` testable against both adapters.
- [ ] **APP-03** Replace local auth in production with Supabase:
  - Add `AuthProvider` boundary: `local` (dev only) and `supabase` (production).
  - Worker contract:
    - `POST /api/auth/login` → Supabase token endpoint using email/password; write login log; return access token, refresh token, and mapped app user.
    - `POST /api/auth/refresh` → Supabase refresh grant; write log on failure; return rotated tokens.
    - `POST /api/auth/logout` → revoke Supabase session/token; write logout log.
    - Every authenticated request: verify Bearer JWT signature against cached JWKS, validate `iss`, `aud`, `exp`, `nbf`, extract `sub`; map `sub` to D1 `users.supabase_user_id`; get role from D1 `users.role`.
  - Supabase API keys: send new `sb_publishable_...`/`sb_secret_...` keys only in the `apikey` header; send user access tokens in `Authorization: Bearer`; legacy JWT `anon`/`service_role` keys may keep Bearer compatibility.
  - MFA factor listing: use `GET /auth/v1/user` and read `factors` (official UserSchema); `GET /auth/v1/factors` is not a listing endpoint. Treat unknown/malformed factor payloads as a provider error (fail closed), never as an empty factor list.
  - First-login provisioning: create or link the D1 user row by Supabase `sub`; assign `admin` only when the email is in `ADMIN_EMAILS`; otherwise default role according to owner policy. Never elevate from `user_metadata`. `ADMIN_EMAILS` is the authoritative admin allowlist: removal must demote an existing admin to contributor on existing sessions and login, with `admin.revoked` audit; re-adding promotes on login with `admin.granted` audit.
  - In production: `DEV_LOGIN` disabled, local `/api/auth/login` password verification disabled, `local_credentials` not used. Admin MFA management (factor list/enroll/delete) must require `aal2` whenever a verified factor already exists; initial enrollment may use AAL1 only when no verified factor exists; recovery when the device is lost is via Supabase admin or an AAL2 session, not password-only enrollment.
- [ ] **APP-04** Login log writer:
  - Write `login_success`, `login_failed`, `logout`, `refresh_failed`, `token_revoked` events to Supabase `public.login_logs` with service role key from Worker.
  - Hash email/IP/user-agent as specified; never log raw tokens or passwords.
  - Login must still succeed if logging temporarily fails; record a sanitized error metric.
  - Add tests with mocked Supabase endpoints for success/failure isolation.
- [ ] **APP-05** Route and link updates:
  - `/partners` → 301 `/LLMLab`; update all internal links (`partners.html` brand/fan links, admin settings link, readme, tests).
  - Admin console served at `/p/admin`; login redirect for admin goes to `/p/admin#dash`; reviewer to `/p/admin#queue`; contributor to `/news` or `#list` per confirmed fan path.
  - Keep static asset paths working under the new routes; avoid absolute `/app.js` assumptions that break under `/p/admin` unless assets stay at root (recommended: keep `/app.js`, `/style.css`, `/partners.js`, `/partners.css` at root or use explicit asset prefix).
- [ ] **APP-06** Build the teaser page at `/`:
  - Content: product name K-Verified / AI News Hub, one-sentence value proposition, links to `/LLMLab` and fan hub, owner/operator Betalabs Inc. notice, non-production or beta status notice as approved.
  - Requirements: mobile/webview responsive, Korean primary with English/Chinese consideration, no unverified performance claims, accessible, no third-party scripts unless approved.
  - Add OG/Twitter meta tags and basic favicon; keep CSP self-only.
- [ ] **APP-07** Confirm the fan hub path (`/news` recommended) and move existing SPA routes accordingly. The teaser at `/` must not be replaced by the app.
- [ ] **APP-08** Remove or gate local-only features:
  - Dev account selector and `/api/dev/login` must not exist or must return 404 in production.
  - Seeded virtual users must never be created in production.
  - Local SQLite files, `.env.local`, and test credentials must not be bundled or deployed.
- [ ] **APP-09** Content and i18n:
  - Keep `/LLMLab` Korean/English/Chinese support and mobile/webview behavior.
  - Teaser and login pages: prepare Korean, English, and Chinese strings if time permits; at minimum Korean/English with a documented follow-up.
  - Add clear links between teaser, LLMLab, fan hub, login, and admin.
- [ ] **APP-10** Update tests for new routes and production auth:
  - Unit/HTTP/browser tests for route redirects, JWT validation, role mapping, login log writes, Access-independent admin API denial.
  - Keep existing 34 Node tests and 17 browser checks passing (or replace with equivalent coverage and update `QA-CHECKLIST.md`).

## 6. Deployment runbook (execute in this order)

1. **Readiness check**: confirm owner has access to Cloudflare zone `vibequant.cc`, Cloudflare account, Supabase org, GitHub repo, and password manager.
2. **Supabase**: create project, configure Auth URLs/providers/policies per Section 3, run SQL for `login_logs`, create admin user, verify JWKS endpoint is reachable.
3. **Cloudflare DNS/TLS**: confirm zone active, enable Full (strict), HTTPS, create custom domain `ainews.vibequant.cc` (or prepare route record).
4. **Cloudflare D1**: create DB, port migrations, test locally with `wrangler dev`, apply remote migrations.
5. **Secrets**: set Worker secrets/vars per Section 4.2 via Wrangler/dashboard. Do not paste secrets into tickets or chat logs.
6. **Worker code**: implement Section 5, run local tests, deploy preview/staging URL first.
7. **Staging smoke tests**:
   - `/` teaser renders, `/LLMLab` languages work, `/partners` redirects, `/p/admin` requires Access, `/api/health` returns ok.
   - Supabase login succeeds for the owner account, wrong password fails, admin role mapping works, non-admin gets 403 on admin APIs.
   - `login_logs` receives events; verify no token/password/raw IP is stored.
   - Inquiry form stores a record and admin can view it.
8. **Edge protection**: apply Access application to `/p/admin*`, WAF rate limits, verify off-network admin access is blocked and on-allowlist admin works. Record the decision to defer or enable WARP-only.
9. **Production deploy**: deploy from protected workflow/environment; set DNS/custom domain as final step if not already live.
10. **Post-deploy verification**:
    - Run HTTP checks with curl for status codes and headers; run Playwright against production for mobile/desktop pages.
    - Test login/logout/refresh, both success and failure; verify login log rows and audit rows.
    - Verify `/api/dev/login` is 404 and local password auth is unavailable.
    - Verify Supabase/Cloudflare free-tier usage and project status; schedule 90-day log cleanup.
    - Open `/p/admin` from an unapproved network and confirm Cloudflare Access blocks it.
11. **Handoff**: update `QA-CHECKLIST.md` with deployment verification results, record open decisions, and notify the owner.

## 7. Acceptance criteria (definition of done)

- [ ] `https://ainews.vibequant.cc/` serves the teaser page over valid HTTPS.
- [ ] `/LLMLab` serves the trilingual LLM customer page; `/partners` redirects to `/LLMLab`.
- [ ] `/p/admin` is blocked for unauthenticated/unauthorized users by Cloudflare Access and further protected by Worker admin-role checks.
- [ ] Supabase email/password login works for the owner admin; wrong credentials return a generic failure; no local password path exists in production.
- [ ] Admin role is derived from D1/allowlist, not request input or `user_metadata`.
- [ ] Every login success/failure/logout/refresh failure is recorded in Supabase `public.login_logs` with hashed identifiers and 90-day retention.
- [ ] RLS prevents anon access and allows authenticated users to read only their own login logs.
- [ ] No secret, personal email, password, token, or service role key exists in the repository, build output, or logs.
- [ ] Cloudflare free-tier limits are respected; no paid add-on was enabled without owner approval.
- [ ] All automated tests pass; `QA-CHECKLIST.md` is updated with production checks.
- [ ] `/api/dev/login` is unreachable in production; test data and local SQLite are not deployed.

## 8. Open decisions for the owner

| Decision | Recommended default | Blocking? |
|---|---|---|
| Fan hub path | `/news` (teaser remains `/`) | Before routing implementation |
| Public signup timing | Invite-only first; enable signup after terms/age/email readiness | No for first deploy |
| Admin email allowlist | Only owner account(s), stored as `ADMIN_EMAILS` secret and Access policy | Before admin Access policy |
| Login log retention/PII | 90 days, hashed email/IP/user-agent, no raw tokens | Before production |
| Custom SMTP provider | Resend/Brevo free tier later | Before public signup |
| OIDC SSO | Defer; up to 3 custom OIDC providers on Free, no SAML | No |
| WARP-only admin | Phase 2 after Access is proven; verify Free-tier posture capability | No |
| Turnstile | Enable for inquiry form and login after UX review | No |
| Data location | D1 for app data, Supabase Postgres for login logs only | Recommended; confirm before build |

## 9. Out of scope for this deployment

- SAML 2.0 enterprise SSO and SCIM provisioning (paid plan required).
- Paid Cloudflare or Supabase upgrades.
- Real LLM summarization/translation integration.
- Automatic news collection and rights automation.
- Public self-signup launch before owner approval.
- Production use of the local development password or `.env.local`.

## 10. Verification commands and placeholders

Use placeholders in notes; substitute real values only in the secure environment.

```bash
# Local regression baseline
cd AI-News-Hub
npm test
# Browser checks (requires installed Python Playwright and local admin env vars)
python3 test/browser_e2e.py

# Cloudflare setup examples (run from AI-News-Hub after wrangler config exists)
wrangler d1 create ai-news-hub-prod
wrangler d1 migrations apply ai-news-hub-prod --remote
wrangler secret put SUPABASE_SERVICE_ROLE_KEY
wrangler secret put LOG_IP_HASH_SALT
wrangler secret put ADMIN_EMAILS
wrangler deploy
```

Additional verification:

```sql
-- Supabase SQL Editor (after login events are generated)
select event, count(*) from public.login_logs group by event order by count(*) desc;
select user_id, email_hash, ip_hash, created_at from public.login_logs order by created_at desc limit 5;
```

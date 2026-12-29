# AI News Hub — Deployment Verification Report

- Report date: 2026-12-29 (UTC)
- Observation window: 2026-12-29 15:33–15:34 UTC (independent public endpoint checks) plus owner-supplied dashboard observations
- Status: configuration baseline exists, **application is not deployed**
- Reference: `AI-News-Hub/DEPLOYMENT_TASKS.md` (deployment specification); `AI-News-Hub/QA-CHECKLIST.md` (local MVP verification)
- Recording rule: no passwords, keys, tokens, or personal email addresses are recorded in this document. Access login URLs are redacted.
- Implementation update (2026-12-30): Worker foundation, Supabase auth/login-log integration, D1/Supabase migrations, full fan/admin D1 domain API port (DEV-01), admin MFA enforcement (DEV-02), and CI workflow added; see `HANDOFF_TASKS.md` for completed items and remaining operator tasks.

## 1. Executive summary

| Area | State | Summary |
|---|---|---|
| Supabase project | Exists | Free project `AI-News-Projet` (Seoul, `ap-northeast-2`). Name differs from the planned `ai-news-hub-prod`. No public tables, users, or migrations observed. |
| Supabase Auth | Partially configured | Site URL and redirect configured; email provider and TOTP enabled; public signup and anonymous sign-in off; email confirmation on; password policy and refresh-token reuse detection set. Admin bootstrap and MFA enforcement pending. |
| Supabase database | Not started | `public.login_logs`, RLS, indexes, retention cleanup not created. |
| Cloudflare Worker | Placeholder | Worker `ai-news-hub` exists with `compatibility_date` 2026-12-29 and `nodejs_compat`, but serves only `Hello World!`. |
| Cloudflare D1 | Created, unmigrated | Database `ai-news-hub-prod` exists and is bound in the dashboard, but no schema migrations or app data. |
| Worker variables | Partially set | `ENVIRONMENT`, `APP_BASE_URL`, `DEV_LOGIN`, `EMAIL_LOGIN`, `LOG_RETENTION_DAYS` set; Supabase URL/anon/JWKS and all secrets not yet connected; values not yet mirrored in Wrangler configuration. |
| Domain / TLS | Working | `https://ainews.vibequant.cc/` resolves to Cloudflare; valid TLS certificate; root returns Worker placeholder. |
| HTTP redirect | Verified | Independent HTTP client receives `308 Permanent Redirect` to HTTPS with path and query preserved. |
| Cloudflare Access | Partial | Anonymous request to `/p/admin` and `/p/admin/` is redirected to Cloudflare Access login. Approved-admin pass, non-admin deny, and session expiry re-challenge are not yet tested. |
| Rate limit | Configured, untested | One Free-plan rate-limit slot used for login + inquiry endpoints: more than 5 requests per 10 seconds per IP blocked for 10 seconds. Blocking/recovery behavior not yet tested. |
| Logging | Partial | Workers Logs and invocation logs enabled. Sensitive-data review after real traffic is pending. |
| App code, auth, migrations, CI | Not started | Worker app routes, D1 migrations, Supabase login-log schema/RLS, auth integration, admin bootstrap, secrets injection, Git deployment, and production verification remain. |

**Conclusion:** the infrastructure shell is ready for application implementation. Production release must wait until the gaps in Section 4 are closed and the checklist in Section 5 is completed after deploy.

## 2. Observed configuration

### 2.1 Supabase

| Item | Observed value | Assessment |
|---|---|---|
| Project | `AI-News-Projet`, Free, `ap-northeast-2` (Seoul) | Usable. Record the actual name; do not silently rename or create a second project without owner approval (Free allows 2 active projects). Update deployment notes to reference `AI-News-Projet`. |
| Tables / users / migrations | None observed | Expected at this stage; all app/auth-log database work remains. |
| Auth Site URL | `https://ainews.vibequant.cc` | Correct |
| Additional redirect URLs | `https://ainews.vibequant.cc/**` | Correct for this host; keep localhost out of production unless specifically needed for staging |
| Public signup | OFF | Correct for invite-only Phase 1 |
| Anonymous sign-in | OFF | Correct |
| Email confirmation | ON | Correct for public signup; admin-created users must be created with `email_confirm: true` or confirmed before login |
| Email provider | Enabled | Correct |
| TOTP MFA | Enabled | Correct; enrollment must be enforced for admins at app/bootstrap level |
| Password policy | Min 12, upper/lower/number/symbol | Correct for production; never reuse the weak local dev password |
| JWT expiry | 3600 seconds | Correct |
| Refresh token reuse interval | 10 seconds | Recorded; verify expected app behavior on refresh races |
| Refresh token reuse detection / revocation | ON | Correct |
| Admin bootstrap | Not done | Owner must create/confirm admin user and enroll TOTP |
| `public.login_logs` / RLS | Not created | Required before production login |

### 2.2 Cloudflare

| Item | Observed value | Assessment |
|---|---|---|
| Worker | `ai-news-hub` | Exists, currently Hello World placeholder |
| Compatibility | date `2026-12-29`, `nodejs_compat` | Saved in dashboard; must match Wrangler config |
| D1 | `ai-news-hub-prod`, bound to production | Created and bound; migrations pending |
| Vars | `ENVIRONMENT=production`, `APP_BASE_URL=https://ainews.vibequant.cc`, `DEV_LOGIN=0`, `EMAIL_LOGIN=0`, `LOG_RETENTION_DAYS=90` | Correct names/values; mirror in Wrangler config; not secrets |
| Supabase URL / anon / JWKS | Not connected | Pending |
| Secrets (service role, IP hash salt, admin emails, Turnstile) | Not connected | Pending; store only in Cloudflare secrets |
| Custom domain | `ainews.vibequant.cc` attached to Worker | Working |
| Host-level rules | Strict SSL rule and HTTP→HTTPS redirect rule applied only to `ainews.vibequant.cc` | Verified redirect behavior independently (Section 3); shared zone settings unchanged |
| TLS certificate | TLSv1.3; cert CN=`vibequant.cc`, SAN includes `ainews.vibequant.cc`; issued by Google Trust Services; valid 2026-12-29 → 2027-02-27 | Valid for the host; re-check before expiry and after deploy |
| Access | Application on `/p/admin` and subpaths; single admin email Allow policy; IdP available: Cloudflare; session 6 hours | Anonymous challenge verified. Approved/non-approved account tests pending. |
| Rate limiting | Combined login + inquiry paths; >5 requests per 10 seconds per IP → 10-second block; uses the single Free-plan slot | Not yet verified with controlled traffic |
| Workers Logs / invocation logs | Enabled | Privacy review pending after real requests |
| Strict SSL caveat | Host-level Strict SSL has limited effect on the Worker's own origin connection | Acceptable for Worker custom domain; document as residual note, do not assume it governs Worker-to-Supabase traffic (that is TLS via HTTPS) |
| Git integration / CI | Not configured | Pending |

## 3. Independent endpoint verification (2026-12-29 UTC)

These checks were run from a local machine with `curl` and OpenSSL, not a browser, so automatic HTTPS upgrades are not involved.

| Check | Observation | Result |
|---|---|---|
| `GET https://ainews.vibequant.cc/` | `HTTP/2 200`, `content-type: text/plain`, body `Hello World!` | Reachable; still placeholder, not the app |
| TLS handshake | TLSv1.3; `subjectAltName` matches `ainews.vibequant.cc`; valid 2026-12-29 → 2027-02-27; issuer Google Trust Services | Valid |
| `GET http://ainews.vibequant.cc/some/path?x=1&y=2` | `HTTP/1.1 308 Permanent Redirect`; `Location: https://ainews.vibequant.cc/some/path?x=1&y=2` | HTTP→HTTPS 308 and path/query preservation confirmed |
| `GET https://ainews.vibequant.cc/p/admin` | `HTTP/2 302` to Cloudflare Access login; `www-authenticate: Cloudflare-Access` | Anonymous access blocked by Access |
| `GET https://ainews.vibequant.cc/p/admin/` | `HTTP/2 302` to Cloudflare Access login; `www-authenticate: Cloudflare-Access` | Anonymous access blocked by Access |
| `GET https://ainews.vibequant.cc/LLMLab` | `HTTP/2 200`, `text/plain`, placeholder | Route not implemented yet |
| `GET https://ainews.vibequant.cc/partners` | `HTTP/2 200`, `text/plain`, placeholder | Redirect to `/LLMLab` not implemented yet |
| `GET https://ainews.vibequant.cc/api/health` | `HTTP/2 200`, placeholder body | Real health endpoint not implemented yet |

Not independently verifiable from this environment: Supabase dashboard values, Cloudflare bindings/vars, Access policy membership, rate-limit configuration and logs. Those remain owner-reported until implementation access is provided.

## 4. Gap register

| ID | Gap | Severity | Blocking | Owner / next action |
|---|---|---|---|---|
| G-01 | Worker serves Hello World placeholder; no teaser, app, admin, LLM page, or API | Blocker | Yes | Implementer (DeepSeek): build Worker app and routes per `DEPLOYMENT_TASKS.md` |
| G-02 | Supabase has no schema, `login_logs`, RLS, or migrations | Blocker | Yes | Implementer + owner review: apply SQL migration and RLS tests |
| G-03 | D1 database is empty; no migrations or schema | Blocker | Yes | Implementer: port SQLite schema (no `local_credentials`, add `supabase_user_id`) and apply |
| G-04 | Wrangler config does not yet mirror dashboard bindings/vars/compatibility; Supabase vars/secrets not connected | Blocker | Yes | Implementer: create Wrangler config and inject secrets via approved secret store |
| G-05 | No app-level Supabase auth integration (login/refresh/logout, JWKS verification, role mapping) | Blocker | Yes | Implementer: implement auth provider and API tests |
| G-06 | Admin bootstrap and MFA enforcement not completed | Security blocker | Yes | Owner creates admin user + TOTP; implementer enforces MFA for admin |
| G-07 | `/api/admin/*` protection not implemented; Access only covers `/p/admin` page paths | High | Yes | Implementer: server-side JWT + role enforcement on all admin APIs |
| G-08 | Rate limit not tested; login + inquiry share one rule and one Free slot | Medium | No | Test with controlled IP after deploy; confirm block and recovery; record thresholds |
| G-09 | Access: non-approved account denial and session-expiry re-challenge untested | Medium | No | Owner/admin: test with second account; redact personal data in evidence |
| G-10 | Workers Logs privacy review pending real traffic | High | Before launch | Implementer + owner: inspect logs, confirm no tokens/passwords/raw emails |
| G-11 | No Git integration / CI / deployment workflow | Medium | No | Implementer: add protected deployment workflow and secret references |
| G-12 | No backup/rollback rehearsal | Medium | Before launch | Implementer + owner: record Worker version, D1 export, recovery steps |
| G-13 | Supabase project name differs from earlier docs (`AI-News-Projet` vs `ai-news-hub-prod`) | Low | No | Keep actual name unless owner chooses rename; update docs and notes consistently |
| G-14 | Strict SSL host rule has limited effect on Worker's internal origin TLS | Low | No | Record as accepted residual note; verify Worker→Supabase uses HTTPS TLS 1.3 |
| G-15 | Public signup off + email confirmation on means admin-created users must be pre-confirmed | Low | No | Bootstrap script/guide must set `email_confirm: true` |
| G-16 | WARP-only admin access not implemented (Phase 2) | Planned | No | Verify Free-tier posture capability; apply WARP/access rule later |

## 5. Re-verification checklist (execute after application deploy)

Mark only when evidence exists. Add date, owner, result, and a sanitized evidence link/note in the blank column. Do not paste secrets, tokens, personal emails, or full Access URLs containing identity data.

| # | Check | Status | Evidence / notes |
|---|---|---|---|
| 1 | DNS / HTTPS / real app: anonymous browser opens root; certificate host and validity good; app response is the real app, not placeholder | Partial — host/TLS verified, app pending | 2026-12-29: TLS valid, root = Hello World placeholder. Re-run after deploy. |
| 2 | Redirect: independent client requests HTTP with path and query; expect server 308 and HTTPS Location preserving path/query | Done | 2026-12-29 UTC: `308`, Location preserved `/some/path?x=1&y=2`. Capture headers again after deploy. |
| 3 | Access: secret session challenges on `/p/admin` and subpath; approved admin passes; non-approved account denied; session expiry re-challenge | Partial — anonymous challenge verified | 2026-12-29 UTC: 302 to Access login with `WWW-Authenticate: Cloudflare-Access` for both paths. Approved/denied/expiry pending. |
| 4 | Supabase: after migration, dashboard shows tables/RLS/policies; anon, normal user, admin read/write scopes; admin bootstrap and MFA enforcement work | Not started | Pending implementation |
| 5 | Auth: approved test account invite, email confirm, login, logout, MFA; signup disabled and wrong credentials rejected; session expiry and refresh reuse behavior | Not started | Pending implementation |
| 6 | D1 / deploy: Wrangler config matches dashboard production DB, vars, compatibility; migrations applied; test data read/write/rollback; deployed app and static assets respond | Not started | Pending implementation |
| 7 | Rate limit: from controlled test IP, normal requests allowed, exceeding threshold temporarily blocked, recovery after window; Cloudflare events match; no impact on real users | Not started | Pending deployment; one Free rule slot in use |
| 8 | Logs / secrets: Workers Logs and errors from real requests contain no tokens, passwords, auth codes, personal emails; secrets injected only through approved path | Not started | Pending real traffic |
| 9 | Actual app: key screens, static assets, API responses, error handling, mobile view; run repo `QA-CHECKLIST.md` | Not started | Pending implementation/deploy |
| 10 | Release / recovery: record deployed version and migration history; rehearse backup, restore, and Worker rollback; verify data consistency after rollback; review open items with owner | Not started | Pending launch |

## 6. Handoff requirements for the implementation phase (DeepSeek)

Prepare the implementation and migration files, then return the evidence below. Do not put real secrets in Git.

### 6.1 Wrangler configuration requirements

- Match the dashboard:
  - Worker name: `ai-news-hub`
  - `compatibility_date`: `2026-12-29`
  - `compatibility_flags`: `["nodejs_compat"]`
  - D1 binding name `DB` → database `ai-news-hub-prod`
  - Non-secret vars: `ENVIRONMENT=production`, `APP_BASE_URL=https://ainews.vibequant.cc`, `DEV_LOGIN=0`, `EMAIL_LOGIN=0`, `LOG_RETENTION_DAYS=90`
  - Routes/custom domain for `ainews.vibequant.cc`
  - Static assets binding/directory
- Do not place `SUPABASE_SERVICE_ROLE_KEY`, `LOG_IP_HASH_SALT`, `ADMIN_EMAILS`, or Turnstile secret in `vars` or the repository. Use Cloudflare secrets.
- Keep local development configuration separate so `npm test` and local `npm start` continue working.

### 6.2 Migration files required

- **D1 migration(s):**
  - Port the current SQLite schema with append-only triggers for `point_ledger`, `audit_log`, `article_versions`.
  - Exclude `local_credentials` and local-only seed data from production migrations.
  - Add `users.supabase_user_id TEXT UNIQUE` and preserve `users.email`.
  - Add required indexes and unique constraints.
  - Include rollback/recovery notes and run against local D1 binding before remote.
- **Supabase migration(s):**
  - `public.login_logs` table, indexes, RLS policies, grants, retention cleanup (90 days) as specified in `DEPLOYMENT_TASKS.md` Section 3.3.
  - RLS verification queries and expected results.
- **Admin bootstrap runbook/script:**
  - Create/confirm the owner admin in Supabase using a secret input path, not a committed email or password.
  - Add the owner to Cloudflare Access allowlist and `ADMIN_EMAILS` secret.
  - Require TOTP enrollment before admin use.

### 6.3 Application implementation required

- Worker entry with routes `/`, `/LLMLab`, `/partners` → `/LLMLab` redirect, `/p/admin`, `/news` (pending confirmation), `/login`, `/api/health`, and `/api/*`.
- Static assets and security headers (`no-store` on API/HTML auth pages, CSP self, `X-Robots-Tag: noindex` on admin/API).
- D1 storage adapter plus preservation of concurrency/idempotency guarantees from the local test suite.
- Supabase auth integration:
  - Login, refresh, logout endpoints; JWKS verification; `sub` → D1 user mapping; role from D1; admin role only from `ADMIN_EMAILS`/owner bootstrap.
  - Disable local `DEV_LOGIN`/`EMAIL_LOGIN` paths in production and verify `/api/dev/login` is 404.
- Login-log writer to Supabase `public.login_logs` with hashed identifiers, no raw PII/tokens, non-blocking failure handling.
- Server-side authorization on all `/api/admin/*` and review endpoints independent of Cloudflare Access.
- Git deployment workflow with secret masking and D1 migration gate.

### 6.4 Evidence to return after implementation

- Commit hash and list of changed/added files.
- Wrangler config diff and confirmation it matches dashboard (no secret values).
- D1 migration files and local/remote apply results.
- Supabase migration files, RLS test results, admin bootstrap confirmation (no credentials).
- `npm test` output and browser test results.
- Deployed URL checks: `/`, `/LLMLab`, `/p/admin` (Access challenge), `/api/health`, static assets, login/logout, login log rows (redacted).
- Completed Section 5 checklist with dates, owners, and sanitized evidence.

## 7. Owner actions needed

1. Confirm the Supabase project naming decision: keep `AI-News-Projet` or rename/record a new canonical name. Free plan allows 2 active projects; avoid creating unnecessary projects.
2. Provide the admin email(s) out-of-band for Supabase admin bootstrap, Cloudflare Access allowlist, and `ADMIN_EMAILS`; never commit them.
3. Create/confirm the admin Supabase user with email confirmation and enroll TOTP.
4. Approve the fan hub path (`/news` recommended) and teaser behavior at `/`.
5. Review and approve the login-log retention/PII policy (90 days, hashed email/IP/user-agent).
6. After implementation, run the controlled Access and rate-limit checks using separate test accounts/IPs and review the evidence.

## 8. Immediate next step

Implementer takes Section 6: build the Worker app, D1 and Supabase migrations, auth/login-log integration, and deployment workflow. After deployment to a preview/staging URL, execute Section 5 with the owner. Update this report with actual results and link it from `QA-CHECKLIST.md` and `DEPLOYMENT_TASKS.md`.

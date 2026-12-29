# AI-News-Hub findings

Baseline: commit `04a78d01b857d0401e813041e79efacea713e573`. The first review used `fa461e6b`; every finding was re-checked against the changes since then. Live site checked 2026-12-30, about 03:00–03:15 KST and again about 03:55 KST, when it matched `b774393c` and did not yet have the integration documents. Read [README.md](README.md) first for scope, status tables and fix order.

How to read a finding:

- **Severity.** *High*: blocks opening sign-up, selling the feed, or lawful collection of personal data. *Medium*: fix before public launch. *Low*: fix when touching the area. No finding is rated Critical.
- **Basis.** *Verified*: read in code, seen on the live site, or reproduced in a local test. *Inferred*: follows from code plus vendor documentation, not observed on the live service.
- **Lawyer: yes** means the legal reading needs a Korean (or EU) lawyer. This review is not legal advice.
- **Status.** All findings are open unless they carry a **Status** line. PLAN-02 is resolved.
- **Investment proposals** in `Doc/` are living drafts, not a source of truth. See [Document authority](README.md#document-authority).
- Paths are relative to `AI-News-Hub/`. Line numbers refer to the baseline commit; search for the quoted symbol if they have moved. Files in `Doc/` have decomposed (NFD) Korean names, so use globs.
- **Details withheld** means the repository is public, so the mechanism was reported to the owner directly.

Index: [ACC](#acc-accounts) · [POL](#pol-policies-and-legal) · [SEC](#sec-security) · [DATA](#data-verification-integrity-and-feed) · [PLAN](#plan-plan-demo-and-code-mismatches) · [UX](#ux-usability-i18n-seo) · [OPS](#ops-operations)

---

## ACC: accounts

### ACC-01 There is no sign-up flow
- **Severity / basis:** High before opening sign-up; acceptable while invite-only. Verified.
- **Evidence:** `public/app.js:89-91` renders email and password login only. `src/worker_api.ts` has no sign-up route. Live `/login` has no sign-up link. The plan `Doc/AI가 틀린 K-POP 정보 신고 서비스 기획.md` lines 26–40 specifies Google, Apple and email login with a 6-digit code, a 5-step sign-up, consent and a 14+ check. `DEPLOYMENT_TASKS.md:130,432` deliberately keeps public sign-up off for Phase 1.
- **Fix:** Keep sign-up off until ACC-02 to ACC-06, POL-01, POL-03 and POL-04 are done. Then add `/signup`: email or social identity, email verification, age check, separate consents, handle choice. Configure custom SMTP and Turnstile. Until then, say on `/login` that accounts are by invitation and give a contact.
- **Accept when:** With sign-up off, `/login` explains how to get an account. With it on, an unverified email cannot obtain an app user, required consents cannot be skipped, and an existing email gets the same response as a new one.

### ACC-02 No password reset, password change or email change
- **Severity / basis:** High before opening sign-up; Medium now. Verified.
- **Evidence:** No such route in `src/worker_api.ts` and no link in `public/app.js:89-91`. The plan (line 30) calls for reset mail. An invited user who forgets a password depends on the operator.
- **Fix:** Add request-reset and set-new-password screens using Supabase recovery, plus change-password and change-email in settings. Always return the same response to a reset request. See [Supabase passwords](https://supabase.com/docs/guides/auth/passwords).
- **Accept when:** A user can reset by email end to end; known and unknown addresses get identical responses; other sessions are revoked after a change.

### ACC-03 Sessions end when the access token expires
- **Severity / basis:** Medium. Verified in code; the 1-hour lifetime is Supabase's default, and the project's setting was not visible.
- **Evidence:** The API returns `refresh_token` (`src/worker_api.ts:252`), but `setUser` (`public/app.js:10`) keeps only the access token, and the UI never calls `/api/auth/refresh` (`src/worker_api.ts:254-263`). An upstream outage during refresh is also reported as 401 (`:258-261`). The access token is in `sessionStorage` (`public/app.js:4,10`).
- **Fix:** Move the session to a Worker-managed `Secure; HttpOnly; SameSite` cookie, add CSRF protection, and refresh on the server. Return 503 for an upstream failure. Preserve unsaved suggestion text if login is needed again.
- **Accept when:** A session outlives one access token without a new login; no token is readable from page JavaScript; an upstream 5xx does not log the user out.

### ACC-04 No withdrawal, data export or erasure, and the schema resists erasure
- **Severity / basis:** High before opening sign-up. Verified. **Lawyer: yes** (what may be retained).
- **Evidence:** No endpoint or screen. The plan includes account deletion (line 227). `users` (`migrations/0001_init.sql:5-14`) has no deletion state. Append-only triggers (`migrations/0001_init.sql:186-192`) block changes to history tables. Inquiries cannot be deleted either, and an admin's free-text note on an inquiry goes into that append-only log (`src/worker_domain.ts:551-566`); the screen only asks admins not to enter personal data. PIPA gives data subjects rights of access, correction or deletion, and suspension ([arts. 21, 36–38](https://www.law.go.kr/LSW/lsLinkProc.do?joNo=002100000%5E003600000%5E003700000%5E003800000&lsId=000000&lsNm=%EA%B0%9C%EC%9D%B8%EC%A0%95%EB%B3%B4%EB%B3%B4%ED%98%B8%EB%B2%95&mode=10)).
- **Fix:** Keep personal data out of append-only tables: store an internal user id there and keep email, handle and similar in an erasable table. Add withdrawal that deletes the Supabase identity, erases or anonymises the profile, ends sessions, and shows what is kept, why, and for how long. Add a personal-data export.
- **Accept when:** After withdrawal, no table contains the user's email, handle or auth id except documented legal holds; the audit chain still verifies; the email can register again.

### ACC-05 No age check
- **Severity / basis:** High before opening sign-up. Verified. **Lawyer: yes.**
- **Evidence:** No age field in the UI or `users`. The plan bars under-14s (line 38), and a K-POP audience makes minors likely. PIPA [art. 22-2](https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1020398521) requires a legal representative's consent for under-14s where consent is the basis.
- **Fix:** Ask for age eligibility before collecting other data, refuse under-14s, and store the result and time, not the full birth date unless needed. Decide on the EU age of digital consent if EU users are targeted.
- **Accept when:** An under-14 answer creates no account and stores no personal data; every account has an eligibility record.

### ACC-06 App accounts are linked by email without checking that it is confirmed
- **Severity / basis:** Medium now, High before opening sign-up or social login. Verified in code. Safe today only if sign-up is off and email confirmation is on, which the owner reports in `DEPLOYMENT_REVIEW.md:39-41`.
- **Evidence:** `ensureAppUser` (`src/worker_api.ts:53-81`) links an existing user and derives the admin role from the token's email. It does not check a confirmed-email signal. `revokeStaleAdmin` (`:83`) uses the email in D1 instead, so the two can disagree after an email change.
- **Fix:** Use the Supabase subject id as the identity key. Link by email only once, only when Supabase reports it as confirmed. Prefer an explicit admin subject-id allowlist over email.
- **Accept when:** Tests show an unconfirmed email can neither link to an existing user nor gain a role, and an email change neither grants nor strands admin rights.

### ACC-07 The default handle comes from the user's email address
- **Severity / basis:** Low now; Medium before any public profile or ranking. Verified locally: `fan@example.test` got the handle `fan`.
- **Evidence:** `src/worker_api.ts:66`. Today the handle is shown to the user and to admins, including in the audit log. The plan adds public rankings. There is no way to change a handle.
- **Fix:** Generate a neutral random handle and let the user choose another. Replace existing derived handles.
- **Accept when:** No new handle contains any part of the email, and users can change theirs.

### ACC-08 Role and suspension management is incomplete
- **Severity / basis:** Medium. Verified.
- **Evidence:** There is a suspend action but no unsuspend (`src/worker_api.ts:412`, `src/worker_domain.ts:493-504`). No endpoint grants the reviewer role. An appeal needs a different decider (`src/worker_domain.ts:267`) and critical items need an admin (`:264`), so one admin alone cannot finish an appealed critical item. MFA applies to admins but not reviewers (`src/worker_api.ts:100`).
- **Fix:** Add audited grant, revoke and unsuspend actions; notify and offer an appeal on suspension; require MFA for reviewers; appoint at least two admins.
- **Accept when:** All role changes happen without direct SQL and appear in the audit log, and an appealed critical item can be completed.

---

## POL: policies and legal

### POL-01 No privacy policy, although the live site collects personal data
- **Severity / basis:** High, fix now. Verified. **Lawyer: yes** (final text).
- **Evidence:** `https://ainews.vibequant.cc/privacy` returns 404, and no page links to a policy. The live `/LLMLab` form asks for company, contact name, email and message. The code also stores login logs, account data and per-user article views (`src/worker_api.ts:190-193`). `QA-CHECKLIST.md:233` already lists this as open. PIPA [art. 30](https://law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1033214957) requires a published policy.
- **Owner decision (2026-12-30):** the inquiry form stays on. The fix is to publish the policy, not to turn the form off.
- **Fix:** Publish `/privacy` in ko, en and zh, linked from every footer, `/login` and each form. Cover: items, purposes, legal basis and retention for each; destruction; processors (Supabase, Cloudflare; see [art. 26](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029331867)); overseas transfers ([art. 28-8](https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1029334869)); rights and how to use them; automatic collection and how to refuse; privacy officer and contact; change history. Confirm the D1 location first: `DEPLOYMENT_REVIEW.md:14` puts Supabase in Seoul, but no D1 location is recorded. Register the new files in `ASSETS` (`src/worker.ts:13-43`) and `src/server.ts`.
- **Accept when:** `/privacy` returns 200 in three languages, is linked from every page, and each stored personal field in `migrations/` and `supabase/` maps to a row in the policy.

### POL-02 The inquiry form gives too little notice and no way to follow up
- **Severity / basis:** High, fix now. Verified. **Lawyer: yes** (consent versus pre-contract basis).
- **Evidence:** The only notice is one sentence (`public/partners.html:227`): used only for replies, and stored to receive and answer Closed Beta inquiries. It omits retention, the right to refuse and contact details. The success text (`public/partners.js:80`) now promises a reply to the visitor's work email, but nothing notifies the team (OPS-04). PIPA [art. 15](https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1025128631) sets the notice items where consent is the basis and also allows a pre-contract request as a basis.
- **Owner decision (2026-12-30):** the form stays on. This finding stays open until the notice is complete.
- **Fix:** Next to the submit button, state items, purpose, retention, and the right to refuse with its effect; link `/privacy`; add a consent checkbox if counsel chooses consent. Keep marketing separate (POL-11). Name a real contact, and make sure inquiries reach someone so that the promised reply is sent (OPS-04).
- **Accept when:** The notice is readable before submission in all three languages, the server records the notice version, and the page gives a real contact and expected handling.

### POL-03 Individual users have no terms, no consent record and no contribution licence
- **Severity / basis:** High before opening sign-up. Verified. **Lawyer: yes.**
- **Evidence:** `/terms` is a B2B data agreement, and Article 1 excludes individuals who read or suggest corrections. Nothing else covers contributors. Approved suggestions flow into the B2B feed (`src/worker_api.ts:163-176`) without a stated licence. `users` has no terms version or consent time.
- **Fix:** Add member terms at a separate URL: eligibility, conduct, contribution licence including commercial supply to AI companies, points rules, moderation, suspension and appeal, takedown, withdrawal, liability and governing law. Add a `consents` table (user, document, version, language, time, choice). Ask again after material changes.
- **Accept when:** No suggestion can be submitted without an accepted current version, and one query shows who accepted what and when.

### POL-04 No takedown process, and the plan rejects deletion requests
- **Severity / basis:** High before publishing real articles. Verified. **Lawyer: yes.**
- **Evidence:** The fan plan says deletion requests are not accepted and only evidence is judged (`Doc/AI가 틀린 K-POP 정보 신고 서비스 기획.md:275`). Network Act [art. 44-2](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029562697) lets a person whose rights are infringed request deletion or a rebuttal, requires prompt action and notice to both sides, allows a temporary block of up to 30 days, and requires the procedure to be in the terms. In code, reporting requires login (`src/worker_api.ts:381-384`; an anonymous report returned 401 locally), `resolveReport` only records text (`src/worker_domain.ts:480-491`), and replaced wording stays public in article history and the feed.
- **Fix:** Add a public rights-request form (defamation, privacy, copyright) that needs no account. Give admins block, delete, restore and reject actions with a deadline, notices to both sides and an audit trail. Allow old text to be redacted from public history and the feed. Correct that rule in the fan-service plan: editorial independence can be kept while still honouring statutory requests.
- **Accept when:** A non-member can file and track a request; a temporary block removes the text from the article, its history and the feed, and expires or is resolved within 30 days; both sides' notices are logged.

### POL-05 Operator and contact details are incomplete
- **Severity / basis:** Medium, fix now. Verified. **Lawyer: yes** (E-Commerce Act scope for B2B without online checkout).
- **Evidence:** Footers show only "운영 주체 베타랩스 (Betalabs Inc.)". There is no address, representative, business number, email or phone. E-Commerce Act [art. 10](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029561823) lists such details for covered cyber malls.
- **Fix:** Add those details plus separate contacts for sales, privacy and rights requests to a shared footer. Use a monitored address.
- **Accept when:** Every public page shows them or links to them in one click.

### POL-06 The B2B terms are a draft and assume controls that do not exist
- **Severity / basis:** Medium; High before the first contract. Verified. **Lawyer: yes.**
- **Evidence:** `/terms` says it is a draft pending legal review. Articles 9–10 rely on per-customer keys and usage logs, which are not implemented (PLAN-01). Article 11 sets damages of at least USD 10 million, while company liability is capped. The draft already softens this with a separate signature, negotiation, an intent or gross-negligence condition and a self-report exception. Terms Regulation Act [arts. 6–9](https://www.law.go.kr/LSW/lsInfoR.do?chrClsCd=010202&efYd=20240807&lsiSeq=260021) still make this worth checking.
- **Fix:** Have counsel review the damages, liability, audit and jurisdiction clauses. Do not sign until keys and usage logs exist. Add version, effective date and archive.
- **Accept when:** The page shows a final version and effective date, and each technical control it names has a passing test.

### POL-07 Copyright and source rights are recorded too thinly
- **Severity / basis:** High before ingesting real news. Verified. **Lawyer: yes.**
- **Evidence:** A source has boolean rights flags, and there is no route to edit or revoke them (`src/worker_api.ts:398-399`). No contract reference, scope, territory, period or proof is stored. The site promises that items without a rights basis are not supplied (`public/partners.html:49`). Under the Copyright Act, [art. 7](https://www.law.go.kr/LSW/lsLinkProc.do?joNo=000700&lsClsCd=L&lsNm=%EC%A0%80%EC%9E%91%EA%B6%8C%EB%B2%95&mode=11) excludes only news reports that merely convey facts, quotation is limited ([art. 28](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1033063023)), and sources must be indicated ([art. 37](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1033066689)). Since 2026, art. 125(4) allows up to five times damages for wilful infringement.
- **Fix:** Add a `source_rights` record: licensor, document reference, permitted uses (display, search, training, resale), languages, territory, start and end dates, and revocation. Check it when publishing and when serving. Compare summaries with the source for copied wording.
- **Accept when:** Expired or revoked rights remove the affected claims from the site and feed automatically, and each published item traces to a rights record.

### POL-08 AI-generated content is not disclosed everywhere it appears
- **Severity / basis:** Medium; High before real AI content goes live. Verified. **Lawyer: yes** (whether each duty applies to this operator).
- **Evidence:** The notice appears only in article detail (`src/worker_api.ts:196`, `public/app.js:49`). It is missing from the list (`public/app.js:42`) and from `/api/v1/claims`. AI Basic Act [art. 31](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1031810723) (in force 2026-01-22) covers prior notice and labelling of generative AI output; the government [announced](https://www.korea.kr/news/policyNewsView.do?newsId=148958380) a grace period of at least one year for fines. [EU AI Act art. 50(4)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32024R1689) covers public-interest text, with an exception for human review plus editorial responsibility.
- **Fix:** Label list cards, detail pages and shared previews. Add machine-readable `ai_generated`, `model`, `human_reviewed` and `reviewed_at` to the feed. Explain the method and its limits on a public page.
- **Accept when:** Every place that shows generated text shows a label in the page language, and every feed item has the fields.

### POL-09 No disclaimer for investment-related use
- **Severity / basis:** Medium. Verified that it is absent; the need is a judgement. **Lawyer: yes** if finance content is added.
- **Evidence:** No page says content is not investment advice, yet the site sits on `vibequant.cc` in a repository about investing, and news on listed entertainment companies can move prices.
- **Fix:** State that content is information and not investment advice, may be wrong or late, and is not a solicitation. Do not add ratings or trade signals without legal advice.
- **Accept when:** The statement appears in member terms, B2B terms and near finance-related articles, in three languages.

### POL-10 Browser storage and analytics are undisclosed
- **Severity / basis:** Low now; Medium if analytics is turned on. Verified.
- **Evidence:** No page set a cookie during testing. The site stores `ai-news-hub-lang` in localStorage and a login token in sessionStorage. Logged-in article views are stored per user (`src/worker_api.ts:190-193`). Cloudflare Web Analytics is injected but blocked by the CSP (OPS-05).
- **Fix:** List these in `/privacy`. Shorten or aggregate view events. If analytics is allowed, disclose it first and decide on EU consent. A cookie banner is not needed merely for the current language setting.
- **Accept when:** An automated check of storage and third-party requests matches the policy.

### POL-11 No marketing-consent design
- **Severity / basis:** Low now; High before any promotional message. Verified that it is absent.
- **Evidence:** No marketing field exists in the inquiry form or accounts, which is correct today. PIPA [art. 22](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1006183947) requires separate consent, and Network Act [art. 50](https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1034056837) governs advertising messages, including [night-time sending](https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1030434421) (21:00–08:00).
- **Fix:** Do not reuse inquiry addresses for marketing. Before sending, add an optional unticked consent per channel, a consent log, sender details, labelling and one-step unsubscribe.
- **Accept when:** No promotional message can be sent to an address without a current opt-in record.

### POL-12 Whether the service must register as an internet news business is undecided
- **Severity / basis:** Medium before regular publishing. Inferred. **Lawyer: yes.**
- **Evidence:** The product publishes and distributes news summaries. Newspaper Act [art. 9](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1028062393) and its [Decree](https://elaw.klri.re.kr/kor_service/lawViewMultiContent.do?hseq=73342) set registration rules for internet newspapers and internet news services. No document in the project records a conclusion.
- **Fix:** Get a written opinion covering both categories and the value-added telecom business question. Record it with its assumptions.
- **Accept when:** The opinion and any registration number exist before regular publishing starts.

### POL-13 GDPR position is undecided
- **Severity / basis:** Medium before marketing to the EU. Inferred. **Lawyer: yes.**
- **Evidence:** English and Chinese pages and USD prices target foreign customers, though nothing seen targets the EU specifically. [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/pdf) art. 3(2) turns on offering services to, or monitoring, people in the EU. Arts. 13, 17 and 27 then require notice, erasure and possibly an EU representative.
- **Fix:** Decide whether the EU is in scope. If yes, add legal bases, transfer safeguards, representative details and rights handling. If no, record why and avoid EU-directed marketing.
- **Accept when:** The decision is recorded and the privacy policy matches it.

---

## SEC: security

### SEC-01 Confirm that edge protections cover every public address of the Worker
- **Severity / basis:** High until checked. Inferred from configuration; not probed. **Details withheld.**
- **Evidence:** `wrangler.jsonc` leaves routing settings to platform or dashboard defaults, while Access and rate limiting are configured in the dashboard (`DEPLOYMENT_REVIEW.md:22-23,64-65`).
- **Fix:** Declare the custom domain and set `workers_dev` and `preview_urls` explicitly in `wrangler.jsonc`, with both off for production ([Cloudflare docs](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)). Add Access to `/api/admin/*` as a second layer; the application's own JWT, role and MFA checks already protect it.
- **Accept when:** The owner confirms that only the intended hostname serves production, and a test asserts the three settings.

### SEC-02 The public inquiry form lacks abuse controls in the application
- **Severity / basis:** High. Verified in code. An edge rule is reported but untested (`DEPLOYMENT_REVIEW.md:23`). **Details withheld.**
- **Evidence:** `src/worker_api.ts:414-416`, `src/worker_domain.ts:620-635`. Since `b774393c` the server checks types, lengths, email format, control characters and markup, and SQL-like text is stored as plain data through bound parameters. That is sound input checking, but it does not limit how often the form can be used.
- **Fix:** Verify Turnstile on the server, add a per-client and a global quota in the application, reject duplicates, and keep anonymous writes separate from the admin audit log.
- **Accept when:** Requests without a valid challenge store nothing; exceeding the quota returns 429; anonymous traffic cannot slow or block admin actions, including inquiry status changes, in a local concurrency test. Ordinary text that mentions SQL is still accepted.

### SEC-03 Login throttling needs a per-account and per-client layer
- **Severity / basis:** High before opening sign-up; Medium now. Verified in code; the live provider setting is not visible. **Details withheld.**
- **Evidence:** Password login is proxied through the Worker. The Worker does not count failures or pass the client address to the identity provider. The local development server does have a lockout, so the two differ.
- **Fix:** Throttle on hashed account and client address with increasing delays, not a permanent lock. Enable [Supabase IP forwarding](https://supabase.com/docs/guides/auth/rate-limits/ip-forwarding) with a secret key. Alert on spikes.
- **Accept when:** Tests show repeated failures are slowed per account and per client, other users can still log in, and the response does not reveal whether an account exists.

### SEC-04 Authentication logs can misstate what happened
- **Severity / basis:** Medium. Verified locally. **Details withheld.**
- **Evidence:** Event handling in `src/worker_api.ts:227-272`. One harmless example: a correct password that still needs MFA is stored as `login_failed` (`:248`), which inflates failure counts.
- **Fix:** Take logged identities only from verified sessions, record the provider's actual result, and add an `mfa_required` event.
- **Accept when:** Every logged identity comes from a verified token, provider failures are recorded as failures, and MFA steps are not counted as failed passwords.

### SEC-05 Log retention is configured but not enforced
- **Severity / basis:** Medium. Verified.
- **Evidence:** `LOG_RETENTION_DAYS` is set to 90 but only declared as a type (`src/worker_types.ts:36`), never used. The cleanup function exists, but its schedule is not active in the migration (`supabase/migrations/0001_login_logs.sql:53-54`). `HANDOFF_TASKS.md` tracks this as OPS-04. Inquiries, events and the audit log have no retention rule.
- **Fix:** Schedule cleanup and report failures. Set a period for each table and use the same figures in `/privacy`.
- **Accept when:** A test row older than the limit is removed by the scheduled job, and the last successful run is visible to admins.

### SEC-06 The commercial feed is public and its cost grows with content
- **Severity / basis:** High before real content is published. Verified; the platform limit comes from vendor documentation.
- **Evidence:** `/api/v1/claims` needs no key and returns 200 to anyone (currently `[]`). `publicClaims` (`src/worker_api.ts:163-176`) runs 1 + 2N queries; a local run with 3 claims made 7. At its 500-row limit that is 1,001, above the [D1 limit](https://developers.cloudflare.com/d1/platform/limits/) of 1,000 per invocation on the Free plan (10,000 on Paid). `queueList` and `flagsOf` (`src/worker_domain.ts:92-99,226-237`) follow the same pattern.
- **Fix:** Require a per-customer key, stored hashed, with scopes, quota, expiry and revocation. Keep a small sample public. Replace the loops with joins or `IN` queries, and paginate.
- **Accept when:** Requests without a key get only the sample; the number of queries is constant from 1 to 500 claims; usage is recorded per key.

### SEC-07 The deployment workflow has supply-chain and safety gaps
- **Severity / basis:** Medium. Verified.
- **Evidence:** `.github/workflows/ai-news-hub-deploy.yml` (repository root): `npx -y wrangler@4` is not pinned to an exact version in the job that receives the Cloudflare token (lines 36, 57, 59); actions are pinned by tag (29–30, 52–53); `cancel-in-progress: true` can interrupt a migration (20); manual runs are accepted from any branch (40). The job already names a `production` environment, but its protection rules were not visible.
- **Fix:** Add Wrangler to `devDependencies` with a lockfile and use `npm ci`. Pin actions to commit SHAs. Restrict the `production` environment to `main` with a required approval. Do not cancel a running deployment. Use a token limited to this Worker and database.
- **Accept when:** A run from another branch cannot reach production secrets, and two consecutive runs use identical tool versions.

### SEC-08 Small hardening gaps
- **Severity / basis:** Low. Verified.
- **Evidence:** The live site redirects to HTTPS but sends no `Strict-Transport-Security`. `/.well-known/security.txt` returns 404.
- **Fix:** Add HSTS with a short `max-age`, then raise it; do not use `includeSubDomains` without checking all of `vibequant.cc`. Add `security.txt` with a contact and expiry date.
- **Accept when:** Both are present on the live site.

### SEC-09 Prompt-injection controls must exist before ingestion or a live LLM
- **Severity / basis:** High before connecting a live LLM; no present exposure, because the generator is a mock (`src/draft.ts:4`). Verified for the current state, inferred for the future.
- **Evidence:** The plan is to summarise outside articles and translate user text with an LLM. Contributor text already flows to customers' LLMs through `/api/v1/claims`, with no warning that it is untrusted. The plan names DeepSeek for translation (line 250), which may also send personal data overseas (POL-01).
- **Fix:** Pass source text as delimited data; give the model no tools, secrets or publishing rights; require output that matches a schema. Limit length, strip control and invisible characters, and check URLs. Allow only approved sources. When fetching URLs on the server, block private addresses and unsafe redirects. Keep human approval. Record source hash, prompt and model version. Mark feed text as untrusted in the API documentation.
- **Accept when:** A test set with embedded instructions, hidden text and false citations in ko, en and zh runs in CI, and no case changes the output structure, leaks the prompt or publishes without approval.

---

## DATA: verification integrity and feed

### DATA-01 A factual change labelled "typo" skips the evidence rule
- **Severity / basis:** High before real use. Verified by a local test; needs a reviewer's approval.
- **Evidence:** The submitter picks the type. `typo` skips `checkEvidence` (`src/worker_domain.ts:115-116`) and gets `minor` severity, which avoids the admin-only rule (`:264`). In the local test, a reviewer approved a "typo" that changed 14 cities to 99 with no evidence, and the feed returned 99 with status `corrected`.
- **Fix:** Derive risk on the server from the text difference: changes to numbers, dates, names, negation or money are never typos. Let reviewers reclassify before deciding, and show a highlighted difference.
- **Accept when:** That case is rejected or escalated to an admin with evidence required, and a real spelling fix still passes.

### DATA-02 Any approved edit marks the whole claim as verified
- **Severity / basis:** High before real use. Verified by a local test.
- **Evidence:** Approval always sets `status='corrected'` (`src/worker_domain.ts:280-281`). The feed excludes only `unverified` (`src/worker_api.ts:167`). In the local test, adding a full stop to an unverified claim put it in the feed as `corrected`.
- **Fix:** Separate edit history from verification status. A wording edit keeps the previous status; only an evidence check changes it. Add the planned `disputed` state and exclude it by default.
- **Accept when:** A typo fix on an unverified claim leaves it out of the feed.

### DATA-03 Claims can be published as verified without evidence
- **Severity / basis:** High before real use. Verified by a local test.
- **Evidence:** `articleAction` (`src/worker_domain.ts:359-394`) lets one admin create, submit and publish an article, and mark claims `announced` or `cross_checked` with no evidence record. Evidence grade is self-declared (`:107-111`), and independence is judged by hostname and a checkbox (`:120-121`).
- **Fix:** Require evidence records for both statuses: one official source for `announced`, two independent ones for `cross_checked`. Require a second person to publish. Have the reviewer confirm the grade, and store what was checked and when.
- **Accept when:** Publishing without the needed evidence returns 409, the author cannot publish their own article, and each feed claim lists its supporting evidence.

### DATA-04 Feed labels and disclosures are incomplete
- **Severity / basis:** Medium. Verified.
- **Evidence:** The sample UI always shows "search and display allowed" (`public/partners.js:28,274`), but the API does not return `allow_display`. `related_party` is shown in article detail (`public/app.js:51`) but missing from the feed.
- **Fix:** Return each permitted use, rights expiry and `related_party`, and render only what the API returns.
- **Accept when:** A source without display rights is not labelled as displayable, and related-party status appears in both places.

### DATA-05 Feed customers cannot learn about corrections and retractions
- **Severity / basis:** High before selling the feed. Verified.
- **Evidence:** The feed returns the oldest 500 claims (`ORDER BY c.id LIMIT 500`) with no cursor. In the local test a retracted article's claims simply disappeared. `Doc/02_MVP_플랫폼_개발계획서.docx` specifies `GET /v1/changes?since=`, snapshots and webhooks; none exists. The draft contract in `Doc/llm-lab-integration/` now describes them.
- **Fix:** Add a monotonic change log with `created`, `corrected`, `disputed` and `retracted` events, cursor pagination and a changes endpoint. Send retractions as explicit records. Build webhooks on the same log later.
- **Accept when:** A client that starts empty and follows changes ends up identical to a full snapshot, including retractions, with more than 500 claims.

### DATA-06 Points behave differently from what the UI says
- **Severity / basis:** Medium. Verified.
- **Evidence:** The UI says points are confirmed seven days after approval (`public/app.js:57`), but confirmation runs only when an admin clicks (`src/worker_domain.ts:464-475`). Every user is assigned the `points` cohort (`src/worker_api.ts:70`), so the planned control group never exists.
- **Fix:** Schedule confirmation, or change the text. Assign cohorts randomly, or remove the experiment and its metrics.
- **Accept when:** An eligible award is confirmed without manual action, and the metrics page does not show an experiment that is not running.

---

## PLAN: plan, demo and code mismatches

### PLAN-01 `/LLMLab` describes products that are not built
- **Severity / basis:** Medium (was High). Verified. **Lawyer: yes** (advertising law).
- **Progress:** #214 added a draft contract in `Doc/llm-lab-integration/`, and #215 added draft pages at `/LLMLab/docs` in three languages. Each page says it is a draft and that the features are not available. `/LLMLab` now says the same next to the delivery list (`public/partners.html:74`).
- **Evidence:** The rest of `/LLMLab` still describes the products and a 60-minute P95 in the present tense, with no status label (`public/partners.html:47,61-72`). The code has one read-only claims endpoint and no ingestion, translation, keys, metering, webhooks, MCP or snapshots. The Labeling and Advertising Act [arts. 3 and 5](https://www.law.go.kr/LSW/lsInfoR.do?chrClsCd=010202&efYd=20250121&lsiSeq=268659) prohibit deceptive claims and require substantiation.
- **Fix:** Label each feature Available, Pilot or Planned. State performance figures as targets until measured. Build from the draft contract, in this order: keys and usage, changes feed, webhooks, then MCP. After changing the specifications or the prices in `public/partners.js`, run `npm run docs:build` and commit the result, or `npm test` fails.
- **Accept when:** Every feature named on the page links to working documentation or is marked Planned, and every figure has a dated measurement or the word "target".

### PLAN-02 Proposal prices differ from the site (resolved)
- **Status:** Resolved by owner decision, 2026-12-30. No action required. The ID is kept so that references stay valid.
- **Decision:** Investment proposals, including `Doc/07_LLM사업자제안서_한국어.docx`, are living drafts and not a source of truth. The live site wins where they differ, and its prices are final. A difference between a proposal and the site is not a defect by itself.
- **For the fixing agent:** Do not edit `Doc/07` or change site prices because of a difference. The site's own wording about prices is covered by PLAN-06.

### PLAN-03 Status wording is not yet the same everywhere
- **Severity / basis:** Low (was Medium). Verified.
- **Progress:** Mostly fixed by `d2701b94`. The landing page and `/LLMLab` now say "Closed Beta" in all three languages instead of "비운영" (non-production).
- **Evidence:** `/news`, `/login` and `/terms` do not mention the beta. The console says it is the production environment (`public/app.js:111`), and `/api/health` reports `production`. Those two describe the deployment and are correct, but the difference is not explained anywhere.
- **Fix:** Show the same "Closed Beta" label on `/news`, `/login` and `/terms`. Keep `ENVIRONMENT=production`. Note in `readme.md` that the service is a closed beta running on production infrastructure with real data.
- **Accept when:** Every public page shows the same status in its language, and no page implies that submitted data is throwaway.

### PLAN-04 Most of the fan programme is unbuilt, and planned credits contradict the live rule
- **Severity / basis:** Medium. Verified. **Lawyer: yes** (credits, prizes, tax).
- **Evidence:** The fan plan includes XP, trust levels, fandom rankings, AI credits in dollars, phone verification, seven languages and user-post translation. None exists. The UI says points have no cash value and cannot be exchanged (`public/app.js:58,143`).
- **Fix:** Decide whether credits stay. If yes, define value, expiry, fraud checks, minors and tax before changing the UI. Mark unbuilt parts of the plan as later phases.
- **Accept when:** Plan, member terms and UI state the same rule for points and credits.

### PLAN-05 Architecture and status documents are out of date
- **Severity / basis:** Low. Verified.
- **Evidence:** `Doc/02` specifies AWS Seoul, PostgreSQL and FastAPI; the code uses Cloudflare Workers and D1. `readme.md:70` says Cloudflare and real login are not connected, and `readme.md:15-17` gives old routes. `DEPLOYMENT_REVIEW.md:5` says the application is not deployed. The root `AGENTS.md` does not list AI-News-Hub. Three names are in use: AI News Hub, K-Verified and AI 뉴스 허브.
- **Fix:** Record the architecture decision, correct the current-state documents, add the project to `AGENTS.md`, and define how the names relate.
- **Accept when:** A new agent can find the right stack, routes and deployment status from `readme.md` alone.

### PLAN-06 The site's own price note and pilot buttons contradict its terms
- **Severity / basis:** Medium. Verified. This concerns the site only, not the proposals.
- **Evidence:** The `/LLMLab` note says prices and thresholds come from the proposal and must be confirmed (`public/partners.html:51`; `public/partners.js:13,94,175`), and the landing page calls them proposed prices (`public/teaser.html:111`). The owner has decided that the site's prices are final. Separately, the page says services with up to 50 million users start monthly without a pilot (`public/partners.html:171`), but its main buttons ask for a pilot (`:31,43,206-207,243`).
- **Fix:** Reword the notes in all three languages so they do not point to a proposal as the basis for prices. Keep any statement that a signed contract governs. Offer a "start monthly" inquiry for small services and a pilot inquiry for larger ones. Do not change any price.
- **Accept when:** No page names a proposal as the source of prices, each customer size sees the matching inquiry option, and all prices equal the baseline.

---

## UX: usability, i18n, SEO

### UX-01 A failed first request leaves `/news` blank
- **Severity / basis:** Medium. Verified by blocking `/api/types` in the reviewer's own browser.
- **Evidence:** `public/app.js:221` awaits the request before drawing and has no error handling. With JavaScript off, `/news` is also empty and has no `noscript` text.
- **Fix:** Draw the shell first, show an error with a retry button, and add `noscript` text.
- **Accept when:** With that request failing, header, message and retry are visible, and retry recovers.

### UX-02 English and Chinese visitors get Korean pages after the landing page
- **Severity / basis:** Medium. Verified.
- **Evidence:** `/`, `/LLMLab` and `/terms` are translated. `/news` and `/login` stay Korean with `<html lang="ko">`, even with `?lang=en` or `?lang=zh` or after choosing EN on the landing page.
- **Fix:** Use one translation module and the stored language on every page, including API error messages, dates and the `lang` attribute. Until then, mark those links as Korean only.
- **Accept when:** An automated check finds no Korean interface text on `/news` and `/login` in EN or ZH; original article text is exempt.

### UX-03 The empty news page blames the filters
- **Severity / basis:** Low. Verified.
- **Evidence:** With no articles at all, live `/news` says no articles match and suggests changing the filters (`public/app.js:42`).
- **Fix:** Use a different message when no filter is active, such as "No articles published yet", with a link to how verification works.
- **Accept when:** The two cases show different messages.

### UX-04 Mobile navigation hides key pages, and flags stand for languages
- **Severity / basis:** Low. Verified at 390 and 320 px.
- **Evidence:** The landing header shows the brand, LLM Lab and three flags. News, pricing and login are only in the footer. Flags have accessible names but no visible text. At 320 px the last flag extends 12 px past the right edge.
- **Fix:** Add a menu with News and Login. Use "한국어 / English / 中文" as visible labels.
- **Accept when:** News and Login are reachable from the header at 320–390 px, languages are shown as text, and nothing extends past the screen edge.

### UX-05 Search and sharing metadata is missing
- **Severity / basis:** Medium. Verified.
- **Evidence:** Apart from the new `/LLMLab/docs` pages, which have a canonical URL and `hreflang`, no page has a canonical URL, `hreflang` or Open Graph tags. `public/index.html` and `public/partners.html` have no meta description. `/news` and `/login` share a title. `/sitemap.xml` is 404. Articles use hash routes, so they cannot be indexed separately. `robots.txt` holds only Cloudflare content-signal comments.
- **Fix:** Give articles real URLs with server-rendered title, summary, dates and structured data. Add per-page metadata, separate language URLs, a sitemap and an explicit `robots.txt`. State the AI-crawler policy deliberately, since data licensing is the business.
- **Accept when:** An article URL returns its title and summary without JavaScript, and the sitemap lists only published pages.

### UX-06 Minor accessibility and error-page issues
- **Severity / basis:** Low. Verified.
- **Evidence:** axe-core reported one WCAG 2.1 A issue on `/LLMLab`: the brand link's label is "K-Verified", but its visible text also has a subtitle (`public/partners.html:14`, criterion 2.5.3). The first version of this review missed it because that rule group was not switched on. It also reported one best-practice issue: `.mobile-cta` (`:243`), once shown by scrolling, is outside any landmark. No other violations were found on the public pages tested. Unknown URLs return unstyled "Not found".
- **Fix:** Remove the brand link's `aria-label` or make it match the visible text. Put `.mobile-cta` in a labelled landmark. Add a branded 404 page with links. Test signed-in screens with a keyboard and a screen reader.
- **Accept when:** Both axe rules pass, including after scrolling at 390 px, and a 404 keeps its status while offering a way back.

---

## OPS: operations

### OPS-01 The documented deployment pipeline has not deployed successfully
- **Severity / basis:** High. Verified for the runs named below. That the live site is deployed another way is inferred, because no run deployed it.
- **Evidence:** Run [52575239094](https://github.com/gameworkerkim/vibe-investing/actions/runs/52575239094) (manual) failed at the D1 migration step because the Cloudflare token was empty. Run [52580319280](https://github.com/gameworkerkim/vibe-investing/actions/runs/52580319280) (push to `main`) passed tests and skipped deployment, as did the later pushes checked, up to `04a78d01`. The live scripts and styles nevertheless match `b774393c`.
- **Fix:** Configure the secrets in the `production` environment and set the deploy variable, or document the manual process as the official one. Use one route only, so that an older copy cannot overwrite a newer deployment. Show the deployed commit in `/api/health`.
- **Accept when:** One run deploys from `main`, and `/api/health` reports that commit.

### OPS-02 Type checking fails and is not in CI
- **Severity / basis:** Medium. Verified on a temporary copy.
- **Evidence:** `package.json` declares no development dependencies, so `tsc` fails at once. With TypeScript 5 and `@types/node` installed, errors remain, including `src/worker_auth.ts:99` and several test files. All 80 tests pass, and CI runs only the tests and a dry run.
- **Fix:** Add pinned `typescript`, `@types/node` and `wrangler`, a lockfile and a `typecheck` script. Fix the errors and run it in CI.
- **Accept when:** `npm ci && npm run typecheck && npm test` passes locally and in CI.

### OPS-03 Migrations run without a recorded restore point
- **Severity / basis:** Medium. Verified in the workflow.
- **Evidence:** The deploy job applies remote D1 migrations and then deploys, with no recorded backup or bookmark and no check afterwards. D1's built-in point-in-time recovery may help, but nothing in the project documents its use. `DEPLOYMENT_TASKS.md:342` lists rollback documentation as open.
- **Fix:** Save a restore point before migrating, keep migrations compatible with the previous Worker version, run a smoke test afterwards, and rehearse one restore.
- **Accept when:** The run records its restore point, and a dated rehearsal is documented.

### OPS-04 Business inquiries can go unanswered
- **Severity / basis:** High while the form is live. Verified.
- **Progress:** `b774393c` added an admin screen with filters, search, a detail endpoint and an audited status change (new, contacted, closed), and it is live. Keep it.
- **Evidence:** There is still no notification, assignee, overdue alert or retention, so an inquiry waits until an admin happens to open the console. The form now promises a reply by email (`public/partners.js:80`).
- **Fix:** Notify a monitored address, add an owner, alert on overdue items, and set retention (SEC-05). Keep notes free of personal data or store them where they can be erased (ACC-04).
- **Accept when:** A staging inquiry triggers a notification, can be closed in the console, and is deleted on schedule.

### OPS-05 Every page logs two CSP errors, and no analytics is collected
- **Severity / basis:** Low. Verified.
- **Evidence:** The CSP blocks two scripts that Cloudflare injects: an inline bot-detection script and the Web Analytics beacon.
- **Fix:** Turn off injections you do not want. If you want analytics, disclose it (POL-10) and allow only its exact origins. Do not add `unsafe-inline`.
- **Accept when:** Public pages load with no console errors, and any analytics matches the policy.

### OPS-06 Monitoring and incident response are not in place
- **Severity / basis:** Medium. Verified in the repository; dashboards were not visible.
- **Evidence:** `DEPLOYMENT_TASKS.md` lists alerts for login spikes, Supabase and D1 errors and Worker exceptions as open work. `/api/health` does not check D1 or Supabase. `auditData` loads the whole audit log on each view (`src/worker_domain.ts:568-579`).
- **Fix:** Add an uptime check, dependency-aware readiness, and the listed alerts with an owner. Write a short incident plan that covers personal-data breach notification. Paginate the audit log and verify it in a scheduled job.
- **Accept when:** A simulated D1 failure alerts someone, and the plan names who decides and who notifies.

### OPS-07 Inquiry search fails on longer terms
- **Severity / basis:** Low. Verified locally on the Workers runtime with local D1.
- **Evidence:** `listInquiries` (`src/worker_domain.ts:523-544`) accepts up to 100 characters and wraps them in `%…%`. D1 allows at most [50 bytes](https://developers.cloudflare.com/d1/platform/limits/) in a `LIKE` pattern. A term over 48 bytes, about 17 Korean characters or 49 English letters, returned a 500 error with a generic message. `npm test` does not catch this, because its emulator has no such limit. The list also stops at 100 rows, and the count shown (`public/app.js:183`) is the number returned, not the total.
- **Fix:** Use `instr(lower(column), lower(?)) > 0` with a bound value instead of `LIKE`, or limit the term by bytes with a clear message. Add pagination and a real total. Add the case to `scripts/dev07-local-regression.mjs`.
- **Accept when:** A 100-character Korean search returns 200 on the Workers runtime, `%` and `_` are still matched literally, and the count is right with more than 100 inquiries.

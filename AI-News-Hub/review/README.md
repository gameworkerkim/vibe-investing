# AI-News-Hub review

Review of the planning documents, code and live demo (<https://ainews.vibequant.cc/?lang=ko>), written for an AI agent that will make the fixes.

- **This file:** verdict, what is built, fix order, owner decisions, limits of the review.
- **[FINDINGS.md](FINDINGS.md):** every finding with ID, severity, evidence, fix and acceptance criteria.

| | |
|---|---|
| Baseline | `main` at `04a78d01b857d0401e813041e79efacea713e573` (first reviewed at `fa461e6b`, then updated for the changes since) |
| Live check | 2026-12-30, about 03:00–03:15 KST and again about 03:55 KST, passive only |
| Repository | Public, no licence file |
| Changes made | None outside `AI-News-Hub/review/` |

## Verdict

**Suitable as an invite-only demo. Not ready to open sign-up, publish real news or sell the feed.**

1. **Personal data is collected without a privacy policy.** The `/LLMLab` inquiry form is live now (POL-01, POL-02). The form stays on by owner decision, so publishing the policy is the most urgent item.
2. **Membership is login only.** There is no sign-up, password reset, consent, age check or withdrawal. Keeping sign-up off is a documented choice, and it should stay off for now (ACC-01 to ACC-06).
3. **There are no terms for individuals and no takedown process.** The plan's rule against accepting deletion requests conflicts with Korean law as we read it (POL-03, POL-04).
4. **"Verified" can be reached without verification.** Local tests put an unsupported number and an unverified claim into the feed as `corrected` (DATA-01 to DATA-03).
5. **The B2B page describes features that do not exist:** an API product, MCP, webhooks and daily snapshots. The new documentation pages and a note beside the delivery list say so, but the rest of the page does not (PLAN-01).

No Critical issue and no live secret was found in the project. The base is sound: see [What to keep](#what-to-keep).

## Document authority

By owner decision (2026-12-30):

- **Investment proposals are living drafts that change constantly. They are not a source of truth.** Where one differs from the live site, the live site wins. Such a difference is not a defect by itself, so do not report or fix it.
- **Investment proposals** here means the investment, partner and customer proposals and pitch decks (`Doc/03` to `Doc/11d`). This review treats the business plans prepared for investment review (`Doc/01` and the marketplace business plans) the same way.
- **Product planning documents are different.** The MVP plan (`Doc/02`), the fan-service plan and the MVP mock-up describe what is to be built, and findings may rely on them.
- A finding stands if the site or code is wrong on its own, whatever a proposal says.

## Instructions for the fixing agent

1. Work in the order below. Use one pull request per group and put the finding IDs in its title.
2. Confirm each finding against current code before changing it; line numbers are from the baseline.
3. Read the acceptance criteria first, and add a test that fails before the fix.
4. Follow the decisions already made under [Owner decisions](#owner-decisions) and do not reopen them. Do not decide the open ones yourself, and do not publish legal text without review. Draft it and mark it as a draft.
5. Do not turn on sign-up, change production settings, deploy, or contact users without the owner's approval.
6. For findings marked "Details withheld", ask the owner. Do not write the mechanism in a public issue or pull request.
7. The Worker (`src/worker*.ts`) is production. `src/server.ts`, `service.ts`, `db.ts` and `auth.ts` are for local development, so a fix made only there does not reach the live site.
8. A new static page must be added to `ASSETS` in `src/worker.ts` and to `src/server.ts`.
9. Check with `npm test` in `AI-News-Hub/` (80 tests pass at baseline). For Worker or D1 changes also run `npm run test:worker-runtime`, which needs Wrangler in the npm cache (154 checks pass at baseline).

## Prioritised fix list

### P0: now, while the site is public

| Order | IDs | Action | Needs owner |
|---|---|---|---|
| 1 | POL-01, POL-02, POL-05 | Publish the privacy policy, complete the form notice and add contact details. The form stays on | Company details, counsel |
| 2 | SEC-01 | Confirm which addresses serve production; set routing explicitly | Dashboard check |
| 3 | SEC-02, OPS-04, OPS-07 | Protect the inquiry form, notify someone of each inquiry, and fix the search. Keep the existing inquiry admin | Turnstile keys, mailbox |
| 4 | PLAN-01, PLAN-03, PLAN-06 | Mark features as available or planned; show "Closed Beta" on the remaining pages; correct the price note and pilot buttons. Leave the prices as they are | |
| 5 | OPS-01 | Establish one working, documented deployment route | Secrets |

### P1: before publishing real articles or connecting an LLM

| Order | IDs | Action | Depends on |
|---|---|---|---|
| 6 | DATA-01, DATA-02, DATA-03 | Make status depend on evidence and a second person | |
| 7 | POL-04, POL-07, POL-08 | Takedown process, rights records, AI labels | Counsel |
| 8 | SEC-09 | Prompt-injection controls and test set | 6 |
| 9 | SEC-04, SEC-05, OPS-02, OPS-03, OPS-06, SEC-07 | Accurate logs, retention, type checks, safe migrations, alerts, CI hardening | 5 |
| 10 | POL-09, POL-12 | Investment disclaimer; opinion on news-business registration | Counsel |

### P2: before opening sign-up

| Order | IDs | Action | Depends on |
|---|---|---|---|
| 11 | ACC-06, SEC-03, ACC-03 | Safe identity linking, login throttling, durable sessions | |
| 12 | POL-03, ACC-05, ACC-04 | Member terms with consent records, age check, withdrawal and erasure | 1, 7 |
| 13 | ACC-02, ACC-07, ACC-08 | Password reset, handles, role and suspension management | 11 |
| 14 | ACC-01 | Build sign-up and turn it on | 11–13, SMTP |
| 15 | UX-01, UX-02, DATA-06, PLAN-04, POL-13 | Failure handling, translation, points rules, EU decision | |

### P3: before selling the feed

| Order | IDs | Action | Depends on |
|---|---|---|---|
| 16 | SEC-06 | Customer keys, quotas, usage and constant query count | |
| 17 | DATA-04, DATA-05 | Rights labels, pagination, changes and retractions | 6, 7 |
| 18 | POL-06 | Final B2B terms | 16, counsel |

### P4: when convenient

UX-03, UX-04, UX-05, UX-06, SEC-08, OPS-05, POL-10, PLAN-05. Do POL-11 before any promotional message.

PLAN-02 is resolved and needs no work.

UX-05 moves up to P1 if search traffic matters, because it changes article URLs.

## Owner decisions

### Decided on 2026-12-30

| Topic | Decision | What it means for the fixing agent | IDs |
|---|---|---|---|
| Inquiry form on `/LLMLab` | Stays on | Do not turn it off. Publish the privacy policy and complete the notice; both findings stay open until then | POL-01, POL-02 |
| Inquiry feature in the code | Must not be removed | Keep the inquiry code in `src/worker_api.ts`, `src/worker_domain.ts`, `src/rules.ts` and `public/app.js` when merging or refactoring. Improvements are fine | SEC-02, OPS-04, OPS-07 |
| Prices | The live site is final and is the source of truth | Do not change site prices. No edit to `Doc/07` is required | PLAN-02 (resolved), PLAN-06 |
| Investment proposals in `Doc/` | Living drafts, not a source of truth. The owner accepts their current visibility | Do not report differences from the site, and do not move or delete them | None |

### Open

| Decision | Recommendation | Why it matters |
|---|---|---|
| When to open sign-up, and with which methods | Stay invite-only until P2 is done; start with email and Google | Each method adds policy and account-linking work |
| Points or AI credits | Keep points without cash value for now | Credits raise tax, fraud and minors questions |
| Is the EU in scope? | Decide with counsel before EU marketing | It changes the policy and may need a representative |
| Who is the second admin? | Appoint one before real use | Appeals and separation of duties need two people |

## Plan, demo and code

*Built* means it works in the production Worker. *Partial* means some of it does. *Missing* means no implementation was found.

| Planned capability | Demo | Code | Status | IDs |
|---|---|---|---|---|
| Landing and B2B pages in ko, en, zh | Yes | Yes | Built | PLAN-01, PLAN-03 |
| News list and article detail | Empty list | Yes | Built, no content | UX-03 |
| Correction, review, appeal, rollback | Needs login | Yes | Built, rules too weak | DATA-01, DATA-02 |
| Admin console with MFA | Behind Access | Yes | Built, gaps | ACC-08 |
| Business inquiries: form and admin handling | Form live; console behind Access | Yes | Built; no notification or retention | OPS-04, OPS-07 |
| Points and badges | Needs login | Manual confirmation | Partial | DATA-06 |
| Claims API | Returns `[]` | One open endpoint | Partial | SEC-06, DATA-05 |
| Rights management | Not visible | Flags only | Partial | POL-07 |
| Fan interface in seven languages | Korean only | Korean only | Missing | UX-02 |
| News ingestion, AI summary, translation | None | Mock generator | Missing | SEC-09 |
| Entities, changes, snapshots, webhooks, usage, MCP | Described; draft documents not yet live at the check | Draft specification only | Missing | PLAN-01 |
| Customer keys and metering | Described | None | Missing | SEC-06 |
| Disputed status | None | None | Missing | DATA-02 |
| XP, trust levels, fandom rankings, AI credits | None | None | Missing | PLAN-04 |
| Payments | None | None | Excluded by the MVP plan | |

**Contradictions:** the site's price note and pilot buttons versus its own terms (PLAN-06), points versus credits (PLAN-04), planned AWS stack versus Cloudflare (PLAN-05), deletion policy versus law (POL-04), and an MVP plan that excluded consumer screens although a fan site was built.

## Account lifecycle

| Step | Status | IDs |
|---|---|---|
| Sign-up | Missing, deliberately off | ACC-01 |
| Email verification | Supabase setting only, not checked by the app | ACC-06 |
| Social login | Missing | ACC-01 |
| Terms and privacy consent, consent record | Missing | POL-03 |
| Age check | Missing | ACC-05 |
| Login and logout | Built | SEC-03, SEC-04 |
| Admin two-factor login | Built, fails closed | ACC-08 |
| Session renewal | API exists, UI does not use it | ACC-03 |
| Password reset, password or email change | Missing | ACC-02 |
| Profile and handle change | Missing | ACC-07 |
| Suspension | One-way | ACC-08 |
| Withdrawal, export, erasure | Missing | ACC-04 |

## Terms and policies

| Document or notice | Status | Counsel | IDs |
|---|---|---|---|
| Privacy policy | Missing | Yes | POL-01 |
| Inquiry form notice | Incomplete | Yes | POL-02 |
| Member terms and contribution licence | Missing | Yes | POL-03 |
| Takedown and rights requests | Missing | Yes | POL-04 |
| B2B data terms | Draft in three languages | Yes | POL-06 |
| Business and contact details | Name only | Yes | POL-05 |
| Copyright and source attribution | Source link shown; rights records thin | Yes | POL-07 |
| AI-generated content notice | Article detail only | Yes | POL-08 |
| Investment disclaimer | Missing | If finance content is added | POL-09 |
| Cookies and browser storage | No cookies seen; storage undisclosed | No | POL-10 |
| Marketing consent | Not collected; needed before marketing | No | POL-11 |
| News-business registration | Undecided | Yes | POL-12 |
| GDPR | Undecided | Yes | POL-13 |

Counsel should also look at the 2026 Network Act rules on false or manipulated information ([current text](https://www.law.go.kr/LSW/lsLinkProc.do?joLnkStr=%EC%A0%9C50%EC%A1%B0&lsNm=%EC%A0%95%EB%B3%B4%ED%86%B5%EC%8B%A0%EB%A7%9D+%EC%9D%B4%EC%9A%A9%EC%B4%89%EC%A7%84+%EB%B0%8F+%EC%A0%95%EB%B3%B4%EB%B3%B4%ED%98%B8+%EB%93%B1%EC%97%90+%EA%B4%80%ED%95%9C+%EB%B2%95%EB%A5%A0&mode=11), arts. 44-7 and 44-10), because the service publishes factual claims about real people.

## What to keep

Do not weaken these while fixing other things:

- Text is rendered with `textContent`, links are limited to http and https, and the CSP allows only the site's own scripts.
- JWT signature, issuer, audience, algorithm, expiry and subject are checked (`src/worker_auth.ts:75-112`).
- Admin APIs check token, role and MFA on the server, separately from Cloudflare Access.
- Reviewers cannot decide their own suggestions, and appeals go to a different person.
- Approvals run in guarded D1 batches with idempotency keys, and concurrent approval is tested.
- Login logs store keyed hashes of address data, with row-level security.
- There are no runtime npm dependencies and no CORS headers. Login, admin and API responses are `noindex`.
- Inquiry text is stored through bound parameters, markup is refused, and email links are built only from checked addresses. Status changes are admin-only and audited.
- Public pages are light (about 21–29 KB transferred at the first check), and axe-core found only one WCAG A/AA issue (UX-06).

## How this was checked

- **Read:** the code, configuration, migrations, tests and status documents in `AI-News-Hub/`, the root `AGENTS.md` and the deployment workflow. The MVP and fan-service plans were read closely; the other proposals and slide decks were text-extracted and searched for product, price, rights and policy statements.
- **Ran locally:** the test suite, the Workers runtime regression and a type check, all repeated on the new baseline; a reproduction of OPS-07 on the Workers runtime; and, on the first baseline, reproductions of DATA-01, DATA-02, DATA-03, DATA-05, SEC-04, SEC-06 and ACC-07 against the project's own D1 emulator. The code behind those seven has not changed since. All on a temporary copy.
- **Browsed the live site:** public pages in ko, en and zh at 1360 and 390 px, some also at 320 px; response headers, console, storage, page weight and axe-core. Layout and axe-core were repeated after the redesign. Live scripts and styles matched `main` at the first check and `b774393c` at the second. The `/LLMLab/docs` pages were not live yet, so only their code and tests were checked.
- **Law and platforms:** statute text and vendor documentation, linked in each finding.
- **Not done, on purpose:** no account created, no form submitted, no attack, load test or address guessing.

## Not checked

- Signed-in and admin screens on the live site, and article pages (no articles are published).
- Supabase and Cloudflare settings: sign-up switch, email confirmation, token lifetime, Access policy, rate limits, plan and D1 location. Statements about these come from the project's own documents.
- Whether the Worker answers on addresses other than the custom domain (SEC-01).
- Whether anyone reads submitted inquiries, and the inquiry console with live data.
- Owner-reported results in `HANDOFF_TASKS.md` section 1.2: two-factor login works live, and the login-log table exists.
- D1 contents, backups, cost and real traffic.
- Screen readers, real phones, and browsers other than Chrome.
- Translation quality of the legal text; only structure was compared.
- Actual rights agreements, company registration and any existing legal advice.

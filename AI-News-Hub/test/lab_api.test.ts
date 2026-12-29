import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import worker from '../src/worker.ts';
import { handleApi } from '../src/worker_api.ts';
import { clearJwksCache } from '../src/worker_auth.ts';
import { KEY_RE, sha256Hex } from '../src/worker_lab.ts';
import { DOC_ROUTES, SANDBOX_ROUTES } from '../src/lab_docs_routes.ts';
import type { ExecutionCtx, WorkerEnv } from '../src/worker_types.ts';
import { D1Emulator } from './d1_emulator.ts';
import { makeTestKey, signTestJwt } from './jwt_helper.ts';
import { SchemaChecker } from './openapi_schema.ts';

const ORIGIN = 'https://ainews.vibequant.cc', SUPABASE_URL = 'https://proj.supabase.co', ISSUER = `${SUPABASE_URL}/auth/v1`, ADMIN_SUB = '1b0e62c2-8a0e-4f5e-9d34-0e5b6b6a9f11';
const root = new URL('../', import.meta.url), read = (p: string) => readFileSync(new URL(p, root), 'utf8');
const migration = readdirSync(new URL('migrations/', root)).filter(f => f.endsWith('.sql')).sort().map(f => read('migrations/' + f)).join('\n');
const openapi = new SchemaChecker(JSON.parse(read('Doc/llm-lab-integration/openapi.json')));
const kstMonth = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 7);

async function setup() {
  clearJwksCache();
  const em = new D1Emulator(); em.db.exec(migration);
  const { privateKey, publicJwk } = await makeTestKey();
  const nowSec = Math.floor(Date.now() / 1000);
  const fetchImpl = (async (input: RequestInfo | URL) => String(input) === `${ISSUER}/.well-known/jwks.json` ? Response.json({ keys: [publicJwk] }) : new Response('not mocked', { status: 500 })) as typeof fetch;
  const env = { DB: em, ASSETS: { async fetch(input: RequestInfo | URL) { const u = new URL(input instanceof Request ? input.url : String(input)); try { return new Response(readFileSync(new URL('public' + u.pathname, root))); } catch { return new Response('nf', { status: 404 }); } } }, ENVIRONMENT: 'production', APP_BASE_URL: ORIGIN, SUPABASE_URL, ADMIN_EMAILS: 'owner@example.test', LOG_IP_HASH_SALT: 'salt' } as unknown as WorkerEnv;
  em.db.prepare("INSERT INTO users(handle,role,cohort,email,supabase_user_id,created_at) VALUES('owner','admin','points','owner@example.test',?,'2026-12-30T00:00:00.000Z')").run(ADMIN_SUB);
  const pending: Promise<unknown>[] = [], ctx = { waitUntil(p: Promise<unknown>) { pending.push(p); } } as ExecutionCtx;
  const token = (aal: 'aal1' | 'aal2') => signTestJwt({ sub: ADMIN_SUB, email: 'owner@example.test', aud: 'authenticated', iss: ISSUER, iat: nowSec, exp: nowSec + 3600, aal }, privateKey);
  const admin = async (path: string, body?: unknown, aal: 'aal1' | 'aal2' | 'none' = 'aal2') => {
    const headers: Record<string, string> = { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(aal === 'none' ? {} : { authorization: `Bearer ${await token(aal)}` }) };
    const res = await handleApi(new Request(ORIGIN + path, { method: body !== undefined ? 'POST' : 'GET', headers, body: body !== undefined ? JSON.stringify(body) : undefined }), env, ctx, { fetchImpl });
    await Promise.all(pending.splice(0));
    return { status: res.status, json: await res.json() as any };
  };
  const lab = async (path: string, o: { method?: string; key?: string | null; body?: unknown; headers?: Record<string, string> } = {}) => {
    const headers: Record<string, string> = { ...(o.body !== undefined ? { 'content-type': 'application/json' } : {}), ...(o.key ? { authorization: `Bearer ${o.key}` } : {}), ...o.headers };
    const res = await worker.fetch(new Request(ORIGIN + path, { method: o.method ?? (o.body !== undefined ? 'POST' : 'GET'), headers, body: o.body !== undefined ? JSON.stringify(o.body) : undefined, redirect: 'manual' }), env, ctx);
    await Promise.all(pending.splice(0));
    const text = await res.text();
    const isJson = (res.headers.get('content-type') ?? '').includes('json');
    return { status: res.status, headers: res.headers, text, json: isJson && text ? JSON.parse(text) : null };
  };
  const issue = async (scopes = ['feed:read', 'usage:read', 'keys:manage'], customer = '예시 LLM', label = '시험') => { const r = await admin('/api/admin/lab/keys', { customer, label, scopes, expires_in_days: 90, environment: 'test' }); assert.equal(r.status, 200, JSON.stringify(r.json)); return r.json as { id: string; secret: string }; };
  return { em, env, admin, lab, issue };
}
const checked = async (lab: Awaited<ReturnType<typeof setup>>['lab'], method: string, template: string, path: string, key: string, status: number, extra: Parameters<Awaited<ReturnType<typeof setup>>['lab']>[1] = {}) => {
  const r = await lab('/api/v1' + path, { method, key, ...extra });
  assert.equal(r.status, status, `${method} ${path}: ${r.text.slice(0, 300)}`);
  assert.match(r.headers.get('x-request-id') ?? '', /^req_[0-9A-HJKMNP-TV-Z]{26}$/);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const schema = openapi.responseSchema(template, method, status);
  if (schema) openapi.assertValid(schema, r.json, `${method} ${path} ${status}`);
  else assert.equal(r.text, '', `${method} ${path}: no body expected`);
  return r;
};

test('Lab 키 발급: 관리자만, test·live 환경만, 비밀값은 한 번만 보이고 해시만 저장된다', async () => {
  const { em, admin, issue } = await setup();
  assert.equal((await admin('/api/admin/lab/keys', undefined, 'none')).status, 401);
  assert.equal((await admin('/api/admin/lab/keys', undefined, 'aal1')).json.error.code, 'MFA_REQUIRED');
  const prod = await admin('/api/admin/lab/keys', { customer: 'A', label: 'x', scopes: ['feed:read'], environment: 'prod' });
  assert.equal(prod.status, 400); assert.match(prod.json.error.message, /test 또는 live/);
  assert.equal((await admin('/api/admin/lab/keys', { customer: 'A', label: 'x', scopes: ['root'] })).status, 400);
  assert.equal((await admin('/api/admin/lab/keys', { customer: 'A', label: 'x', scopes: ['feed:read'], expires_in_days: 400 })).status, 400);
  const k = await issue();
  assert.match(k.secret, KEY_RE); assert.match(k.id, /^key_[A-Za-z0-9]{20}$/); assert.equal(k.environment, 'test'); assert.equal(k.status, 'active'); assert.equal(k.customer.name, '예시 LLM');
  const row = em.db.prepare('SELECT * FROM lab_api_keys WHERE public_id=?').get(k.id) as any;
  assert.equal(row.key_hash, await sha256Hex(k.secret)); assert.equal(row.prefix, k.secret.slice(0, 15));
  const dump = JSON.stringify(em.db.prepare('SELECT * FROM lab_api_keys').all()) + JSON.stringify(em.db.prepare('SELECT * FROM audit_log').all());
  assert.ok(!dump.includes(k.secret), 'the full key must not be stored anywhere');
  const audit = em.db.prepare("SELECT * FROM audit_log WHERE action='lab.key.create'").all() as any[];
  assert.equal(audit.length, 1); assert.equal(audit[0].target, `key:${k.id}`); assert.deepEqual(JSON.parse(audit[0].detail).scopes, ['feed:read', 'usage:read', 'keys:manage']);
  const list = await admin('/api/admin/lab/keys');
  assert.equal(list.json.keys.length, 1); assert.ok(!('secret' in list.json.keys[0])); assert.equal(list.json.keys[0].prefix, k.secret.slice(0, 15)); assert.equal(list.json.customers.length, 1);
  const second = await issue(['feed:read'], '예시 llm', '둘째');
  assert.equal((await admin('/api/admin/lab/keys')).json.customers.length, 1, 'same name (case-insensitive) is the same customer');
  const rev = await admin(`/api/admin/lab/keys/${second.id}/revoke`, {});
  assert.equal(rev.status, 200); assert.equal(rev.json.status, 'revoked');
  assert.equal((await admin(`/api/admin/lab/keys/${second.id}/revoke`, {})).json.error.code, 'ALREADY_REVOKED');
  assert.equal((await admin('/api/admin/lab/keys/key_nope/revoke', {})).status, 404);
  assert.equal(em.db.prepare("SELECT count(*) n FROM audit_log WHERE action='lab.key.revoke'").get()!.n, 1);
});

test('Lab 인증: 없거나 틀리거나 만료·해지된 키는 같은 401, URL의 키는 거절, 권한 없는 범위는 403', async () => {
  const { em, lab, issue, admin } = await setup();
  const good = await issue(), narrow = await issue(['usage:read'], '좁은 고객');
  for (const key of [null, 'anh_test_short', 'anh_test_' + 'x'.repeat(43), good.secret.slice(0, -1) + (good.secret.endsWith('A') ? 'B' : 'A')]) {
    const r = await lab('/api/v1/account', { key });
    assert.equal(r.status, 401, String(key)); assert.equal(r.json.error.code, 'UNAUTHORIZED'); assert.equal(r.headers.get('www-authenticate'), 'Bearer realm="ainews-lab"');
    assert.equal(r.json.error.retryable, false); assert.match(r.json.error.request_id, /^req_/);
  }
  assert.equal((await lab(`/api/v1/account?key=${good.secret}`)).status, 401, 'a key in the URL is rejected even if valid');
  const scope = await lab('/api/v1/search', { key: narrow.secret, body: { query: 'x' } });
  assert.equal(scope.status, 403); assert.equal(scope.json.error.code, 'INSUFFICIENT_SCOPE'); assert.deepEqual(scope.json.error.details, [{ field: 'scope', issue: 'requires feed:read' }]);
  assert.equal((await lab('/api/v1/account', { key: narrow.secret })).status, 200);
  em.db.prepare("UPDATE lab_api_keys SET expires_at='2020-01-01T00:00:00.000Z' WHERE public_id=?").run(narrow.id);
  assert.equal((await lab('/api/v1/account', { key: narrow.secret })).status, 401, 'expired');
  await admin(`/api/admin/lab/keys/${good.id}/revoke`, {});
  assert.equal((await lab('/api/v1/account', { key: good.secret })).status, 401, 'revoked');
  em.db.prepare("UPDATE lab_customers SET status='suspended'").run();
  const fresh = await issue(['feed:read'], '새 고객');
  assert.equal((await lab('/api/v1/account', { key: fresh.secret })).json.error.code, 'INSUFFICIENT_SCOPE', 'scope is checked after the key, suspended customers are refused first');
});

test('Lab 조회: 가상 데이터 응답이 모두 OpenAPI 응답 스키마에 맞고, 정정·충돌·철회·중단이 들어 있다', async () => {
  const { lab, issue } = await setup();
  const { secret: key, id } = await issue();
  const search = await checked(lab, 'POST', '/search', '/search', key, 200, { body: { query: '노바라인 공연 도시', languages: ['ko', 'en'], limit: 5 } });
  assert.equal(search.json.data[0].claim.id, 'clm_501'); assert.equal(search.json.data[0].claim.corrected, true); assert.deepEqual(search.json.data[0].claim.translations.map((t: any) => t.language), ['en']);
  assert.ok(search.json.data.every((h: any) => h.claim.verification_status !== 'disputed'));
  const disputed = await checked(lab, 'POST', '/search', '/search', key, 200, { body: { query: 'Starline 첫 주 판매량', include_disputed: true } });
  assert.ok(disputed.json.data.some((h: any) => h.claim.id === 'clm_504'));
  assert.ok(!(await lab('/api/v1/search', { key, body: { query: 'Starline 첫 주 판매량' } })).json.data.some((h: any) => h.claim.id === 'clm_504'));
  const typed = await checked(lab, 'POST', '/search', '/search', key, 200, { body: { query: 'Starline', entity_types: ['release'] } });
  assert.ok(typed.json.data.length >= 1 && typed.json.data.every((h: any) => h.entity_ids.includes('ent_94')));
  const bad = await checked(lab, 'POST', '/search', '/search', key, 400, { body: { query: '', limit: 0, bogus: 1 } });
  assert.equal(bad.json.error.code, 'INVALID_PARAMETER'); assert.deepEqual(bad.json.error.details.map((d: any) => d.field).sort(), ['bogus', 'limit', 'query']);
  assert.equal((await lab('/api/v1/search', { key, method: 'POST', headers: { 'content-type': 'text/plain' } })).status, 400);
  const ents = await checked(lab, 'GET', '/entities', '/entities?q=' + encodeURIComponent('노바라인'), key, 200);
  assert.deepEqual(ents.json.data.map((e: any) => e.id), ['ent_88', 'ent_91', 'ent_93'], 'the namesake is visible; the merged entity has only an English former name');
  const p1 = await checked(lab, 'GET', '/entities', '/entities?q=' + encodeURIComponent('노바라인') + '&limit=1', key, 200);
  assert.equal(p1.json.has_more, true); assert.ok(p1.json.next_cursor);
  const p2 = await checked(lab, 'GET', '/entities', `/entities?q=${encodeURIComponent('노바라인')}&limit=1&cursor=${encodeURIComponent(p1.json.next_cursor)}`, key, 200);
  assert.equal(p2.json.data[0].id, 'ent_91');
  assert.equal((await lab(`/api/v1/entities?q=other&limit=1&cursor=${encodeURIComponent(p1.json.next_cursor)}`, { key })).json.error.code, 'INVALID_CURSOR', 'cursor is bound to its filter');
  assert.equal((await lab('/api/v1/entities?q=' + encodeURIComponent('노바라인') + '&limit=0', { key })).status, 400);
  assert.equal((await lab('/api/v1/entities?q=' + encodeURIComponent('노바라인') + '&type=film', { key })).status, 400);
  const ent = await checked(lab, 'GET', '/entities/{entity_id}', '/entities/ent_88', key, 200);
  assert.equal(ent.headers.get('etag'), '"ent_88.v3"'); assert.deepEqual(ent.json.disambiguation.not_same_as, ['ent_91']);
  await checked(lab, 'GET', '/entities/{entity_id}', '/entities/ent_88', key, 304, { headers: { 'if-none-match': '"ent_88.v3"' } });
  await checked(lab, 'GET', '/entities/{entity_id}', '/entities/ent_404', key, 404);
  const ec = await checked(lab, 'GET', '/entities/{entity_id}/claims', '/entities/ent_94/claims', key, 200);
  assert.deepEqual(ec.json.data.map((c: any) => c.id), ['clm_507']);
  assert.deepEqual((await lab('/api/v1/entities/ent_94/claims?include_disputed=true', { key })).json.data.map((c: any) => c.id), ['clm_504', 'clm_507']);
  assert.deepEqual((await lab('/api/v1/entities/ent_88/claims?attribute=tour.city_count', { key })).json.data.map((c: any) => c.id), ['clm_501']);
  assert.equal((await lab('/api/v1/entities/ent_88/claims?attribute=Bad.Attr', { key })).status, 400);
  const claim = await checked(lab, 'GET', '/claims/{claim_id}', '/claims/clm_501', key, 200);
  assert.equal(claim.json.correction.previous_text, '노바라인은 12개 도시에서 공연한다.'); assert.equal(claim.headers.get('etag'), '"clm_501.v2"');
  const gone = await checked(lab, 'GET', '/claims/{claim_id}', '/claims/clm_377', key, 410);
  assert.equal(gone.json.tombstone.required_action, 'delete_copies'); assert.equal(gone.json.error.code, 'OBJECT_GONE');
  assert.equal((await checked(lab, 'GET', '/claims/{claim_id}', '/claims/clm_505', key, 410)).json.tombstone.required_action, 'stop_using');
  await checked(lab, 'GET', '/claims/{claim_id}', '/claims/clm_999', key, 404);
  const versions = await checked(lab, 'GET', '/claims/{claim_id}/versions', '/claims/clm_501/versions', key, 200);
  assert.deepEqual(versions.json.data.map((v: any) => v.change_type), ['claim.created', 'claim.corrected']);
  const redacted = await checked(lab, 'GET', '/claims/{claim_id}/versions', '/claims/clm_377/versions', key, 200);
  assert.ok(redacted.json.data.length === 4 && redacted.json.data.every((v: any) => v.text === null), 'a withdrawal redacts every version');
  const art = await checked(lab, 'GET', '/articles/{article_id}', '/articles/art_120', key, 200);
  assert.equal(art.json.claims.length, 3); assert.equal(art.json.corrected, true);
  assert.deepEqual((await lab('/api/v1/articles/art_121', { key })).json.claims.map((c: any) => c.id), ['clm_507'], 'disputed and gone claims stay out of the article');
  await checked(lab, 'GET', '/articles/{article_id}', '/articles/art_999', key, 404);
  const account = await checked(lab, 'GET', '/account', '/account', key, 200);
  assert.equal(account.json.environment, 'test'); assert.equal(account.json.key.id, id); assert.deepEqual(account.json.deliveries, { api: true, mcp: false, webhook: false, snapshot: false });
  const usage = await checked(lab, 'GET', '/usage', `/usage?month=${kstMonth()}`, key, 200);
  assert.equal(usage.json.totals.billable_queries, 0, 'test keys are never billed'); assert.ok(usage.json.totals.unbilled_requests >= 10, String(usage.json.totals.unbilled_requests)); assert.equal(usage.json.days.length, 1);
  assert.equal((await lab('/api/v1/usage', { key })).status, 400); assert.equal((await lab('/api/v1/usage?month=2026-13', { key })).status, 400);
  const keys = await checked(lab, 'GET', '/keys', '/keys', key, 200);
  assert.equal(keys.json.data.length, 1); assert.ok(keys.json.data[0].last_used_at);
  const other = await issue(['feed:read'], '예시 LLM', '다른 키');
  assert.equal((await lab('/api/v1/keys', { key })).json.data.length, 2);
  await checked(lab, 'DELETE', '/keys/{key_id}', `/keys/${other.id}`, key, 204, { method: 'DELETE' });
  assert.equal((await lab('/api/v1/account', { key: other.secret })).status, 401, 'revoked through the API');
  await checked(lab, 'DELETE', '/keys/{key_id}', '/keys/key_unknown', key, 404, { method: 'DELETE' });
  const foreign = await issue(['keys:manage'], '남의 고객');
  assert.equal((await lab(`/api/v1/keys/${id}`, { key: foreign.secret, method: 'DELETE' })).status, 404, 'another customer cannot see or revoke the key');
  assert.equal((await lab('/api/v1/changes?after=0', { key })).json.error.code, 'NOT_FOUND');
  assert.equal((await lab('/api/v1/keys/' + id + '/rotate', { key, body: { overlap_seconds: 0 } })).status, 400, 'rotation needs an Idempotency-Key');
  const legacy = await lab('/api/v1/claims');
  assert.equal(legacy.status, 200); assert.ok(Array.isArray(legacy.json)); assert.equal(legacy.headers.get('deprecation'), 'true');
});

test('Lab 모의 시험 페이지, robots, sitemap, llms.txt, 초안 문구 제거', async () => {
  const { lab } = await setup();
  for (const [path, { type }] of Object.entries(SANDBOX_ROUTES)) { const r = await lab(path); assert.equal(r.status, 200, path); assert.equal(r.headers.get('content-type'), `${type}; charset=utf-8`); }
  const page = (await lab('/LLMLab/sandbox')).text;
  assert.match(page, /<script type="module" src="\/lab-sandbox\.js">/); assert.doesNotMatch(page, /\sstyle=|onclick=/); assert.match(page, /rel="canonical" href="https:\/\/ainews\.vibequant\.cc\/LLMLab\/sandbox"/);
  assert.equal((await lab('/llmlab/sandbox/en')).headers.get('location'), '/LLMLab/sandbox/en');
  const js = read('public/lab-sandbox.js');
  for (const l of ['ko', 'en', 'zh']) assert.ok(js.includes(`\n  ${l}: {`), l);
  const mustHave = ['title', 'lead', 'key-title', 'key-bad', 'resp-line', 'need-key', 'next-3', 'badkey'];
  for (const l of ['ko', 'en', 'zh']) { const block = js.slice(js.indexOf(`\n  ${l}: {`), js.indexOf('\n  },', js.indexOf(`\n  ${l}: {`))); for (const k of mustHave) assert.ok(block.includes(`'${k}'`) || block.includes(`${k}:`) || block.includes(` ${k}: `), `${l} lacks ${k}`); }
  const robots = await lab('/robots.txt'); assert.equal(robots.status, 200); assert.match(robots.text, /Disallow: \/p\/admin/); assert.match(robots.text, /Sitemap: https:\/\/ainews\.vibequant\.cc\/sitemap\.xml/);
  const sitemap = await lab('/sitemap.xml'); assert.equal(sitemap.status, 200); assert.equal(sitemap.headers.get('content-type'), 'application/xml; charset=utf-8');
  for (const [path, { type }] of Object.entries(DOC_ROUTES)) if (type === 'text/html' && !path.endsWith('/')) assert.ok(sitemap.text.includes(`<loc>${ORIGIN}${path}</loc>`), `sitemap lacks ${path}`);
  for (const p of ['/', '/LLMLab', '/LLMLab/sandbox', '/LLMLab/sandbox/en', '/privacy/zh', '/terms/en']) assert.ok(sitemap.text.includes(`<loc>${ORIGIN}${p}</loc>`), p);
  for (const [, loc] of sitemap.text.matchAll(/<loc>https:\/\/ainews\.vibequant\.cc([^<]*)<\/loc>/g)) assert.equal((await lab(loc)).status, 200, loc);
  assert.doesNotMatch(sitemap.text, /\/p\/admin|\/login|\/news/);
  const llms = (await lab('/LLMLab/docs/llms.txt')).text;
  for (const s of ['anh_test_', '/LLMLab/sandbox', 'POST /api/v1/search', 'clm_377', 'x-implementation-status', 'never billed']) assert.ok(llms.includes(s), `llms.txt lacks ${s}`);
  assert.doesNotMatch(llms, /not available yet|NOT IMPLEMENTED/);
  const publicText = ['partners.js', 'partners.html', 'teaser.html', 'teaser-i18n.js', 'lab-sandbox.js', 'lab-sandbox.html', 'lab-docs/ko/overview.html', 'lab-docs/en/api.html', 'lab-docs/zh/mcp.html'].map(f => read('public/' + f)).join('\n');
  assert.doesNotMatch(publicText, /초안이며 기능은 아직 제공하지 않습니다|아직 제공하지 않음|not available yet|尚未提供\b|Draft · |\(초안\)|\(draft\)|（草案）/);
  const docs = (await lab('/LLMLab/docs/api/en')).text;
  assert.match(docs, /href="\/LLMLab\/sandbox\/en"/); assert.match(docs, /<meta property="og:title"/); assert.match(docs, /"@type":"TechArticle"/);
  for (const f of ['partners.html', 'teaser.html']) { const h = read('public/' + f); assert.match(h, /rel="canonical"/); assert.match(h, /application\/ld\+json/); }
});

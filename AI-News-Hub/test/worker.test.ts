import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.ts';
import { clearJwksCache } from '../src/worker_auth.ts';
import type { WorkerEnv } from '../src/worker_types.ts';
import { D1Emulator } from './d1_emulator.ts';
import { makeTestKey, signTestJwt } from './jwt_helper.ts';

const ORIGIN = 'https://ainews.vibequant.cc';
const SUPABASE_URL = 'https://proj.supabase.co';
const ISSUER = `${SUPABASE_URL}/auth/v1`;
const ADMIN_SUB = '1b0e62c2-8a0e-4f5e-9d34-0e5b6b6a9f11';
const FAN_SUB = '2c1f73d3-9b1f-4a6f-8e45-1f6c7c7b0a22';
const SUSP_SUB = '3d2a84e4-ac20-4b70-9f56-2a7d8d8c1b33';
const migration = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
const pub = new URL('../public/', import.meta.url);

async function setup() {
  clearJwksCache();
  const em = new D1Emulator();
  em.db.exec(migration);
  const { privateKey, publicJwk } = await makeTestKey();
  const nowSec = Math.floor(Date.now() / 1000);
  const logs: any[] = [], tokenCalls: any[] = [], logoutCalls: string[] = [];
  const makeAccess = async (sub: string, email: string) => signTestJwt({ sub, email, aud: 'authenticated', iss: ISSUER, iat: nowSec, exp: nowSec + 3600 }, privateKey);
  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const u = String(input), method = init?.method ?? 'GET';
    if (u.startsWith(`${SUPABASE_URL}/auth/v1/token`)) {
      const grant = new URL(u).searchParams.get('grant_type'), body = JSON.parse(String(init?.body ?? '{}'));
      tokenCalls.push({ grant, body, method });
      if (grant === 'password') {
        if (body.password !== 'good-password') return Response.json({ error_description: 'Invalid login credentials' }, { status: 400 });
        const email = String(body.email).toLowerCase();
        const sub = email === 'owner@example.test' ? ADMIN_SUB : email === 'fan@example.test' ? FAN_SUB : email === 'suspended@example.test' ? SUSP_SUB : '4e3b95f5-bd31-4c81-a067-3b8e9e9d2c44';
        return Response.json({ access_token: await makeAccess(sub, email), refresh_token: 'refresh-1', expires_in: 3600, token_type: 'bearer', user: { id: sub, email } });
      }
      if (grant === 'refresh_token') {
        if (body.refresh_token !== 'refresh-1') return Response.json({ error_description: 'Invalid refresh token' }, { status: 400 });
        return Response.json({ access_token: await makeAccess(ADMIN_SUB, 'owner@example.test'), refresh_token: 'refresh-2', expires_in: 3600, token_type: 'bearer' });
      }
    }
    if (u === `${ISSUER}/.well-known/jwks.json`) return Response.json({ keys: [publicJwk] });
    if (u === `${SUPABASE_URL}/rest/v1/login_logs`) { logs.push({ headers: new Headers(init?.headers), body: JSON.parse(String(init?.body ?? '{}')) }); return new Response(null, { status: 201 }); }
    if (u.startsWith(`${SUPABASE_URL}/auth/v1/logout`)) { logoutCalls.push(new Headers(init?.headers).get('authorization') ?? ''); return new Response(null, { status: 204 }); }
    return new Response('not mocked: ' + u, { status: 500 });
  }) as typeof fetch;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mockFetch;
  const env: WorkerEnv = {
    DB: em, ASSETS: { async fetch(input: RequestInfo | URL) { const u = new URL(input instanceof Request ? input.url : String(input)), file = u.pathname.slice(1); try { return new Response(readFileSync(new URL(file, pub))); } catch { return new Response('nf', { status: 404 }); } } },
    ENVIRONMENT: 'production', APP_BASE_URL: ORIGIN, DEV_LOGIN: '0', EMAIL_LOGIN: '0', LOG_RETENTION_DAYS: '90',
    SUPABASE_URL, SUPABASE_ANON_KEY: 'anon-key', SUPABASE_SERVICE_ROLE_KEY: 'service-key', LOG_IP_HASH_SALT: 'unit-test-salt', ADMIN_EMAILS: 'owner@example.test',
  };
  const pending: Promise<unknown>[] = [];
  const ctx = { waitUntil(p: Promise<unknown>) { pending.push(p); } };
  const call = async (path: string, init: RequestInit = {}) => {
    const res = await worker.fetch(new Request(ORIGIN + path, init), env, ctx);
    await Promise.all(pending.splice(0));
    return res;
  };
  const api = async (path: string, opts: { method?: string; token?: string; body?: unknown; headers?: Record<string, string> } = {}) => {
    const headers: Record<string, string> = { ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}), ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}), ...opts.headers };
    return call(path, { method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'), headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined });
  };
  return { em, env, logs, tokenCalls, logoutCalls, call, api, makeAccess, restore: () => { globalThis.fetch = originalFetch; } };
}

function seedPublicContent(em: D1Emulator) {
  const ts = '2026-12-29T00:00:00.000Z';
  const run = (sql: string, ...p: unknown[]) => em.db.prepare(sql).run(...p as any[]);
  run("INSERT INTO users(id,handle,role,status,cohort,email,created_at) VALUES(1,'mia','contributor','active','points','mia@example.test',?)", ts);
  run("INSERT INTO sources(id,name,home_url,rights_confirmed,allow_search,allow_display,allow_training,related_party,created_at) VALUES(1,'예시통신','https://news.example.com',1,1,1,0,0,?)", ts);
  run("INSERT INTO articles(id,source_id,source_url,title,lang,topic,artist,source_published_at,generated_at,model,status,version,created_at) VALUES(1,1,'https://news.example.com/1','노바라인 투어','ko','K-POP','노바라인','2026-12-26T01:00:00Z',?,'mock','published',1,?)", ts, ts);
  run("INSERT INTO claims(id,article_id,seq,text,version,status,checked_at) VALUES(1,1,1,'노바라인은 14개 도시에서 공연한다.',2,'corrected',?)", ts);
  run("INSERT INTO claims(id,article_id,seq,text,version,status,checked_at) VALUES(2,1,2,'확인되지 않은 문장',1,'unverified',NULL)");
  run("INSERT INTO suggestions(id,article_id,claim_id,base_version,author_id,type,severity,old_text,proposed_text,norm_text,rationale,status,kst_day,created_at,decided_at) VALUES(1,1,1,1,1,'number','critical','노바라인은 12개 도시에서 공연한다.','노바라인은 14개 도시에서 공연한다.','norm','공식 공지','approved','2026-12-29',?,?)", ts, ts);
  run("INSERT INTO evidence(suggestion_id,url,host,grade,note,created_at) VALUES(1,'https://official.example.com/tour','official.example.com','A','공식 발표',?)", ts);
  run("INSERT INTO article_versions(article_id,version,claims_json,reason,suggestion_id,claim_id,old_text,new_text,actor_id,created_at) VALUES(1,2,'[]','공식 공지 확인',1,1,'노바라인은 12개 도시에서 공연한다.','노바라인은 14개 도시에서 공연한다.',1,?)", ts);
  run("INSERT INTO articles(id,source_id,source_url,title,lang,topic,artist,source_published_at,generated_at,model,status,version,created_at) VALUES(2,1,'https://news.example.com/2','초안 기사','ko','K-POP','','2026-12-26T01:00:00Z',?,'mock','draft',0,?)", ts, ts);
}

test('Worker 라우팅: teaser, /LLMLab, /p/admin, /news, redirects, health, headers', async () => {
  const s = await setup();
  try {
    const root = await s.call('/');
    assert.equal(root.status, 200); const rootHtml = await root.text();
    assert.match(rootHtml, /AI News Hub/); assert.match(rootHtml, /LLM Lab Page/);
    assert.match(root.headers.get('content-security-policy') ?? '', /default-src 'self'/);
    assert.equal(root.headers.get('cache-control'), 'no-store');
    const lab = await s.call('/LLMLab'); assert.equal(lab.status, 200); assert.match(await lab.text(), /partners\.js/);
    const terms = await s.call('/terms'); assert.equal(terms.status, 200); const termsHtml = await terms.text();
    assert.match(termsHtml, /서울중앙지방법원/); assert.match(termsHtml, /10,000,000달러/); assert.match(termsHtml, /50배/);
    const termsEn = await s.call('/terms/en'); assert.equal(termsEn.status, 200); assert.match(await termsEn.text(), /Seoul Central District Court/);
    const termsZh = await s.call('/terms/zh'); assert.equal(termsZh.status, 200); assert.match(await termsZh.text(), /首尔中央地方法院/);
    for (const l of ['ko', 'en', 'zh']) assert.match(rootHtml, new RegExp(`data-lang="${l}"`));
    for (const f of ['/flag-kr.svg', '/flag-us.svg', '/flag-cn.svg']) { const r = await s.call(f); assert.equal(r.status, 200); assert.match(r.headers.get('content-type') ?? '', /image\/svg\+xml/); }
    for (const f of ['/teaser.js', '/teaser-i18n.js', '/motion.js', '/terms.css']) assert.equal((await s.call(f)).status, 200);
    assert.doesNotMatch(rootHtml + termsHtml, /\sstyle=|<script>/);
    const redir = await s.call('/partners?x=1'); assert.equal(redir.status, 308); assert.equal(redir.headers.get('location'), '/LLMLab?x=1');
    const lower = await s.call('/llmlab'); assert.equal(lower.status, 308); assert.equal(lower.headers.get('location'), '/LLMLab');
    const admin = await s.call('/p/admin'); assert.equal(admin.status, 200); assert.equal(admin.headers.get('x-robots-tag'), 'noindex, nofollow'); assert.match(await admin.text(), /app\.js/);
    const news = await s.call('/news'); assert.equal(news.status, 200); assert.match(await news.text(), /app\.js/);
    const login = await s.call('/login'); assert.equal(login.status, 200); assert.equal(login.headers.get('x-robots-tag'), 'noindex, nofollow');
    const health = await s.api('/api/health'); assert.equal(health.status, 200); assert.deepEqual(await health.json(), { ok: true, env: 'production' });
    assert.equal((await s.call('/nope')).status, 404);
    const badMethod = await s.call('/', { method: 'POST' }); assert.equal(badMethod.status, 405);
    const js = await s.call('/app.js'); assert.equal(js.status, 200); assert.match(js.headers.get('content-type') ?? '', /text\/javascript/);
    const missingApi = await s.api('/api/unknown'); assert.equal(missingApi.status, 501); assert.equal((await missingApi.json()).error.code, 'NOT_IMPLEMENTED');
  } finally { s.restore(); s.em.close(); }
});

test('Worker 공개 데이터·문의 API: D1 읽기, 문의 저장, 권한', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const claims = await s.api('/api/v1/claims'); assert.equal(claims.status, 200);
    const cl = await claims.json() as any[];
    assert.equal(cl.length, 1); assert.equal(cl[0].claim_id, 1); assert.equal(cl[0].status, 'corrected'); assert.equal(cl[0].value, '노바라인은 14개 도시에서 공연한다.');
    assert.equal(cl[0].language, 'ko'); assert.equal(cl[0].sources.length, 2); assert.equal(cl[0].correction_history.length, 1); assert.equal(cl[0].license.training, false);
    const arts = await s.api('/api/articles'); assert.equal(arts.status, 200); const al = await arts.json() as any[];
    assert.equal(al.length, 1); assert.equal(al[0].id, 1);
    const art = await s.api('/api/articles/1'); assert.equal(art.status, 200); const aj = await art.json() as any;
    assert.equal(aj.claims.length, 2); assert.equal(aj.history.length, 1);
    assert.equal((await s.api('/api/articles/2')).status, 404);
    assert.equal((await s.api('/api/types')).status, 200);
    const body = { company: 'Acme LLM', name: 'Lee', email: 'Lee@Acme.example', lang: 'zh', product: 'news_grounding', message: 'We want the 8-week pilot.' };
    const inq = await s.api('/api/partners/inquiries', { body }); assert.equal(inq.status, 200); const ij = await inq.json() as any; assert.ok(ij.id > 0);
    const row = s.em.db.prepare('SELECT * FROM partner_inquiries WHERE id=?').get(ij.id) as any; assert.equal(row.company, 'Acme LLM'); assert.equal(row.email, 'lee@acme.example');
    const audit = s.em.db.prepare("SELECT * FROM audit_log WHERE action='partner.inquiry'").get() as any; assert.ok(audit && audit.hash.length === 64);
    assert.equal((await s.api('/api/partners/inquiries', { body: { ...body, email: 'bad' } })).status, 400);
    assert.equal((await s.api('/api/partners/inquiries', { body: { ...body, product: 'unknown' } })).status, 400);
    assert.equal((await s.call('/api/partners/inquiries', { method: 'POST', body: '{}', headers: { 'content-type': 'text/plain' } })).status, 415);
    assert.equal((await s.api('/api/admin/inquiries')).status, 401);
  } finally { s.restore(); s.em.close(); }
});

test('Worker Supabase 인증: 로그인, 감사 로그 해시, 역할 매핑, 보호 API, refresh, logout', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const ipHeaders = { 'cf-connecting-ip': '203.0.113.10', 'user-agent': 'WorkerTest/1.0' };
    const badLogin = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'wrong-password' }, headers: ipHeaders });
    assert.equal(badLogin.status, 401); assert.equal((await badLogin.json()).error.code, 'LOGIN_FAILED');
    assert.equal(s.logs.length, 1); assert.equal(s.logs[0].body.event, 'login_failed');
    assert.ok(s.logs[0].body.email_hash && !JSON.stringify(s.logs[0].body).includes('owner@example.test'));
    assert.ok(!JSON.stringify(s.logs[0].body).includes('wrong-password'));
    const ownerLogin = await s.api('/api/auth/login', { body: { email: 'OWNER@example.test', password: 'good-password' }, headers: ipHeaders });
    assert.equal(ownerLogin.status, 200); const ol = await ownerLogin.json() as any;
    assert.ok(ol.token); assert.equal(ol.user.role, 'admin'); assert.equal(ol.user.email, 'owner@example.test');
    assert.equal(s.logs.length, 2); assert.equal(s.logs[1].body.event, 'login_success'); assert.equal(s.logs[1].body.user_id, ADMIN_SUB);
    assert.ok(!JSON.stringify(s.logs[1].body).includes('good-password')); assert.ok(!JSON.stringify(s.logs[1].body).includes(ol.token));
    const ownerRow = s.em.db.prepare('SELECT * FROM users WHERE supabase_user_id=?').get(ADMIN_SUB) as any;
    assert.equal(ownerRow.role, 'admin'); assert.equal(ownerRow.email, 'owner@example.test');
    const me = await s.api('/api/me', { token: ol.token }); assert.equal(me.status, 200); const mj = await me.json() as any;
    assert.equal(mj.role, 'admin'); assert.equal(mj.badges.length, 4); assert.equal(mj.points.confirmed, 0);
    const inq = await s.api('/api/admin/inquiries', { token: ol.token }); assert.equal(inq.status, 200); assert.ok(Array.isArray(await inq.json()));
    const notBuilt = await s.api('/api/admin/dashboard', { token: ol.token }); assert.equal(notBuilt.status, 501); assert.equal((await notBuilt.json()).error.code, 'NOT_IMPLEMENTED');
    const fanLogin = await s.api('/api/auth/login', { body: { email: 'fan@example.test', password: 'good-password' }, headers: ipHeaders });
    assert.equal(fanLogin.status, 200); const fl = await fanLogin.json() as any; assert.equal(fl.user.role, 'contributor');
    assert.equal((await s.api('/api/admin/inquiries', { token: fl.token })).status, 403);
    const refresh = await s.api('/api/auth/refresh', { body: { refresh_token: 'refresh-1' } });
    assert.equal(refresh.status, 200); const rj = await refresh.json() as any; assert.ok(rj.token); assert.equal(rj.refresh_token, 'refresh-2');
    const refreshFail = await s.api('/api/auth/refresh', { body: { refresh_token: 'bad' } }); assert.equal(refreshFail.status, 401);
    await new Promise(r => setTimeout(r, 5));
    assert.ok(s.logs.some(l => l.body.event === 'refresh_failed' && l.body.reason === 'invalid_refresh'));
    const logout = await s.api('/api/auth/logout', { method: 'POST', token: ol.token, body: {}, headers: ipHeaders }); assert.equal(logout.status, 200);
    assert.equal(s.logoutCalls.length, 1); assert.match(s.logoutCalls[0], /^Bearer /);
    await new Promise(r => setTimeout(r, 5));
    assert.ok(s.logs.some(l => l.body.event === 'logout' && l.body.user_id === ADMIN_SUB));
    s.em.db.prepare("INSERT INTO users(handle,role,cohort,email,supabase_user_id,status,created_at) VALUES('suspended','contributor','points','suspended@example.test',?,'suspended',?)").run(SUSP_SUB, '2026-12-29T00:00:00.000Z');
    const sus = await s.api('/api/auth/login', { body: { email: 'suspended@example.test', password: 'good-password' }, headers: ipHeaders });
    assert.equal(sus.status, 403); assert.equal((await sus.json()).error.code, 'SUSPENDED');
    assert.equal((await s.api('/api/auth/login', { body: { email: 'bad-email', password: 'x' } })).status, 400);
    assert.equal((await s.api('/api/auth/logout', { method: 'POST', body: {} })).status, 401);
  } finally { s.restore(); s.em.close(); }
});

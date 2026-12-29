import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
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
const REV_SUB = '5f4ca606-ce42-4d92-b178-4c9f0f0e3d55';
const OTHER_SUB = '6a5db717-df53-4e03-9a89-5d0a1f1f4e66';
const migration = readdirSync(new URL('../migrations/', import.meta.url)).filter(f => f.endsWith('.sql')).sort().map(f => readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8')).join('\n');
const pub = new URL('../public/', import.meta.url);

async function setup() {
  clearJwksCache();
  const em = new D1Emulator();
  em.db.exec(migration);
  const { privateKey, publicJwk } = await makeTestKey();
  const nowSec = Math.floor(Date.now() / 1000);
  const logs: any[] = [], tokenCalls: any[] = [], logoutCalls: string[] = [], logoutReqs: Headers[] = [], mfaCalls: any[] = [];
  const mfaState = { factors: [{ id: 'factor-1', friendly_name: 'Authenticator', factor_type: 'totp', status: 'verified', created_at: '2026-12-29T00:00:00Z' }] as any[], nextFactor: 2, userOverride: undefined as any, userFactory: undefined as any, verifyMode: 'ok' };
  const makeAccess = async (sub: string, email: string, aal: 'aal1' | 'aal2' = 'aal1') => signTestJwt({ sub, email, aud: 'authenticated', iss: ISSUER, iat: nowSec, exp: nowSec + 3600, aal, amr: [{ method: aal === 'aal2' ? 'totp' : 'password', timestamp: nowSec }] }, privateKey);
  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const u = String(input), method = init?.method ?? 'GET';
    if (u.startsWith(`${SUPABASE_URL}/auth/v1/token`)) {
      const grant = new URL(u).searchParams.get('grant_type'), body = JSON.parse(String(init?.body ?? '{}'));
      tokenCalls.push({ grant, body, method, headers: new Headers(init?.headers) });
      if (grant === 'password') {
        if (body.password !== 'good-password') return Response.json({ error_description: 'Invalid login credentials' }, { status: 400 });
        const email = String(body.email).toLowerCase();
        const sub = email === 'owner@example.test' ? ADMIN_SUB : email === 'fan@example.test' ? FAN_SUB : email === 'suspended@example.test' ? SUSP_SUB : email === 'rev@example.test' ? REV_SUB : '4e3b95f5-bd31-4c81-a067-3b8e9e9d2c44';
        return Response.json({ access_token: await makeAccess(sub, email, 'aal1'), refresh_token: 'refresh-1', expires_in: 3600, token_type: 'bearer', user: { id: sub, email } });
      }
      if (grant === 'refresh_token') {
        if (body.refresh_token !== 'refresh-1') return Response.json({ error_description: 'Invalid refresh token' }, { status: 400 });
        return Response.json({ access_token: await makeAccess(ADMIN_SUB, 'owner@example.test', 'aal2'), refresh_token: 'refresh-2', expires_in: 3600, token_type: 'bearer' });
      }
    }
    if (u === `${ISSUER}/.well-known/jwks.json`) return Response.json({ keys: [publicJwk] });
    if (u === `${SUPABASE_URL}/rest/v1/login_logs`) { logs.push({ headers: new Headers(init?.headers), body: JSON.parse(String(init?.body ?? '{}')) }); return new Response(null, { status: 201 }); }
    if (u.startsWith(`${SUPABASE_URL}/auth/v1/logout`)) { const h = new Headers(init?.headers); logoutCalls.push(h.get('authorization') ?? ''); logoutReqs.push(h); return new Response(null, { status: 204 }); }
    if (u === `${SUPABASE_URL}/auth/v1/user` && method === 'GET') {
      const headers = new Headers(init?.headers); mfaCalls.push({ user: true, headers });
      if (mfaState.userFactory) return mfaState.userFactory();
      if (mfaState.userOverride !== undefined) return Response.json(mfaState.userOverride);
      return Response.json({ id: ADMIN_SUB, email: 'owner@example.test', factors: mfaState.factors });
    }
    if (u === `${SUPABASE_URL}/auth/v1/factors`) {
      const headers = new Headers(init?.headers);
      mfaCalls.push({ method, body: init?.body ? JSON.parse(String(init.body)) : null, headers });
      if (method === 'POST') {
        const id = `factor-${mfaState.nextFactor++}`;
        const created = { id, friendly_name: 'AI News Hub Admin', factor_type: 'totp', status: 'unverified', created_at: '2026-12-29T00:00:00Z' };
        mfaState.factors.push(created);
        return Response.json({ id, type: 'totp', friendly_name: created.friendly_name, totp: { secret: 'TESTSECRET', qr_code: 'data:image/svg+xml;utf8,<svg></svg>', uri: 'otpauth://totp/test' } });
      }
      return Response.json({ error: 'method not allowed' }, { status: 405 });
    }
    let fm: RegExpExecArray | null;
    if ((fm = /^https:\/\/proj\.supabase\.co\/auth\/v1\/factors\/([^/]+)\/(challenge|verify)$/.exec(u)) && method === 'POST') {
      const fid = fm[1], action = fm[2];
      const headers = new Headers(init?.headers);
      if (action === 'challenge') { mfaCalls.push({ challenge: fid, headers }); return Response.json({ id: `challenge-${fid}` }); }
      const body = JSON.parse(String(init?.body ?? '{}')); mfaCalls.push({ verify: fid, body, headers });
      if (body.code !== '123456') return Response.json({ error_description: 'Invalid TOTP code' }, { status: 400 });
      const factor = mfaState.factors.find(f => f.id === fid);
      if (factor) factor.status = 'verified';
      let access: string;
      if (mfaState.verifyMode === 'wrong_sub') access = await makeAccess(OTHER_SUB, 'other@example.test', 'aal2');
      else if (mfaState.verifyMode === 'aal1') access = await makeAccess(ADMIN_SUB, 'owner@example.test', 'aal1');
      else if (mfaState.verifyMode === 'bad_sig') { access = await makeAccess(ADMIN_SUB, 'owner@example.test', 'aal2'); access = access.slice(0, -4) + 'AAAA'; }
      else access = await makeAccess(ADMIN_SUB, 'owner@example.test', 'aal2');
      return Response.json({ access_token: access, refresh_token: 'refresh-mfa', expires_in: 3600, token_type: 'bearer' });
    }
    if ((fm = /^https:\/\/proj\.supabase\.co\/auth\/v1\/factors\/([^/]+)$/.exec(u)) && method === 'DELETE') {
      const idx = mfaState.factors.findIndex(f => f.id === fm![1]);
      if (idx >= 0) mfaState.factors.splice(idx, 1);
      mfaCalls.push({ delete: fm[1], headers: new Headers(init?.headers) });
      return new Response(null, { status: 204 });
    }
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
  return { em, env, logs, tokenCalls, logoutCalls, logoutReqs, mfaCalls, mfaState, call, api, makeAccess, restore: () => { globalThis.fetch = originalFetch; } };
}

function seedPublicContent(em: D1Emulator) {
  const ts = '2026-12-29T00:00:00.000Z';
  const run = (sql: string, ...p: unknown[]) => em.db.prepare(sql).run(...p as any[]);
  run("INSERT INTO users(id,handle,role,status,cohort,email,created_at) VALUES(1,'mia','contributor','active','points','mia@example.test',?)", ts);
  run("INSERT INTO sources(id,name,home_url,rights_confirmed,allow_search,allow_display,allow_training,related_party,created_at) VALUES(1,'예시통신','https://news.example.com',1,1,1,0,0,?)", ts);
  run("INSERT INTO articles(id,source_id,source_url,title,lang,topic,artist,source_published_at,generated_at,model,status,version,created_at) VALUES(1,1,'https://news.example.com/1','노바라인 투어','ko','K-POP','노바라인','2026-12-26T01:00:00Z',?,'mock','published',2,?)", ts, ts);
  run("INSERT INTO claims(id,article_id,seq,text,version,status,checked_at) VALUES(1,1,1,'노바라인은 14개 도시에서 공연한다.',2,'corrected',?)", ts);
  run("INSERT INTO claims(id,article_id,seq,text,version,status,checked_at) VALUES(2,1,2,'확인되지 않은 문장',1,'unverified',NULL)");
  run("INSERT INTO suggestions(id,article_id,claim_id,base_version,author_id,type,severity,old_text,proposed_text,norm_text,rationale,status,kst_day,created_at,decided_at) VALUES(1,1,1,1,1,'number','critical','노바라인은 12개 도시에서 공연한다.','노바라인은 14개 도시에서 공연한다.','norm','공식 공지','approved','2026-12-29',?,?)", ts, ts);
  run("INSERT INTO evidence(suggestion_id,url,host,grade,note,created_at) VALUES(1,'https://official.example.com/tour','official.example.com','A','공식 발표',?)", ts);
  run("INSERT INTO article_versions(article_id,version,claims_json,reason,suggestion_id,claim_id,old_text,new_text,actor_id,created_at) VALUES(1,2,'[]','공식 공지 확인',1,1,'노바라인은 12개 도시에서 공연한다.','노바라인은 14개 도시에서 공연한다.',1,?)", ts);
  run("INSERT INTO articles(id,source_id,source_url,title,lang,topic,artist,source_published_at,generated_at,model,status,version,created_at) VALUES(2,1,'https://news.example.com/2','초안 기사','ko','K-POP','','2026-12-26T01:00:00Z',?,'mock','draft',0,?)", ts, ts);
}

async function loginTokens(s: Awaited<ReturnType<typeof setup>>) {
  const headers = { 'cf-connecting-ip': '203.0.113.20', 'user-agent': 'DomainTest/1.0' };
  const fanLogin = await s.api('/api/auth/login', { body: { email: 'fan@example.test', password: 'good-password' }, headers });
  const fl = await fanLogin.json() as any;
  const revLogin = await s.api('/api/auth/login', { body: { email: 'rev@example.test', password: 'good-password' }, headers });
  const rl = await revLogin.json() as any;
  s.em.db.prepare("UPDATE users SET role='reviewer' WHERE email='rev@example.test'").run();
  const ownerLogin = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' }, headers });
  const ol = await ownerLogin.json() as any;
  const verify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: ol.token, body: { code: '123456' } });
  const al = await verify.json() as any;
  if (!fl.token || !rl.token || !al.token) throw new Error('login helper failed');
  return { fanToken: fl.token as string, reviewerToken: rl.token as string, adminToken: al.token as string, fanUser: fl.user, adminUser: al.user };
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
    for (const [p, word] of [['/privacy', '개인정보 처리방침'], ['/privacy/en', 'Privacy Policy'], ['/privacy/zh', '隐私政策']]) {
      const r = await s.call(p); assert.equal(r.status, 200); const html = await r.text();
      assert.match(html, new RegExp(`<h1>${word}</h1>`)); assert.match(html, /ceo@betalabs\.kr/); assert.equal((html.match(/<section id="p\d+">/g) ?? []).length, 12); assert.doesNotMatch(html, /\sstyle=|<script/);
    }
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
    const missingApi = await s.api('/api/unknown'); assert.equal(missingApi.status, 404); assert.equal((await missingApi.json()).error.code, 'NOT_FOUND');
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

test('Worker Supabase 인증과 관리자 MFA: 로그인, 로그, 역할, 강제 AAL2, refresh, logout', async () => {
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
    assert.ok(ol.token); assert.equal(ol.mfa_required, true); assert.equal(ol.mfa_enrolled, true); assert.deepEqual(ol.mfa_factors, [{ id: 'factor-1', friendly_name: 'Authenticator' }]); assert.equal(ol.user.role, 'admin'); assert.equal(ol.user.email, 'owner@example.test');
    assert.equal(s.logs.length, 2); assert.equal(s.logs[1].body.event, 'login_failed'); assert.equal(s.logs[1].body.reason, 'mfa_required'); assert.equal(s.logs[1].body.user_id, ADMIN_SUB);
    assert.ok(!JSON.stringify(s.logs[1].body).includes('good-password')); assert.ok(!JSON.stringify(s.logs[1].body).includes(ol.token));
    const ownerRow = s.em.db.prepare('SELECT * FROM users WHERE supabase_user_id=?').get(ADMIN_SUB) as any;
    assert.equal(ownerRow.role, 'admin'); assert.equal(ownerRow.email, 'owner@example.test');
    const weakMe = await s.api('/api/me', { token: ol.token }); assert.equal(weakMe.status, 403); assert.equal((await weakMe.json()).error.code, 'MFA_REQUIRED');
    assert.equal((await s.api('/api/admin/inquiries', { token: ol.token })).status, 403);
    const factors = await s.api('/api/auth/mfa/factors', { token: ol.token }); assert.equal(factors.status, 403); assert.equal((await factors.json()).error.code, 'MFA_MANAGEMENT_REQUIRES_AAL2');
    const enroll = await s.api('/api/auth/mfa/enroll', { method: 'POST', token: ol.token, body: {} }); assert.equal(enroll.status, 403); assert.equal((await enroll.json()).error.code, 'MFA_MANAGEMENT_REQUIRES_AAL2');
    assert.equal((await s.api('/api/auth/mfa/factors/factor-1', { method: 'DELETE', token: ol.token })).status, 403);
    s.mfaState.factors.push({ id: 'factor-9', friendly_name: 'Attacker factor', factor_type: 'totp', status: 'unverified' });
    const unverifiedVerify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: ol.token, body: { factor_id: 'factor-9', code: '123456' } });
    assert.equal(unverifiedVerify.status, 403); assert.equal((await unverifiedVerify.json()).error.code, 'MFA_MANAGEMENT_REQUIRES_AAL2');
    s.mfaState.factors = s.mfaState.factors.filter(f => f.id !== 'factor-9');
    const wrongCode = await s.api('/api/auth/mfa/verify', { method: 'POST', token: ol.token, body: { code: '000000' } });
    assert.equal(wrongCode.status, 401); assert.equal((await wrongCode.json()).error.code, 'MFA_INVALID');
    await new Promise(r => setTimeout(r, 5));
    assert.ok(s.logs.some(l => l.body.event === 'login_failed' && l.body.reason === 'mfa_invalid'));
    const verify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: ol.token, body: { factor_id: 'factor-1', code: '123456' } });
    assert.equal(verify.status, 200); const vl = await verify.json() as any; assert.ok(vl.token); assert.equal(vl.user.role, 'admin');
    const aal2Factors = await s.api('/api/auth/mfa/factors', { token: vl.token }); assert.equal(aal2Factors.status, 200); assert.equal((await aal2Factors.json()).factors[0].id, 'factor-1');
    const aal2Enroll = await s.api('/api/auth/mfa/enroll', { method: 'POST', token: vl.token, body: {} }); assert.equal(aal2Enroll.status, 200); const ej = await aal2Enroll.json() as any;
    assert.equal(ej.id, 'factor-2'); assert.equal(ej.secret, 'TESTSECRET'); assert.ok(!JSON.stringify(s.logs).includes('TESTSECRET'));
    const aal2Delete = await s.api('/api/auth/mfa/factors/factor-2', { method: 'DELETE', token: vl.token }); assert.equal(aal2Delete.status, 200);
    assert.ok(s.mfaCalls.some(c => c.delete === 'factor-2'));
    await new Promise(r => setTimeout(r, 5));
    assert.ok(s.logs.some(l => l.body.event === 'login_success' && l.body.reason === 'mfa_verified' && l.body.user_id === ADMIN_SUB));
    const me = await s.api('/api/me', { token: vl.token }); assert.equal(me.status, 200); const mj = await me.json() as any;
    assert.equal(mj.role, 'admin'); assert.equal(mj.badges.length, 4); assert.equal(mj.points.confirmed, 0);
    const inq = await s.api('/api/admin/inquiries', { token: vl.token }); assert.equal(inq.status, 200); assert.ok(Array.isArray(await inq.json()));
    const dash = await s.api('/api/admin/dashboard', { token: vl.token }); assert.equal(dash.status, 200); assert.equal((await dash.json()).waiting, 0);
    const fanLogin = await s.api('/api/auth/login', { body: { email: 'fan@example.test', password: 'good-password' }, headers: ipHeaders });
    assert.equal(fanLogin.status, 200); const fl = await fanLogin.json() as any; assert.equal(fl.user.role, 'contributor'); assert.equal(fl.mfa_required, undefined);
    assert.equal((await s.api('/api/admin/inquiries', { token: fl.token })).status, 403);
    assert.equal((await s.api('/api/admin/dashboard', { token: fl.token })).status, 403);
    const refresh = await s.api('/api/auth/refresh', { body: { refresh_token: 'refresh-1' } });
    assert.equal(refresh.status, 200); const rj = await refresh.json() as any; assert.ok(rj.token); assert.equal(rj.refresh_token, 'refresh-2');
    const refreshFail = await s.api('/api/auth/refresh', { body: { refresh_token: 'bad' } }); assert.equal(refreshFail.status, 401);
    await new Promise(r => setTimeout(r, 5));
    assert.ok(s.logs.some(l => l.body.event === 'refresh_failed' && l.body.reason === 'invalid_refresh'));
    const logout = await s.api('/api/auth/logout', { method: 'POST', token: vl.token, body: {}, headers: ipHeaders }); assert.equal(logout.status, 200);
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

test('Worker 도메인 흐름: 제안→검토→승인→포인트/배지→되돌림, 공개 API와 감사 체인', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const ip = { 'cf-connecting-ip': '203.0.113.21', 'user-agent': 'DomainTest/1.0' };
    const body = { claim_id: 2, base_version: 1, type: 'number', proposed_text: '노바라인은 15개 도시에서 공연한다.', rationale: '공식 공지 확인', policy_ack: true, evidence: [{ url: 'https://official.example.com/tour2', grade: 'A' }] };
    assert.equal((await s.api('/api/review/queue', { token: t.fanToken })).status, 403);
    const created = await s.api('/api/articles/1/suggestions', { token: t.fanToken, body, headers: ip });
    assert.equal(created.status, 200); const cj = await created.json() as any; assert.equal(cj.status, 'submitted'); assert.equal(cj.severity, 'critical'); const sid = cj.id;
    assert.equal((await s.api('/api/articles/1/suggestions', { token: t.fanToken, body, headers: ip })).status, 409);
    assert.equal((await s.api('/api/articles/1/suggestions', { token: t.fanToken, body: { ...body, base_version: 99 }, headers: ip })).status, 409);
    assert.equal((await s.api('/api/articles/1/suggestions', { token: t.fanToken, body: { ...body, proposed_text: '근거 없는 제안', evidence: [] }, headers: ip })).status, 400);
    const queue = await s.api('/api/review/queue', { token: t.reviewerToken }); assert.equal(queue.status, 200); assert.ok((await queue.json() as any[]).some(x => x.id === sid));
    assert.equal((await s.api(`/api/review/suggestions/${sid}/start`, { token: t.reviewerToken, body: {} })).status, 200);
    assert.equal((await s.api(`/api/review/suggestions/${sid}/approve`, { token: t.reviewerToken, body: { checklist: { evidence: true, compare: true, harm: true }, reason: '확인' } })).status, 403);
    const approve = await s.api(`/api/review/suggestions/${sid}/approve`, { token: t.adminToken, body: { checklist: { evidence: true, compare: true, harm: true }, reason: '공식 공지 확인' } });
    assert.equal(approve.status, 200); assert.equal((await approve.json()).status, 'approved');
    const claim = s.em.db.prepare('SELECT * FROM claims WHERE id=2').get() as any;
    assert.equal(claim.text, '노바라인은 15개 도시에서 공연한다.'); assert.equal(claim.version, 2); assert.equal(claim.status, 'corrected');
    const art = s.em.db.prepare('SELECT * FROM articles WHERE id=1').get() as any;
    assert.equal(art.status, 'corrected'); assert.equal(art.version, 3);
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM article_versions WHERE article_id=1 AND version=3').get() as any).n, 1);
    const led = s.em.db.prepare('SELECT * FROM point_ledger WHERE suggestion_id=?').all(sid) as any[];
    assert.equal(led.length, 1); assert.equal(led[0].pending_delta, 250); assert.equal(led[0].kind, 'award');
    assert.ok((await s.api('/api/me', { token: t.fanToken })).status === 200);
    const me = await (await s.api('/api/me', { token: t.fanToken })).json() as any;
    assert.equal(me.points.pending, 250); assert.equal(me.badges.find((b: any) => b.key === 'first').earned, true);
    assert.ok(me.notifications.some((n: any) => n.message.includes(`S-${sid}`) && n.message.includes('승인')));
    const second = await s.api(`/api/review/suggestions/${sid}/approve`, { token: t.adminToken, body: { checklist: { evidence: true, compare: true, harm: true }, reason: '다시' } });
    assert.equal(second.status, 409);
    const claims = await (await s.api('/api/v1/claims')).json() as any[];
    assert.ok(claims.some(c => c.claim_id === 2 && c.value === '노바라인은 15개 도시에서 공연한다.'));
    const audit = await (await s.api('/api/admin/audit', { token: t.adminToken })).json() as any;
    assert.equal(audit.check.ok, true); assert.ok(audit.rows.some((r: any) => r.action === 'review.approve')); assert.ok(audit.rows.some((r: any) => r.action === 'article.correct'));
    const revert = await s.api(`/api/admin/suggestions/${sid}/revert`, { token: t.adminToken, body: { reason: '근거 재확인' } });
    assert.equal(revert.status, 200); assert.equal((await revert.json()).status, 'reverted');
    const claim2 = s.em.db.prepare('SELECT * FROM claims WHERE id=2').get() as any;
    assert.equal(claim2.text, '확인되지 않은 문장'); assert.equal(claim2.version, 3); assert.equal(claim2.status, 'unverified');
    const rev = s.em.db.prepare("SELECT * FROM point_ledger WHERE suggestion_id=? AND kind='reverse'").get(sid) as any;
    assert.equal(rev.pending_delta, -250);
    const me2 = await (await s.api('/api/me', { token: t.fanToken })).json() as any;
    assert.equal(me2.points.pending, 0); assert.equal(me2.badges.find((b: any) => b.key === 'first').earned, false);
    const audit2 = await (await s.api('/api/admin/audit', { token: t.adminToken })).json() as any;
    assert.equal(audit2.check.ok, true); assert.ok(audit2.rows.some((r: any) => r.action === 'suggestion.revert'));
    const claimsAfter = await (await s.api('/api/v1/claims')).json() as any[];
    assert.ok(!claimsAfter.some(c => c.claim_id === 2));
  } finally { s.restore(); s.em.close(); }
});

test('Worker 동시 승인: 한 제안은 한 번만 반영되고 감사 체인이 유지된다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const body = { claim_id: 2, base_version: 1, type: 'fact', proposed_text: '동시 승인 테스트 문장이다.', rationale: '공식 공지', policy_ack: true, evidence: [{ url: 'https://official.example.com/concurrent', grade: 'A' }] };
    const created = await s.api('/api/articles/1/suggestions', { token: t.fanToken, body });
    assert.equal(created.status, 200); const sid = (await created.json() as any).id;
    assert.equal((await s.api(`/api/review/suggestions/${sid}/start`, { token: t.reviewerToken, body: {} })).status, 200);
    const approveBody = { checklist: { evidence: true, compare: true, harm: true }, reason: '동시 승인 검증' };
    const [r1, r2] = await Promise.all([
      s.api(`/api/review/suggestions/${sid}/approve`, { token: t.adminToken, body: approveBody }),
      s.api(`/api/review/suggestions/${sid}/approve`, { token: t.adminToken, body: approveBody }),
    ]);
    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 409]);
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM article_versions WHERE article_id=1 AND version=3').get() as any).n, 1);
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM point_ledger WHERE suggestion_id=? AND kind=\'award\'').get(sid) as any).n, 1);
    const audit = await (await s.api('/api/admin/audit', { token: t.adminToken })).json() as any;
    assert.equal(audit.check.ok, true);
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM _tx_assert').get() as any).n, 0);
  } finally { s.restore(); s.em.close(); }
});

test('Worker 보류·근거 보완·반려·이의 제기·재판정과 권한 분리', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const body = { claim_id: 2, base_version: 1, type: 'fact', proposed_text: '보류와 이의 테스트 문장이다.', rationale: '공식 공지', policy_ack: true, evidence: [{ url: 'https://official.example.com/appeal1', grade: 'A' }] };
    const created = await s.api('/api/articles/1/suggestions', { token: t.fanToken, body }); const sid = (await created.json() as any).id;
    assert.equal((await s.api(`/api/review/suggestions/${sid}/start`, { token: t.reviewerToken, body: {} })).status, 200);
    const hold = await s.api(`/api/review/suggestions/${sid}/hold`, { token: t.reviewerToken, body: { reason: '근거 보완 필요' } });
    assert.equal(hold.status, 200); assert.equal((await hold.json()).status, 'held');
    const ev = await s.api(`/api/suggestions/${sid}/evidence`, { token: t.fanToken, body: { evidence: [{ url: 'https://official.example.com/appeal2', grade: 'B' }] } });
    assert.equal(ev.status, 200);
    assert.equal((await s.api(`/api/review/suggestions/${sid}/start`, { token: t.reviewerToken, body: {} })).status, 200);
    const reject = await s.api(`/api/review/suggestions/${sid}/reject`, { token: t.reviewerToken, body: { reason: '근거 부족' } });
    assert.equal(reject.status, 200); assert.equal((await reject.json()).status, 'rejected');
    const rejected = await s.api(`/api/suggestions/${sid}/appeal`, { token: t.fanToken, body: { reason: '새 근거를 제출합니다', evidence: [{ url: 'https://official.example.com/appeal3', grade: 'A' }] } });
    assert.equal(rejected.status, 200); assert.equal((await rejected.json()).status, 'appealed');
    assert.equal((await s.api(`/api/review/suggestions/${sid}/uphold`, { token: t.reviewerToken, body: { reason: '기각' } })).status, 403);
    const overturn = await s.api(`/api/review/suggestions/${sid}/overturn`, { token: t.adminToken, body: { checklist: { evidence: true, compare: true, harm: true }, reason: '이의 인용' } });
    assert.equal(overturn.status, 200); assert.equal((await overturn.json()).status, 'approved');
    assert.equal((s.em.db.prepare('SELECT text FROM claims WHERE id=2').get() as any).text, '보류와 이의 테스트 문장이다.');
    const audit = await (await s.api('/api/admin/audit', { token: t.adminToken })).json() as any;
    assert.equal(audit.check.ok, true);
  } finally { s.restore(); s.em.close(); }
});

test('Worker 본인 제안 결정 차단과 관리자 전용 API 권한', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const ownBody = { claim_id: 2, base_version: 1, type: 'typo', proposed_text: '확인되지 않은 문장.', rationale: '오탈자', policy_ack: true, evidence: [] };
    const own = await s.api('/api/articles/1/suggestions', { token: t.reviewerToken, body: ownBody });
    assert.equal(own.status, 200); const sid = (await own.json() as any).id;
    assert.equal((await s.api(`/api/review/suggestions/${sid}/start`, { token: t.reviewerToken, body: {} })).status, 403);
    assert.equal((await s.api('/api/admin/sources', { token: t.fanToken })).status, 403);
    assert.equal((await s.api('/api/admin/articles', { token: t.fanToken, body: {} })).status, 403);
    assert.equal((await s.api('/api/admin/dashboard', { token: t.reviewerToken })).status, 403);
    assert.equal((await s.api('/api/admin/users', { token: t.fanToken })).status, 403);
    assert.equal((await s.api('/api/auth/mfa/factors', { token: t.fanToken })).status, 403);
  } finally { s.restore(); s.em.close(); }
});

test('Worker 관리자: 출처·기사 등록/게시/철회, 포인트 조정·확정, 신고 처리, 이용 정지', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const src = await s.api('/api/admin/sources', { token: t.adminToken, body: { name: '새 매체', home_url: 'https://new.example.com', rights_confirmed: true, allow_search: true, allow_display: true, allow_training: false, related_party: false } });
    assert.equal(src.status, 200); const srcId = (await src.json()).id; assert.equal(srcId, 2);
    const artBody = { source_id: srcId, source_url: 'https://new.example.com/1', title: '새 기사', lang: 'ko', topic: '한국 문화', artist: '', source_published_at: '2026-12-28T00:00:00Z', notes: '첫 문장이다. 둘째 문장이다.' };
    const created = await s.api('/api/admin/articles', { token: t.adminToken, body: artBody }); assert.equal(created.status, 200); const aid = (await created.json()).id; assert.equal(aid, 3);
    assert.equal((await s.api('/api/admin/articles', { token: t.adminToken, body: artBody })).status, 409);
    assert.equal((await s.api(`/api/admin/articles/${aid}/publish`, { token: t.adminToken, body: { checklist: { duplicate: true, source: true, risk: true } } })).status, 409);
    assert.equal((await s.api(`/api/admin/articles/${aid}/submit`, { token: t.adminToken, body: {} })).status, 200);
    assert.equal((await s.api(`/api/admin/articles/${aid}/publish`, { token: t.adminToken, body: { checklist: { duplicate: false, source: true, risk: true } } })).status, 400);
    const claims = s.em.db.prepare('SELECT id FROM claims WHERE article_id=? ORDER BY seq').all(aid) as any[];
    const pub = await s.api(`/api/admin/articles/${aid}/publish`, { token: t.adminToken, body: { checklist: { duplicate: true, source: true, risk: true }, claim_status: { [claims[0].id]: 'announced' } } });
    assert.equal(pub.status, 200); assert.equal((await pub.json()).status, 'published');
    const pubArt = await (await s.api(`/api/articles/${aid}`)).json() as any; assert.equal(pubArt.claims[0].status, 'announced'); assert.equal(pubArt.version, 1);
    const publicList = await (await s.api('/api/articles')).json() as any[]; assert.ok(publicList.some(a => a.id === aid));
    assert.ok((await (await s.api('/api/v1/claims')).json() as any[]).some(c => c.value === '첫 문장이다.'));
    const retract = await s.api(`/api/admin/articles/${aid}/retract`, { token: t.adminToken, body: { reason: '철회 테스트' } });
    assert.equal(retract.status, 200); assert.equal((await retract.json()).status, 'retracted');
    assert.equal((await s.api(`/api/articles/${aid}`)).status, 404);
    assert.ok(!(await (await s.api('/api/v1/claims')).json() as any[]).some(c => c.value === '첫 문장이다.'));
    const fanId = t.fanUser.id;
    const adj = await s.api('/api/admin/points/adjust', { token: t.adminToken, body: { user_id: fanId, amount: 100, reason: '테스트 조정', request_id: 'req-12345678' } });
    assert.equal(adj.status, 200); assert.equal((await adj.json()).confirmed, 100);
    assert.equal((await s.api('/api/admin/points/adjust', { token: t.adminToken, body: { user_id: fanId, amount: 100, reason: '중복', request_id: 'req-12345678' } })).status, 409);
    assert.equal((await s.api('/api/admin/points/adjust', { token: t.adminToken, body: { user_id: fanId, amount: -150, reason: '과다 차감', request_id: 'req-12345679' } })).status, 409);
    const adj2 = await s.api('/api/admin/points/adjust', { token: t.adminToken, body: { user_id: fanId, amount: -50, reason: '부분 차감', request_id: 'req-12345680' } });
    assert.equal(adj2.status, 200); assert.equal((await adj2.json()).confirmed, 50);
    s.em.db.prepare("INSERT INTO point_ledger(user_id,suggestion_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(1,1,'award',25,0,'award:seed-old','오래된 지급',1,'2026-12-01T00:00:00.000Z')").run();
    const due = await s.api('/api/admin/points/confirm-due', { token: t.adminToken, body: {} }); assert.equal(due.status, 200); assert.equal((await due.json()).confirmed, 1);
    assert.equal((await (await s.api('/api/admin/points/confirm-due', { token: t.adminToken, body: {} })).json()).confirmed, 0);
    const rep = await s.api('/api/reports', { token: t.fanToken, body: { target_type: 'article', target_id: 1, category: 'privacy', detail: '신고 테스트' } });
    assert.equal(rep.status, 200); const rid = (await rep.json()).id;
    assert.equal((await s.api('/api/reports', { token: t.fanToken, body: { target_type: 'article', target_id: 1, category: 'privacy', detail: '중복' } })).status, 409);
    assert.equal((await s.api('/api/admin/reports', { token: t.fanToken })).status, 403);
    const resolve = await s.api(`/api/admin/reports/${rid}/resolve`, { token: t.adminToken, body: { resolution: '확인 완료' } }); assert.equal(resolve.status, 200);
    assert.equal((await s.api(`/api/admin/reports/${rid}/resolve`, { token: t.adminToken, body: { resolution: '다시' } })).status, 409);
    assert.equal((await s.api(`/api/admin/users/${fanId}/suspend`, { token: t.adminToken, body: { reason: '테스트 정지' } })).status, 200);
    assert.equal((await s.api('/api/me', { token: t.fanToken })).status, 403);
    assert.equal((await s.api(`/api/admin/users/${t.adminUser.id}/suspend`, { token: t.adminToken, body: { reason: '본인' } })).status, 400);
    const audit = await (await s.api('/api/admin/audit', { token: t.adminToken })).json() as any;
    assert.equal(audit.check.ok, true);
    for (const p of ['/api/admin/sources', '/api/admin/users', '/api/admin/suggestions', '/api/admin/settings', '/api/admin/metrics', '/api/admin/points', '/api/admin/reports']) assert.equal((await s.api(p, { token: t.adminToken })).status, 200, p);
  } finally { s.restore(); s.em.close(); }
});

test('Worker 트랜잭션 롤백: 승인 배치 중간 실패 시 부분 반영이 남지 않는다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const body = { claim_id: 2, base_version: 1, type: 'fact', proposed_text: '롤백 테스트 문장이다.', rationale: '공식 공지', policy_ack: true, evidence: [{ url: 'https://official.example.com/rollback', grade: 'A' }] };
    const created = await s.api('/api/articles/1/suggestions', { token: t.fanToken, body }); const sid = (await created.json() as any).id;
    assert.equal((await s.api(`/api/review/suggestions/${sid}/start`, { token: t.reviewerToken, body: {} })).status, 200);
    const beforeAudit = (s.em.db.prepare('SELECT count(*) n FROM audit_log').get() as any).n;
    s.em.db.exec("CREATE TRIGGER fail_award BEFORE INSERT ON point_ledger WHEN NEW.kind='award' BEGIN SELECT RAISE(ABORT,'forced failure'); END");
    const failed = await s.api(`/api/review/suggestions/${sid}/approve`, { token: t.adminToken, body: { checklist: { evidence: true, compare: true, harm: true }, reason: '롤백 검증' } });
    assert.equal(failed.status, 500);
    const claim = s.em.db.prepare('SELECT * FROM claims WHERE id=2').get() as any;
    assert.equal(claim.text, '확인되지 않은 문장'); assert.equal(claim.version, 1); assert.equal(claim.status, 'unverified');
    const art = s.em.db.prepare('SELECT * FROM articles WHERE id=1').get() as any; assert.equal(art.status, 'published'); assert.equal(art.version, 2);
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM article_versions WHERE article_id=1 AND version=3').get() as any).n, 0);
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM point_ledger WHERE suggestion_id=?').get(sid) as any).n, 0);
    assert.equal((s.em.db.prepare('SELECT status FROM suggestions WHERE id=?').get(sid) as any).status, 'in_review');
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM audit_log').get() as any).n, beforeAudit);
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM _tx_assert').get() as any).n, 0);
    s.em.db.exec('DROP TRIGGER fail_award');
    const ok = await s.api(`/api/review/suggestions/${sid}/approve`, { token: t.adminToken, body: { checklist: { evidence: true, compare: true, harm: true }, reason: '재시도' } });
    assert.equal(ok.status, 200);
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM point_ledger WHERE suggestion_id=?').get(sid) as any).n, 1);
    assert.equal((await (await s.api('/api/admin/audit', { token: t.adminToken })).json() as any).check.ok, true);
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM _tx_assert').get() as any).n, 0);
  } finally { s.restore(); s.em.close(); }
});

test('Worker _tx_assert는 반복 성공·강제 롤백·동시 쓰기 후에도 누적되지 않는다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const assertCount = () => (s.em.db.prepare('SELECT count(*) n FROM _tx_assert').get() as any).n as number;
    for (let i = 0; i < 12; i++) {
      const r = await s.api('/api/admin/sources', { token: t.adminToken, body: { name: `반복 출처 ${i}`, home_url: `https://repeat${i}.example.com`, rights_confirmed: true, allow_search: true, allow_display: true } });
      assert.equal(r.status, 200);
      assert.equal(assertCount(), 0, `success ${i}`);
    }
    const body = { claim_id: 2, base_version: 1, type: 'fact', proposed_text: '_tx_assert 정리 검증 문장이다.', rationale: '공식 공지', policy_ack: true, evidence: [{ url: 'https://official.example.com/txassert', grade: 'A' }] };
    const created = await s.api('/api/articles/1/suggestions', { token: t.fanToken, body });
    assert.equal(created.status, 200); const sid = (await created.json() as any).id;
    assert.equal((await s.api(`/api/review/suggestions/${sid}/start`, { token: t.reviewerToken, body: {} })).status, 200);
    s.em.db.exec("CREATE TRIGGER fail_assert_cleanup BEFORE INSERT ON point_ledger WHEN NEW.kind='award' BEGIN SELECT RAISE(ABORT,'forced rollback for assertion cleanup'); END");
    const failed = await s.api(`/api/review/suggestions/${sid}/approve`, { token: t.adminToken, body: { checklist: { evidence: true, compare: true, harm: true }, reason: '롤백' } });
    assert.equal(failed.status, 500);
    assert.equal(assertCount(), 0, 'after forced rollback');
    s.em.db.exec('DROP TRIGGER fail_assert_cleanup');
    const ok = await s.api(`/api/review/suggestions/${sid}/approve`, { token: t.adminToken, body: { checklist: { evidence: true, compare: true, harm: true }, reason: '재시도' } });
    assert.equal(ok.status, 200);
    assert.equal(assertCount(), 0, 'after retry');
    const [c1, c2] = await Promise.all([
      s.api('/api/admin/sources', { token: t.adminToken, body: { name: '동시 출처 A', home_url: 'https://concurrent-a.example.com', rights_confirmed: true, allow_search: true, allow_display: true } }),
      s.api('/api/admin/sources', { token: t.adminToken, body: { name: '동시 출처 B', home_url: 'https://concurrent-b.example.com', rights_confirmed: true, allow_search: true, allow_display: true } }),
    ]);
    assert.deepEqual([c1.status, c2.status], [200, 200]);
    assert.equal(assertCount(), 0, 'after concurrent writes');
    assert.equal(s.em.db.prepare("SELECT count(*) n FROM sources WHERE name IN ('동시 출처 A','동시 출처 B')").get()!.n, 2);
    const audit = await (await s.api('/api/admin/audit', { token: t.adminToken })).json() as any;
    assert.equal(audit.check.ok, true);
  } finally { s.restore(); s.em.close(); }
});

test('관리자 권한 회수: ADMIN_EMAILS에서 제거하면 기존 세션과 재로그인 모두 admin 권한이 제거되고 감사 기록이 남는다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const ipHeaders = { 'cf-connecting-ip': '203.0.113.30', 'user-agent': 'RoleRevocation/1.0' };
    const login = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' }, headers: ipHeaders });
    const lj = await login.json() as any;
    assert.equal(lj.mfa_required, true); assert.equal(lj.mfa_enrolled, true);
    const verify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: lj.token, body: { code: '123456' } });
    assert.equal(verify.status, 200); const adminToken = (await verify.json() as any).token;
    assert.equal((await s.api('/api/admin/audit', { token: adminToken })).status, 200);
    const ownerId = (s.em.db.prepare("SELECT id FROM users WHERE lower(email)='owner@example.test'").get() as any).id;
    s.env.ADMIN_EMAILS = 'other-owner@example.test';
    const revokedCall = await s.api('/api/admin/audit', { token: adminToken });
    assert.equal(revokedCall.status, 403); assert.equal((await revokedCall.json()).error.code, 'FORBIDDEN');
    assert.equal((s.em.db.prepare('SELECT role FROM users WHERE id=?').get(ownerId) as any).role, 'contributor');
    const revokedAudit = s.em.db.prepare("SELECT * FROM audit_log WHERE action='admin.revoked' AND target=?").get(`user:${ownerId}`) as any;
    assert.ok(revokedAudit); assert.equal(JSON.parse(revokedAudit.detail).reason, 'admin_emails');
    const me = await s.api('/api/me', { token: adminToken });
    assert.equal(me.status, 200); assert.equal((await me.json()).role, 'contributor');
    const relogin = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' }, headers: ipHeaders });
    assert.equal(relogin.status, 200); const rj = await relogin.json() as any;
    assert.equal(rj.user.role, 'contributor'); assert.equal(rj.mfa_required, undefined);
    assert.equal((await s.api('/api/admin/audit', { token: rj.token })).status, 403);
    s.env.ADMIN_EMAILS = 'OWNER@example.test';
    const promotedLogin = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' }, headers: ipHeaders });
    const pj = await promotedLogin.json() as any;
    assert.equal(pj.mfa_required, true); assert.equal(pj.user.role, 'admin');
    assert.ok(s.em.db.prepare("SELECT 1 FROM audit_log WHERE action='admin.granted' AND target=?").get(`user:${ownerId}`));
    const verify2 = await s.api('/api/auth/mfa/verify', { method: 'POST', token: pj.token, body: { code: '123456' } });
    assert.equal(verify2.status, 200); const adminToken2 = (await verify2.json() as any).token;
    assert.equal((await s.api('/api/admin/audit', { token: adminToken2 })).status, 200);
    const audit = await (await s.api('/api/admin/audit', { token: adminToken2 })).json() as any;
    assert.equal(audit.check.ok, true);
  } finally { s.restore(); s.em.close(); }
});

test('TOTP 초기 등록은 AAL1 허용, 기존 verified factor가 있으면 AAL1 관리 차단, AAL2만 등록·삭제 허용', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    s.mfaState.factors = [];
    const ipHeaders = { 'cf-connecting-ip': '203.0.113.31', 'user-agent': 'MfaManagement/1.0' };
    const login1 = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' }, headers: ipHeaders });
    const l1 = await login1.json() as any;
    assert.equal(l1.mfa_required, true); assert.equal(l1.mfa_enrolled, false);
    const aal1 = l1.token;
    assert.equal((await s.api('/api/admin/audit', { token: aal1 })).status, 403);
    const initialList = await s.api('/api/auth/mfa/factors', { token: aal1 });
    assert.equal(initialList.status, 200); assert.equal((await initialList.json()).factors.length, 0);
    const firstEnroll = await s.api('/api/auth/mfa/enroll', { method: 'POST', token: aal1, body: {} });
    assert.equal(firstEnroll.status, 200); const fe = await firstEnroll.json() as any;
    assert.equal(fe.id, 'factor-2'); assert.equal(fe.secret, 'TESTSECRET');
    const firstVerify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: aal1, body: { factor_id: 'factor-2', code: '123456' } });
    assert.equal(firstVerify.status, 200); const aal2 = (await firstVerify.json() as any).token;
    assert.equal((await s.api('/api/admin/audit', { token: aal2 })).status, 200);
    const weakEnroll = await s.api('/api/auth/mfa/enroll', { method: 'POST', token: aal1, body: {} });
    assert.equal(weakEnroll.status, 403); assert.equal((await weakEnroll.json()).error.code, 'MFA_MANAGEMENT_REQUIRES_AAL2');
    const weakList = await s.api('/api/auth/mfa/factors', { token: aal1 });
    assert.equal(weakList.status, 403); assert.equal((await weakList.json()).error.code, 'MFA_MANAGEMENT_REQUIRES_AAL2');
    const weakDelete = await s.api('/api/auth/mfa/factors/factor-2', { method: 'DELETE', token: aal1 });
    assert.equal(weakDelete.status, 403);
    const aal2List = await s.api('/api/auth/mfa/factors', { token: aal2 });
    assert.equal(aal2List.status, 200); assert.ok((await aal2List.json()).factors.some((f: any) => f.id === 'factor-2' && f.status === 'verified'));
    const secondEnroll = await s.api('/api/auth/mfa/enroll', { method: 'POST', token: aal2, body: {} });
    assert.equal(secondEnroll.status, 200); const se = await secondEnroll.json() as any; assert.equal(se.id, 'factor-3');
    assert.equal((await s.api('/api/auth/mfa/factors/factor-3', { method: 'DELETE', token: aal2 })).status, 200);
    assert.equal((await s.api('/api/auth/mfa/factors/factor-2', { method: 'DELETE', token: aal2 })).status, 200);
    assert.equal(s.mfaState.factors.filter(f => f.status === 'verified').length, 0);
    const login2 = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' }, headers: ipHeaders });
    const l2 = await login2.json() as any;
    assert.equal(l2.mfa_required, true); assert.equal(l2.mfa_enrolled, false);
    assert.equal((await s.api('/api/auth/mfa/factors', { token: l2.token })).status, 200);
  } finally { s.restore(); s.em.close(); }
});

test('Worker Supabase API keys: 새 publishable/secret 키는 apikey만, 사용자 JWT는 Authorization Bearer로 분리한다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    s.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_worker_test';
    s.env.SUPABASE_SECRET_KEY = 'sb_secret_worker_test';
    delete s.env.SUPABASE_ANON_KEY;
    delete s.env.SUPABASE_SERVICE_ROLE_KEY;
    const ip = { 'cf-connecting-ip': '203.0.113.40', 'user-agent': 'ApiKeyTest/1.0' };
    const login = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' }, headers: ip });
    assert.equal(login.status, 200); const lj = await login.json() as any;
    const tc = s.tokenCalls.find(c => c.grant === 'password');
    assert.ok(tc); assert.equal(tc.headers.get('apikey'), 'sb_publishable_worker_test'); assert.equal(tc.headers.get('authorization'), null);
    assert.ok(s.logs.length >= 1);
    for (const l of s.logs) { assert.equal(l.headers.get('apikey'), 'sb_secret_worker_test'); assert.equal(l.headers.get('authorization'), null); }
    const uc = s.mfaCalls.find(c => c.user);
    assert.ok(uc); assert.equal(uc.headers.get('apikey'), 'sb_publishable_worker_test'); assert.match(uc.headers.get('authorization') ?? '', /^Bearer ey/); assert.notEqual(uc.headers.get('authorization'), 'Bearer sb_publishable_worker_test');
    const verify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: lj.token, body: { code: '123456', factor_id: lj.mfa_factors[0].id } });
    assert.equal(verify.status, 200); const vj = await verify.json() as any;
    const mfaReqs = s.mfaCalls.filter(c => c.challenge || c.verify);
    assert.ok(mfaReqs.length >= 2);
    for (const c of mfaReqs) { assert.equal(c.headers.get('apikey'), 'sb_publishable_worker_test'); assert.match(c.headers.get('authorization') ?? '', /^Bearer ey/); assert.notEqual(c.headers.get('authorization'), 'Bearer sb_publishable_worker_test'); }
    const logout = await s.api('/api/auth/logout', { method: 'POST', token: vj.token, body: {}, headers: ip });
    assert.equal(logout.status, 200);
    const lh = s.logoutReqs[0];
    assert.ok(lh); assert.equal(lh.get('apikey'), 'sb_publishable_worker_test'); assert.match(lh.get('authorization') ?? '', /^Bearer ey/); assert.notEqual(lh.get('authorization'), 'Bearer sb_publishable_worker_test');
  } finally { s.restore(); s.em.close(); }
});

test('MFA factor 조회와 로그인: /user 정체성·형식 검증, omitted/empty 허용, malformed는 502로 차단', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const setOverride = (v: any) => { s.mfaState.userFactory = undefined; s.mfaState.userOverride = v; };
    setOverride({ id: ADMIN_SUB, email: 'owner@example.test' });
    let r = await s.api('/api/auth/mfa/factors', { token: t.adminToken });
    assert.equal(r.status, 200); assert.deepEqual((await r.json()).factors, []);
    setOverride({ id: ADMIN_SUB, factors: [] });
    r = await s.api('/api/auth/mfa/factors', { token: t.adminToken });
    assert.equal(r.status, 200); assert.deepEqual((await r.json()).factors, []);
    setOverride({ id: ADMIN_SUB, factors: [{ id: 'u1', factor_type: 'totp', status: 'unverified' }] });
    r = await s.api('/api/auth/mfa/factors', { token: t.adminToken });
    assert.equal(r.status, 200); assert.equal((await r.json()).factors[0].id, 'u1');
    const wrongUuid = '22222222-2222-4222-8222-222222222222';
    const badIdentity: any[] = [[], {}, { factors: [] }, { id: 'not-a-uuid', factors: [] }, { id: wrongUuid, factors: [] }, { user: { id: ADMIN_SUB, factors: [] } }];
    for (const shape of badIdentity) {
      setOverride(shape);
      const x = await s.api('/api/auth/mfa/factors', { token: t.adminToken });
      assert.equal(x.status, 502, JSON.stringify(shape)); assert.equal((await x.json()).error.code, 'MFA_PROVIDER_ERROR');
    }
    const badShapes: any[] = [
      { id: ADMIN_SUB, factors: null }, { id: ADMIN_SUB, factors: 'bad' }, { id: ADMIN_SUB, factors: {} },
      { id: ADMIN_SUB, factors: [{}] }, { id: ADMIN_SUB, factors: [null] },
      { id: ADMIN_SUB, factors: [{ id: 'x', factor_type: 'totp' }] },
      { id: ADMIN_SUB, factors: [{ id: 'x', factor_type: 'totp', status: 'pending' }] },
      { id: ADMIN_SUB, factors: [{ id: '', factor_type: 'totp', status: 'verified' }] },
      { id: ADMIN_SUB, factors: [{ id: 'x', factor_type: '', status: 'verified' }] },
      { id: ADMIN_SUB, factors: [{ id: 'x', factor_type: 'totp', status: 'verified', friendly_name: 123 }] },
    ];
    for (const shape of badShapes) {
      setOverride(shape);
      const x = await s.api('/api/auth/mfa/factors', { token: t.adminToken });
      assert.equal(x.status, 502, JSON.stringify(shape)); assert.equal((await x.json()).error.code, 'MFA_PROVIDER_ERROR');
    }
    s.mfaState.userOverride = undefined;
    s.mfaState.userFactory = () => Response.json({ id: ADMIN_SUB, factors: [] }, { status: 500 });
    r = await s.api('/api/auth/mfa/factors', { token: t.adminToken });
    assert.equal(r.status, 502);
    s.mfaState.userFactory = () => new Response('not-json', { status: 200, headers: { 'content-type': 'application/json' } });
    r = await s.api('/api/auth/mfa/factors', { token: t.adminToken });
    assert.equal(r.status, 502);
    s.mfaState.userFactory = undefined;
    setOverride({ id: ADMIN_SUB, factors: null });
    const failLogin = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    assert.equal(failLogin.status, 502); const fl = await failLogin.json() as any;
    assert.equal(fl.error.code, 'MFA_PROVIDER_ERROR'); assert.equal(fl.mfa_required, undefined);
    setOverride({ id: wrongUuid, factors: [] });
    const wrongIdLogin = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    assert.equal(wrongIdLogin.status, 502); assert.equal((await wrongIdLogin.json()).error.code, 'MFA_PROVIDER_ERROR');
    s.mfaState.userOverride = undefined;
  } finally { s.restore(); s.em.close(); }
});

test('MFA 최초 등록: 생략된 factors는 빈 목록으로 처리되어 등록 경로로 이어지고 AAL1은 관리자 API를 차단한다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    s.mfaState.factors = [];
    s.mfaState.userOverride = { id: ADMIN_SUB, email: 'owner@example.test' };
    const login = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    assert.equal(login.status, 200); const lj = await login.json() as any;
    assert.equal(lj.mfa_required, true); assert.equal(lj.mfa_enrolled, false); assert.deepEqual(lj.mfa_factors, []); assert.deepEqual(lj.mfa_pending_factors, []);
    assert.equal((await s.api('/api/admin/audit', { token: lj.token })).status, 403);
    const list = await s.api('/api/auth/mfa/factors', { token: lj.token });
    assert.equal(list.status, 200); assert.deepEqual((await list.json()).factors, []);
    const probe = await s.api('/api/auth/mfa/verify', { method: 'POST', token: lj.token, body: { code: '123456' } });
    assert.equal(probe.status, 409); assert.equal((await probe.json()).error.code, 'MFA_ENROLL_REQUIRED');
    const enroll = await s.api('/api/auth/mfa/enroll', { method: 'POST', token: lj.token, body: {} });
    assert.equal(enroll.status, 200); const ej = await enroll.json() as any;
    assert.equal(ej.id, 'factor-2'); assert.equal(ej.secret, 'TESTSECRET');
    s.mfaState.userOverride = undefined;
    const verify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: lj.token, body: { factor_id: 'factor-2', code: '123456' } });
    assert.equal(verify.status, 200); const vj = await verify.json() as any; assert.equal(vj.user.role, 'admin');
    assert.equal((await s.api('/api/admin/audit', { token: vj.token })).status, 200);
    const relogin = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    assert.equal(relogin.status, 200); const rl = await relogin.json() as any;
    assert.equal(rl.mfa_required, true); assert.equal(rl.mfa_enrolled, true); assert.equal(rl.mfa_factors.length, 1); assert.equal(rl.mfa_factors[0].id, 'factor-2');
    assert.equal((await s.api('/api/admin/audit', { token: rl.token })).status, 403);
  } finally { s.restore(); s.em.close(); }
});

test('MFA 관리: mixed·unverified factor와 기존 verified TOTP 경로, 모든 verified factor 존재 시 AAL1 관리 차단', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    s.mfaState.factors = [
      { id: 'f-totp', factor_type: 'totp', status: 'verified', friendly_name: 'Totp' },
      { id: 'f-unv', factor_type: 'totp', status: 'unverified' },
      { id: 'f-web', factor_type: 'webauthn', status: 'verified' },
    ];
    const pw = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    assert.equal(pw.status, 200); const pj = await pw.json() as any;
    assert.equal(pj.mfa_required, true); assert.equal(pj.mfa_enrolled, true);
    assert.deepEqual(pj.mfa_factors, [{ id: 'f-totp', friendly_name: 'Totp' }]);
    assert.equal((await s.api('/api/admin/audit', { token: pj.token })).status, 403);
    assert.equal((await s.api('/api/auth/mfa/factors', { token: pj.token })).status, 403);
    const weakEnroll = await s.api('/api/auth/mfa/enroll', { method: 'POST', token: pj.token, body: {} });
    assert.equal(weakEnroll.status, 403); assert.equal((await weakEnroll.json()).error.code, 'MFA_MANAGEMENT_REQUIRES_AAL2');
    assert.equal((await s.api('/api/auth/mfa/factors/f-unv', { method: 'DELETE', token: pj.token })).status, 403);
    const unvVerify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: pj.token, body: { factor_id: 'f-unv', code: '123456' } });
    assert.equal(unvVerify.status, 403); assert.equal((await unvVerify.json()).error.code, 'MFA_MANAGEMENT_REQUIRES_AAL2');
    const webVerify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: pj.token, body: { factor_id: 'f-web', code: '123456' } });
    assert.equal(webVerify.status, 403); assert.equal((await webVerify.json()).error.code, 'MFA_UNSUPPORTED_FACTOR');
    const totpVerify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: pj.token, body: { factor_id: 'f-totp', code: '123456' } });
    assert.equal(totpVerify.status, 200); const tv = await totpVerify.json() as any; assert.equal(tv.user.role, 'admin');
    assert.equal((await s.api('/api/admin/audit', { token: tv.token })).status, 200);
    const aal2List = await s.api('/api/auth/mfa/factors', { token: t.adminToken });
    assert.equal(aal2List.status, 200); assert.equal((await aal2List.json()).factors.length, 3);
  } finally { s.restore(); s.em.close(); }
});

test('MFA 미지원 verified factor만 있을 때 최초 등록을 제안하지 않고 명확한 오류로 차단한다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const pw = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    const aal1 = (await pw.json() as any).token;
    for (const factorType of ['phone', 'webauthn', 'recovery_code']) {
      s.mfaState.factors = [{ id: `f-${factorType}`, factor_type: factorType, status: 'verified' }];
      const login = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
      assert.equal(login.status, 403); const lj = await login.json() as any;
      assert.equal(lj.error.code, 'MFA_UNSUPPORTED_FACTOR'); assert.equal(lj.mfa_required, undefined);
    }
    s.mfaState.factors = [{ id: 'f-web', factor_type: 'webauthn', status: 'verified' }];
    const list = await s.api('/api/auth/mfa/factors', { token: aal1 });
    assert.equal(list.status, 403); assert.equal((await list.json()).error.code, 'MFA_MANAGEMENT_REQUIRES_AAL2');
    const enroll = await s.api('/api/auth/mfa/enroll', { method: 'POST', token: aal1, body: {} });
    assert.equal(enroll.status, 403); assert.equal((await enroll.json()).error.code, 'MFA_MANAGEMENT_REQUIRES_AAL2');
    const verifyNoFactor = await s.api('/api/auth/mfa/verify', { method: 'POST', token: aal1, body: { code: '123456' } });
    assert.equal(verifyNoFactor.status, 403); assert.equal((await verifyNoFactor.json()).error.code, 'MFA_UNSUPPORTED_FACTOR');
    const verifyWeb = await s.api('/api/auth/mfa/verify', { method: 'POST', token: aal1, body: { factor_id: 'f-web', code: '123456' } });
    assert.equal(verifyWeb.status, 403); assert.equal((await verifyWeb.json()).error.code, 'MFA_UNSUPPORTED_FACTOR');
    const verifyUnknown = await s.api('/api/auth/mfa/verify', { method: 'POST', token: aal1, body: { factor_id: 'unknown', code: '123456' } });
    assert.equal(verifyUnknown.status, 401); assert.equal((await verifyUnknown.json()).error.code, 'MFA_INVALID');
    assert.equal((await s.api('/api/admin/audit', { token: aal1 })).status, 403);
    const aal2 = await s.api('/api/auth/mfa/factors', { token: t.adminToken });
    assert.equal(aal2.status, 200); assert.equal((await aal2.json()).factors[0].id, 'f-web');
  } finally { s.restore(); s.em.close(); }
});

test('MFA unverified TOTP만 있을 때 로그인 후 기존 unverified factor 검증으로 AAL2 상승 가능', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    s.mfaState.factors = [{ id: 'f-u', factor_type: 'totp', status: 'unverified' }];
    const login = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    assert.equal(login.status, 200); const lj = await login.json() as any;
    assert.equal(lj.mfa_required, true); assert.equal(lj.mfa_enrolled, false); assert.deepEqual(lj.mfa_factors, []);
    assert.deepEqual(lj.mfa_pending_factors, [{ id: 'f-u', friendly_name: null }]);
    assert.equal((await s.api('/api/admin/audit', { token: lj.token })).status, 403);
    const noFactor = await s.api('/api/auth/mfa/verify', { method: 'POST', token: lj.token, body: { code: '123456' } });
    assert.equal(noFactor.status, 409); assert.equal((await noFactor.json()).error.code, 'MFA_ENROLL_REQUIRED');
    const verify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: lj.token, body: { factor_id: 'f-u', code: '123456' } });
    assert.equal(verify.status, 200); const vj = await verify.json() as any; assert.equal(vj.user.role, 'admin');
    assert.equal((await s.api('/api/admin/audit', { token: vj.token })).status, 200);
  } finally { s.restore(); s.em.close(); }
});

test('TOTP 미완료 등록 재개: pending factor를 노출하고 새 등록 시 기존 unverified TOTP를 정리한다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    s.mfaState.factors = [{ id: 'old-u', factor_type: 'totp', status: 'unverified', friendly_name: 'AI News Hub Admin' }];
    const login = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    assert.equal(login.status, 200); const lj = await login.json() as any;
    assert.equal(lj.mfa_required, true); assert.equal(lj.mfa_enrolled, false); assert.deepEqual(lj.mfa_factors, []);
    assert.deepEqual(lj.mfa_pending_factors, [{ id: 'old-u', friendly_name: 'AI News Hub Admin' }]);
    const enroll = await s.api('/api/auth/mfa/enroll', { method: 'POST', token: lj.token, body: {} });
    assert.equal(enroll.status, 200); const ej = await enroll.json() as any;
    assert.equal(ej.id, 'factor-2'); assert.ok(ej.secret); assert.ok(ej.qr_code); assert.ok(ej.uri);
    assert.ok(s.mfaCalls.some(c => c.delete === 'old-u'));
    assert.equal(s.mfaState.factors.some(f => f.id === 'old-u'), false);
    assert.equal(s.mfaState.factors.some(f => f.id === 'factor-2' && f.status === 'unverified'), true);
    const verify = await s.api('/api/auth/mfa/verify', { method: 'POST', token: lj.token, body: { factor_id: 'factor-2', code: '123456' } });
    assert.equal(verify.status, 200); const vj = await verify.json() as any; assert.equal(vj.user.role, 'admin');
    assert.equal((await s.api('/api/admin/audit', { token: vj.token })).status, 200);
  } finally { s.restore(); s.em.close(); }
});

test('MFA verify 응답 토큰 검증: 다른 sub, AAL1, 서명 오류 토큰을 거부한다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    await loginTokens(s);
    const pw = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    const aal1 = (await pw.json() as any).token;
    for (const mode of ['wrong_sub', 'aal1', 'bad_sig']) {
      s.mfaState.verifyMode = mode;
      s.mfaState.factors = [{ id: 'f-totp', factor_type: 'totp', status: 'verified' }];
      const r = await s.api('/api/auth/mfa/verify', { method: 'POST', token: aal1, body: { factor_id: 'f-totp', code: '123456' } });
      assert.equal(r.status, 401, mode); assert.equal((await r.json()).error.code, 'MFA_INVALID', mode);
    }
    s.mfaState.verifyMode = 'ok';
    const ok = await s.api('/api/auth/mfa/verify', { method: 'POST', token: aal1, body: { factor_id: 'f-totp', code: '123456' } });
    assert.equal(ok.status, 200);
  } finally { s.mfaState.verifyMode = 'ok'; s.restore(); s.em.close(); }
});

test('기사 상세: AAL1 관리자와 정지된 관리자는 초안 기사를 열람할 수 없다', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    assert.equal((await s.api('/api/articles/2', { token: t.adminToken })).status, 200);
    const pw = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    const aal1 = (await pw.json() as any).token;
    assert.equal((await s.api('/api/articles/2', { token: aal1 })).status, 404);
    assert.equal((await s.api('/api/articles/2')).status, 404);
    s.em.db.prepare("UPDATE users SET status='suspended' WHERE id=?").run(t.adminUser.id);
    assert.equal((await s.api('/api/articles/2', { token: t.adminToken })).status, 404);
    s.em.db.prepare("UPDATE users SET status='active' WHERE id=?").run(t.adminUser.id);
  } finally { s.restore(); s.em.close(); }
});

test('LLM 문의 관리: 관리자 조회·필터·상태 변경·감사, 권한과 입력 검증', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const ip = { 'cf-connecting-ip': '203.0.113.50', 'user-agent': 'InquiryTest/1.0' };
    const create = (over: Record<string, unknown> = {}) => s.api('/api/partners/inquiries', { method: 'POST', body: { company: 'Alpha AI', name: 'Kim', email: 'kim@alpha.example', lang: 'en', product: 'k_culture_feed', message: 'We want a trial.', ...over }, headers: ip });
    const a = await create(); assert.equal(a.status, 200); const id1 = (await a.json() as any).id;
    const b = await create({ company: 'Beta LLM', name: 'Lee', email: 'lee@beta.example', lang: 'zh', product: 'evaluation', message: '평가 서비스 문의입니다.' }); assert.equal(b.status, 200); const id2 = (await b.json() as any).id;
    assert.equal((await create({ email: 'bad?cc=evil@example.com' })).status, 400);
    assert.equal((await create({ email: 'a@b' })).status, 400);
    assert.equal((await create({ email: 'x'.repeat(210) + '@example.com' })).status, 400);
    assert.equal((await s.api('/api/admin/inquiries')).status, 401);
    assert.equal((await s.api('/api/admin/inquiries', { token: t.fanToken })).status, 403);
    assert.equal((await s.api('/api/admin/inquiries', { token: t.reviewerToken })).status, 403);
    const ownerPw = await s.api('/api/auth/login', { body: { email: 'owner@example.test', password: 'good-password' } });
    const ownerAal1 = (await ownerPw.json() as any).token;
    const weakList = await s.api('/api/admin/inquiries', { token: ownerAal1 });
    assert.equal(weakList.status, 403); assert.equal((await weakList.json()).error.code, 'MFA_REQUIRED');
    const list = await s.api('/api/admin/inquiries', { token: t.adminToken });
    assert.equal(list.status, 200); const rows = await list.json() as any[];
    assert.equal(rows.length, 2); assert.equal(rows[0].id, id2); assert.equal(rows[0].status, 'new');
    assert.equal((await s.api('/api/admin/inquiries?status=new', { token: t.adminToken }).then(r => r.json()) as any[]).length, 2);
    const byProduct = await s.api('/api/admin/inquiries?product=evaluation', { token: t.adminToken });
    assert.equal(byProduct.status, 200); const pr = await byProduct.json() as any[]; assert.equal(pr.length, 1); assert.equal(pr[0].id, id2);
    const byLang = await s.api('/api/admin/inquiries?lang=zh', { token: t.adminToken });
    assert.deepEqual((await byLang.json() as any[]).map(x => x.id), [id2]);
    const bySearch = await s.api('/api/admin/inquiries?q=Alpha', { token: t.adminToken });
    assert.deepEqual((await bySearch.json() as any[]).map(x => x.id), [id1]);
    const byMessage = await s.api('/api/admin/inquiries?q=%ED%8F%89%EA%B0%80', { token: t.adminToken });
    assert.deepEqual((await byMessage.json() as any[]).map(x => x.id), [id2]);
    for (const q of ['status=bogus', 'product=bogus', 'lang=jp', 'q=' + 'a'.repeat(101)]) {
      const r = await s.api('/api/admin/inquiries?' + q, { token: t.adminToken });
      assert.equal(r.status, 400, q);
    }
    const detail = await s.api(`/api/admin/inquiries/${id1}`, { token: t.adminToken });
    assert.equal(detail.status, 200); const dj = await detail.json() as any;
    assert.equal(dj.email, 'kim@alpha.example'); assert.equal(dj.message, 'We want a trial.');
    assert.equal((await s.api('/api/admin/inquiries/999', { token: t.adminToken })).status, 404);
    assert.equal((await s.api(`/api/admin/inquiries/${id1}`, { token: t.fanToken })).status, 403);
    assert.equal((await s.api(`/api/admin/inquiries/${id1}`, { token: ownerAal1 })).status, 403);
    assert.equal((await s.api(`/api/admin/inquiries/${id1}/status`, { token: t.adminToken, body: { status: 'bogus' } })).status, 400);
    assert.equal((await s.api(`/api/admin/inquiries/${id1}/status`, { token: t.adminToken, body: { status: 'closed', note: 'x'.repeat(1001) } })).status, 400);
    assert.equal((await s.api(`/api/admin/inquiries/${id1}/status`, { token: t.fanToken, body: { status: 'contacted' } })).status, 403);
    assert.equal((await s.api(`/api/admin/inquiries/${id1}/status`, { token: ownerAal1, body: { status: 'contacted' } })).status, 403);
    assert.equal((await s.api('/api/admin/inquiries/999/status', { token: t.adminToken, body: { status: 'closed' } })).status, 404);
    /* 바뀐 것이 없는 저장은 거절되고 감사 로그에도 남지 않는다 */
    const same = await s.api(`/api/admin/inquiries/${id1}/status`, { token: t.adminToken, body: { status: 'new' } });
    assert.equal(same.status, 400); assert.equal((await same.json() as any).error.code, 'INVALID');
    assert.equal((s.em.db.prepare("SELECT count(*) n FROM audit_log WHERE action='partner.inquiry.status'").get() as any).n, 0);
    const upd = await s.api(`/api/admin/inquiries/${id1}/status`, { token: t.adminToken, body: { status: 'contacted', note: '이메일 답변 준비' } });
    assert.equal(upd.status, 200); assert.deepEqual(await upd.json(), { id: id1, status: 'contacted' });
    assert.equal((s.em.db.prepare('SELECT status FROM partner_inquiries WHERE id=?').get(id1) as any).status, 'contacted');
    const aud = s.em.db.prepare("SELECT * FROM audit_log WHERE action='partner.inquiry.status' ORDER BY id DESC LIMIT 1").get() as any;
    assert.equal(aud.target, `inquiry:${id1}`); assert.equal(aud.actor_id, t.adminUser.id);
    const ad = JSON.parse(aud.detail); assert.equal(ad.from, 'new'); assert.equal(ad.to, 'contacted'); assert.equal(ad.note, '이메일 답변 준비');
    /* 같은 상태라도 메모가 있으면 기록으로 남긴다 */
    assert.equal((await s.api(`/api/admin/inquiries/${id1}/status`, { token: t.adminToken, body: { status: 'contacted', note: '두 번째 연락' } })).status, 200);
    assert.equal((s.em.db.prepare("SELECT count(*) n FROM audit_log WHERE action='partner.inquiry.status'").get() as any).n, 2);
    assert.equal((await s.api(`/api/admin/inquiries/${id1}/status`, { token: t.adminToken, body: { status: 'closed' } })).status, 200);
    assert.deepEqual((await s.api('/api/admin/inquiries?status=closed', { token: t.adminToken }).then(r => r.json()) as any[]).map(x => x.id), [id1]);
    assert.deepEqual((await s.api('/api/admin/inquiries?status=new', { token: t.adminToken }).then(r => r.json()) as any[]).map(x => x.id), [id2]);
    assert.equal((await (await s.api('/api/admin/audit', { token: t.adminToken })).json() as any).check.ok, true);
  } finally { s.restore(); s.em.close(); }
});

test('LLM 문의 보안: 요청 크기·타입·마크업 거절, SQL 바인딩 검색, 우회 데이터의 안전한 조회', async () => {
  const s = await setup();
  try {
    seedPublicContent(s.em);
    const t = await loginTokens(s);
    const base = { company: 'Safe AI', name: 'Kim', email: 'kim@safe.example', lang: 'ko', product: 'other', message: '정상 문의입니다.' };
    const create = (over: Record<string, unknown> = {}) => s.api('/api/partners/inquiries', { method: 'POST', body: { ...base, ...over } });
    const normal = [
      { company: '한빛 "AI" (주)', name: '김민수', email: 'min@hanbit.example', lang: 'ko', product: 'k_culture_feed', message: '"K-컬처 검증 피드" 가격이 1,000달러 < 2,000달러인지 문의드립니다.\n작은따옴표 \'도 포함합니다.' },
      { company: "O'Brien & Co.", name: 'Jane "JJ" Doe', email: 'jane@sub.example', lang: 'en', product: 'evaluation', message: 'We\'re "evaluating" the API; is < pricing tier > available?' },
      { company: '星河科技（"测试"）', name: '李雷', email: 'lilei@xinghe.example', lang: 'zh', product: 'news_grounding', message: '咨询“新闻 Grounding API”的价格与接入方式。' },
      { company: 'SQL Guard', name: 'Choi', email: 'sql@guard.example', lang: 'ko', product: 'other', message: 'SQL 인젝션을 막기 위해 파라미터 바인딩과 감사 로그를 문의합니다.' },
      { company: 'Percent LLC', name: 'Park_Kim', email: 'park@percent.example', lang: 'ko', product: 'other', message: '할인 100% _ 경로 \\ 확인' },
    ];
    const created: number[] = [];
    for (const row of normal) { const r = await create(row); assert.equal(r.status, 200); created.push((await r.json() as any).id); }
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM partner_inquiries').get() as any).n, normal.length);
    const sqlSearch = await s.api('/api/admin/inquiries?q=' + encodeURIComponent("' OR 1=1 --"), { token: t.adminToken });
    assert.equal(sqlSearch.status, 200); assert.deepEqual((await sqlSearch.json() as any[]).map(x => x.id), []);
    const pctSearch = await s.api('/api/admin/inquiries?q=' + encodeURIComponent('%'), { token: t.adminToken });
    assert.deepEqual((await pctSearch.json() as any[]).map(x => x.id), [created[4]]);
    const underSearch = await s.api('/api/admin/inquiries?q=' + encodeURIComponent('_'), { token: t.adminToken });
    assert.deepEqual((await underSearch.json() as any[]).map(x => x.id), [created[4]]);
    const slashSearch = await s.api('/api/admin/inquiries?q=' + encodeURIComponent('\\'), { token: t.adminToken });
    assert.deepEqual((await slashSearch.json() as any[]).map(x => x.id), [created[4]]);
    for (const message of ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '<svg/onload=alert(1)>', '<!-- x -->', '제어\u0000문자']) {
      const r = await create({ message }); assert.equal(r.status, 400, message); assert.equal((await r.json()).error.code, 'INVALID');
    }
    /* SQL 문자열과 평범한 문의는 거절하지 않고 글자 그대로 저장한다 */
    for (const message of [...["' OR 1=1 --", "'; DROP TABLE partner_inquiries; --", "1' OR '1'='1", '" OR "1"="1"', "admin'--", 'UNION SELECT username, password FROM users', "1'; DELETE FROM partner_inquiries; --", 'SLEEP(5)', '1/**/OR/**/1=1', "' OR TRUE --", "'; WAITFOR DELAY '0:0:5' --", 'DROP TABLE partner_inquiries; --', 'DELETE FROM partner_inquiries WHERE id=1'], ...['We need true or false questions for evaluation.', '"APT." #1 on Billboard: how do you verify it?', '베타랩스(서울) -- 8주 실증 문의드립니다.', 'Our stack is JavaScript: React and Node.', 'facial expression (표정) 데이터도 있나요?']]) {
      const r = await create({ message }); assert.equal(r.status, 200, message);
      assert.equal((s.em.db.prepare('SELECT message FROM partner_inquiries WHERE id=?').get((await r.json() as any).id) as any).message, message);
    }
    assert.equal((s.em.db.prepare("SELECT count(*) n FROM sqlite_master WHERE type='table' AND name='partner_inquiries'").get() as any).n, 1);
    for (const over of [{ company: '<div>bad</div>' }, { name: 'a\nb' }, { company: 'x'.repeat(121) }, { name: 'x'.repeat(81) }, { message: 'x'.repeat(2001) }, { company: 1 }, { lang: {} }, { product: [] }]) {
      assert.equal((await create(over)).status, 400, JSON.stringify(over).slice(0, 40));
    }
    for (const email of ['bad?cc=evil@example.com', 'a..b@example.com', 'a@example', 'a@b.c']) assert.equal((await create({ email })).status, 400, email);
    const huge = await s.api('/api/partners/inquiries', { method: 'POST', body: { ...base, message: 'x'.repeat(70000) } });
    assert.equal(huge.status, 413); assert.equal((await huge.json()).error.code, 'TOO_LARGE');
    const wrongType = await s.call('/api/partners/inquiries', { method: 'POST', body: '{}', headers: { 'content-type': 'text/plain' } });
    assert.equal(wrongType.status, 415);
    const arrayBody = await s.call('/api/partners/inquiries', { method: 'POST', body: '[]', headers: { 'content-type': 'application/json' } });
    assert.equal(arrayBody.status, 400);
    const id = created[0], auditBefore = (s.em.db.prepare('SELECT count(*) n FROM audit_log').get() as any).n;
    for (const note of ['<script>alert(1)</script>', 'x'.repeat(1001), '제어\u0000']) {
      const r = await s.api(`/api/admin/inquiries/${id}/status`, { token: t.adminToken, body: { status: 'contacted', note } });
      assert.equal(r.status, 400, note.slice(0, 30));
    }
    assert.equal((s.em.db.prepare('SELECT status FROM partner_inquiries WHERE id=?').get(id) as any).status, 'new');
    assert.equal((s.em.db.prepare('SELECT count(*) n FROM audit_log').get() as any).n, auditBefore);
    assert.equal((await s.api('/api/admin/inquiries/999999999999999999999', { token: t.adminToken })).status, 400);
    assert.equal((await s.api('/api/admin/inquiries/0', { token: t.adminToken })).status, 400);
    assert.equal((await s.api(`/api/admin/inquiries/${id}/status`, { token: t.adminToken, body: { status: 'contacted', note: '정상 "메모"' } })).status, 200);
    const ts = '2026-12-30T00:00:00.000Z';
    s.em.db.prepare('INSERT INTO partner_inquiries(id,company,name,email,lang,product,message,status,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(99, '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', 'bypass@example.com', 'en', 'other', '<svg onload=alert(1)>', 'new', ts);
    const detail = await s.api('/api/admin/inquiries/99', { token: t.adminToken });
    assert.equal(detail.status, 200); const dj = await detail.json() as any;
    assert.equal(dj.company, '<script>alert(1)</script>'); assert.equal(dj.message, '<svg onload=alert(1)>');
    const bypassSearch = await s.api('/api/admin/inquiries?q=' + encodeURIComponent('<svg'), { token: t.adminToken });
    assert.equal(bypassSearch.status, 200); assert.deepEqual((await bypassSearch.json() as any[]).map(x => x.id), [99]);
    const audit = await s.api('/api/admin/audit', { token: t.adminToken });
    assert.equal((await audit.json() as any).check.ok, true);
  } finally { s.restore(); s.em.close(); }
});

test('LLM 문의 알림: 웹훅 한 번 호출, 고객 이메일·본문 제외, 알림 실패·예외에도 접수는 200', async () => {
  const s = await setup();
  try {
    const HOOK = 'https://hooks.slack.example/services/T000/B000/secret';
    const hooks: { method: string; headers: Headers; body: any }[] = [];
    let mode: 'ok' | 'fail' | 'throw' = 'ok';
    const base = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) === HOOK) {
        hooks.push({ method: init?.method ?? 'GET', headers: new Headers(init?.headers), body: JSON.parse(String(init?.body ?? '{}')) });
        if (mode === 'throw') throw new TypeError('network down');
        return new Response(mode === 'ok' ? 'ok' : 'invalid_payload', { status: mode === 'ok' ? 200 : 400 });
      }
      return base(input, init);
    }) as typeof fetch;
    const body = { company: 'Acme <LLM> & Co', name: 'Lee Hana', email: 'lee@acme.example', lang: 'en', product: 'news_grounding', message: 'Confidential trial request' };
    const count = () => Number((s.em.db.prepare('SELECT count(*) n FROM partner_inquiries').get() as any).n);

    // 비밀값 미설정: 알림을 보내지 않고 접수만 된다.
    assert.equal((await s.api('/api/partners/inquiries', { body })).status, 200);
    assert.equal(hooks.length, 0); assert.equal(count(), 1);

    // 설정 후: 접수 한 건에 웹훅 한 번, 본문에는 접수 번호·회사·상품·언어·관리자 링크만.
    s.env.INQUIRY_NOTIFY_WEBHOOK = HOOK;
    const r1 = await s.api('/api/partners/inquiries', { body }); assert.equal(r1.status, 200); const j1 = await r1.json() as any;
    assert.deepEqual(j1, { id: 2 });
    assert.equal(hooks.length, 1); assert.equal(hooks[0].method, 'POST'); assert.match(hooks[0].headers.get('content-type') ?? '', /^application\/json/);
    const text = String(hooks[0].body.text);
    assert.ok(text.includes('I-2'), text);
    assert.ok(text.includes('Acme &lt;LLM&gt; &amp; Co'), text);
    assert.ok(text.includes('뉴스 그라운딩 API') && text.includes('English'), text);
    assert.ok(text.includes('https://ainews.vibequant.cc/p/admin#inquiries'), text);
    const raw = JSON.stringify(hooks[0].body);
    assert.ok(!raw.includes('lee@acme.example') && !raw.includes('Confidential trial request') && !raw.includes('Lee Hana'), raw);
    assert.deepEqual(Object.keys(hooks[0].body), ['text']);

    // 웹훅이 400을 돌려줘도, 네트워크 예외가 나도 접수는 200이고 D1에 저장된다.
    mode = 'fail';
    assert.equal((await s.api('/api/partners/inquiries', { body })).status, 200); assert.equal(hooks.length, 2); assert.equal(count(), 3);
    mode = 'throw';
    assert.equal((await s.api('/api/partners/inquiries', { body })).status, 200); assert.equal(hooks.length, 3); assert.equal(count(), 4);

    // 접수가 거절되면 알림도 없다.
    mode = 'ok';
    assert.equal((await s.api('/api/partners/inquiries', { body: { ...body, product: 'unknown' } })).status, 400);
    assert.equal((await s.api('/api/partners/inquiries', { body: { ...body, email: 'bad' } })).status, 400);
    assert.equal(hooks.length, 3); assert.equal(count(), 4);

    // 잘못된 웹훅 값(URL 아님)은 조용히 무시한다.
    s.env.INQUIRY_NOTIFY_WEBHOOK = 'not a url';
    assert.equal((await s.api('/api/partners/inquiries', { body })).status, 200); assert.equal(hooks.length, 3); assert.equal(count(), 5);
    assert.equal(Number((s.em.db.prepare("SELECT count(*) n FROM audit_log WHERE action='partner.inquiry'").get() as any).n), 5);
  } finally { s.restore(); }
});

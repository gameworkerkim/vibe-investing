import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearJwksCache, hmacHex, supabaseApiHeaders, supabaseLogout, supabasePublishableKey, supabaseSecretKey, supabaseToken, verifySupabaseJwt, writeLoginLog } from '../src/worker_auth.ts';
import { makeTestKey, signTestJwt } from './jwt_helper.ts';

const URL_BASE = 'https://proj.supabase.co';
const ISSUER = `${URL_BASE}/auth/v1`;
const JWKS = `${ISSUER}/.well-known/jwks.json`;

test('Worker JWT: 서명, 만료, aud, iss, alg 검증', async () => {
  clearJwksCache();
  const { privateKey, publicJwk } = await makeTestKey();
  const now = Date.parse('2026-12-29T00:00:00Z'), nowSec = Math.floor(now / 1000);
  const base = { sub: '1b0e62c2-8a0e-4f5e-9d34-0e5b6b6a9f11', email: 'owner@example.test', aud: 'authenticated', iss: ISSUER, iat: nowSec, exp: nowSec + 3600 };
  const jwksFetch = (async (input: RequestInfo | URL) => {
    const u = String(input);
    if (u === JWKS) return Response.json({ keys: [publicJwk] });
    return new Response('not found', { status: 404 });
  }) as typeof fetch;
  const token = await signTestJwt(base, privateKey);
  const payload = await verifySupabaseJwt(token, { jwksUrl: JWKS, issuer: ISSUER, fetchImpl: jwksFetch, now: () => now });
  assert.equal(payload.email, 'owner@example.test');
  await assert.rejects(() => verifySupabaseJwt(token, { jwksUrl: JWKS, issuer: ISSUER, fetchImpl: jwksFetch, now: () => now + 3601_000 }), /JWT_EXPIRED/);
  const wrongAud = await signTestJwt({ ...base, aud: 'anon' }, privateKey);
  await assert.rejects(() => verifySupabaseJwt(wrongAud, { jwksUrl: JWKS, issuer: ISSUER, fetchImpl: jwksFetch, now: () => now }), /JWT_AUDIENCE/);
  const wrongIss = await signTestJwt({ ...base, iss: 'https://evil.example/auth/v1' }, privateKey);
  await assert.rejects(() => verifySupabaseJwt(wrongIss, { jwksUrl: JWKS, issuer: ISSUER, fetchImpl: jwksFetch, now: () => now }), /JWT_ISSUER/);
  const none = await signTestJwt(base, privateKey, { alg: 'none', kid: 'test-key', typ: 'JWT' });
  await assert.rejects(() => verifySupabaseJwt(none, { jwksUrl: JWKS, issuer: ISSUER, fetchImpl: jwksFetch, now: () => now }), /JWT_ALG/);
  const badSig = token.slice(0, -4) + (token.endsWith('AAAA') ? 'BBBB' : 'AAAA');
  await assert.rejects(() => verifySupabaseJwt(badSig, { jwksUrl: JWKS, issuer: ISSUER, fetchImpl: jwksFetch, now: () => now }), /JWT_SIGNATURE|JWT_INVALID/);
  const other = await makeTestKey('other');
  const otherToken = await signTestJwt(base, other.privateKey, { alg: 'ES256', kid: 'other', typ: 'JWT' });
  await assert.rejects(() => verifySupabaseJwt(otherToken, { jwksUrl: JWKS, issuer: ISSUER, fetchImpl: jwksFetch, now: () => now }), /JWT_KEY_NOT_FOUND/);
});

test('Worker 로그인 로그: 해시 저장과 실패 격리', async () => {
  const salt = 'unit-test-salt-value';
  const a = await hmacHex(salt, 'email:owner@example.test'), b = await hmacHex(salt, 'email:owner@example.test'), c = await hmacHex(salt, 'email:other@example.test');
  assert.equal(a, b); assert.notEqual(a, c); assert.equal(a.length, 64);
  let captured: { url: string; headers: Headers; body: string } | null = null;
  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    captured = { url: String(input), headers: new Headers(init?.headers), body: String(init?.body ?? '') };
    return new Response(null, { status: 201 });
  }) as typeof fetch;
  const env = { DB: {} as any, ASSETS: {} as any, SUPABASE_URL: URL_BASE, SUPABASE_SERVICE_ROLE_KEY: 'svc-secret-value', LOG_IP_HASH_SALT: salt };
  const ok = await writeLoginLog(env, { user_id: '1b0e62c2-8a0e-4f5e-9d34-0e5b6b6a9f11', email: 'owner@example.test', event: 'login_success', ip: '203.0.113.9', userAgent: 'TestAgent/1.0', reason: 'safe' }, mockFetch);
  assert.equal(ok, true); assert.ok(captured);
  assert.equal(captured!.url, `${URL_BASE}/rest/v1/login_logs`);
  assert.equal(captured!.headers.get('apikey'), 'svc-secret-value');
  const body = JSON.parse(captured!.body);
  assert.equal(body.event, 'login_success');
  assert.equal(body.email_hash, a);
  assert.ok(body.ip_hash && body.ip_hash !== '203.0.113.9' && !captured!.body.includes('203.0.113.9'));
  assert.ok(body.user_agent_hash && !captured!.body.includes('TestAgent/1.0'));
  assert.ok(!captured!.body.includes('owner@example.test'));
  assert.ok(!captured!.body.includes('svc-secret-value'));
  const noSecret = await writeLoginLog({ DB: {} as any, ASSETS: {} as any, SUPABASE_URL: URL_BASE }, { event: 'login_failed' }, mockFetch);
  assert.equal(noSecret, false);
});


test('Supabase API keys: 새 publishable/secret 키는 apikey만, 사용자 JWT는 Authorization Bearer, 레거시 JWT 키는 호환', async () => {
  const legacy = 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.legacy-signature';
  assert.deepEqual(supabaseApiHeaders('sb_publishable_unit'), { apikey: 'sb_publishable_unit' });
  assert.deepEqual(supabaseApiHeaders('sb_secret_unit'), { apikey: 'sb_secret_unit' });
  assert.deepEqual(supabaseApiHeaders('sb_publishable_unit', 'user.jwt.token'), { apikey: 'sb_publishable_unit', authorization: 'Bearer user.jwt.token' });
  assert.deepEqual(supabaseApiHeaders(legacy), { apikey: legacy, authorization: `Bearer ${legacy}` });
  assert.deepEqual(supabaseApiHeaders(legacy, 'user.jwt.token'), { apikey: legacy, authorization: 'Bearer user.jwt.token' });
  const envNew = { DB: {} as any, ASSETS: {} as any, SUPABASE_URL: 'https://proj.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_new', SUPABASE_SECRET_KEY: 'sb_secret_new', LOG_IP_HASH_SALT: 'salt' };
  assert.equal(supabasePublishableKey(envNew), 'sb_publishable_new');
  assert.equal(supabaseSecretKey(envNew), 'sb_secret_new');
  const calls: { url: string; headers: Headers }[] = [];
  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => { calls.push({ url: String(input), headers: new Headers(init?.headers) }); return Response.json({ access_token: 'token', refresh_token: 'refresh' }); }) as typeof fetch;
  await supabaseToken(envNew, 'password', { email: 'a@example.test', password: 'x' }, mockFetch);
  assert.equal(calls[0].headers.get('apikey'), 'sb_publishable_new');
  assert.equal(calls[0].headers.get('authorization'), null);
  await supabaseLogout(envNew, 'user.jwt.token', mockFetch);
  assert.equal(calls[1].headers.get('apikey'), 'sb_publishable_new');
  assert.equal(calls[1].headers.get('authorization'), 'Bearer user.jwt.token');
  let logCall: { headers: Headers; body: string } | null = null;
  const logFetch = (async (input: RequestInfo | URL, init?: RequestInit) => { logCall = { headers: new Headers(init?.headers), body: String(init?.body ?? '') }; return new Response(null, { status: 201 }); }) as typeof fetch;
  assert.equal(await writeLoginLog(envNew, { event: 'login_success', email: 'a@example.test' }, logFetch), true);
  assert.ok(logCall); assert.equal(logCall!.headers.get('apikey'), 'sb_secret_new'); assert.equal(logCall!.headers.get('authorization'), null);
  const envLegacy = { ...envNew, SUPABASE_PUBLISHABLE_KEY: '', SUPABASE_ANON_KEY: legacy, SUPABASE_SECRET_KEY: '', SUPABASE_SERVICE_ROLE_KEY: legacy };
  await supabaseToken(envLegacy, 'password', { email: 'a@example.test', password: 'x' }, mockFetch);
  assert.equal(calls[2].headers.get('apikey'), legacy);
  assert.equal(calls[2].headers.get('authorization'), `Bearer ${legacy}`);
  assert.equal(await writeLoginLog(envLegacy, { event: 'login_success' }, logFetch), true);
  assert.equal(logCall!.headers.get('apikey'), legacy); assert.equal(logCall!.headers.get('authorization'), `Bearer ${legacy}`);
});

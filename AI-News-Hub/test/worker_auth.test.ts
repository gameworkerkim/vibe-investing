import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearJwksCache, hmacHex, verifySupabaseJwt, writeLoginLog } from '../src/worker_auth.ts';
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

import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { makeServer } from '../src/server.ts';
import { setup } from './helpers.ts';

const EMAIL = 'owner@example.test', PW = 'test-password-123';
const x = setup();
x.s.setLocalCredential('admin1', 'admin', EMAIL, PW);
const srv = makeServer(x.s, false);
await new Promise<void>(r => srv.listen(0, '127.0.0.1', () => r()));
after(() => srv.close());
const base = () => `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
const call = async (path: string, body?: unknown, token?: string) => {
  const r = await fetch(base() + path, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, j: await r.json() as any };
};

test('HTTP: 이메일 로그인과 로그아웃', async () => {
  const bad = await call('/api/auth/login', { email: EMAIL, password: 'nope-nope-nope' });
  assert.equal(bad.status, 401); assert.equal(bad.j.error.code, 'LOGIN_FAILED');
  const ok = await call('/api/auth/login', { email: EMAIL, password: PW });
  assert.equal(ok.status, 200); assert.equal(ok.j.user.email, EMAIL); assert.ok(ok.j.token);
  assert.equal((await call('/api/me', undefined, ok.j.token)).status, 200);
  assert.equal((await call('/api/auth/logout', {}, ok.j.token)).status, 200);
  assert.equal((await call('/api/me', undefined, ok.j.token)).status, 401);
});

test('HTTP: 개발용 로그인은 닫혀 있고 이메일 로그인은 동작', async () => {
  assert.equal((await call('/api/dev/login', { handle: 'admin1' })).status, 404);
  const ok = await call('/api/auth/login', { email: EMAIL, password: PW });
  assert.equal(ok.status, 200);
});

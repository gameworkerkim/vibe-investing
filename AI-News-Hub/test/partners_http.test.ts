import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { makeServer } from '../src/server.ts';
import { setup } from './helpers.ts';

const x = setup(), srv = makeServer(x.s, true);
await new Promise<void>(r => srv.listen(0, '127.0.0.1', () => r()));
after(() => srv.close());
const base = () => `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
const call = async (path: string, body?: unknown, token?: string) => {
  const r = await fetch(base() + path, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const ct = r.headers.get('content-type') ?? '';
  return { status: r.status, ct, j: ct.includes('json') ? await r.json() as any : await r.text() };
};

test('HTTP: LLM 고객사 페이지와 3개 언어 리소스', async () => {
  const page = await call('/partners'), js = await call('/partners.js'), css = await call('/partners.css');
  assert.equal(page.status, 200); assert.match(page.ct, /text\/html/);
  assert.match(page.j, /id="lang"/); assert.match(page.j, /data-i18n="hero-title"/); assert.match(page.j, /viewport-fit=cover/);
  assert.equal(js.status, 200); assert.equal(css.status, 200);
  for (const l of ['ko', 'en', 'zh']) assert.match(js.j, new RegExp(`\\n  ${l}: \\{`));
});

test('HTTP: LLM 고객사 문의 API와 관리자 조회 권한', async () => {
  const body = { company: 'Acme LLM', name: 'Lee', email: 'lee@acme.example', lang: 'zh', product: 'news_grounding', message: 'We want to evaluate the grounding API.' };
  const r = await call('/api/partners/inquiries', body);
  assert.equal(r.status, 200); assert.ok(r.j.id > 0);
  assert.equal((await call('/api/admin/inquiries')).status, 401);
  const adm = (await call('/api/dev/login', { handle: 'admin1' })).j.token;
  const list = await call('/api/admin/inquiries', undefined, adm);
  assert.equal(list.status, 200); assert.equal(list.j[0].company, 'Acme LLM'); assert.equal(list.j[0].lang, 'zh');
  assert.equal((await call('/api/partners/inquiries', { ...body, email: 'bad' })).status, 400);
});

test('HTTP: 관리자 신규 조회 API', async () => {
  assert.equal((await call('/api/admin/sources')).status, 401);
  assert.equal((await call('/api/admin/users')).status, 401);
  assert.equal((await call('/api/admin/suggestions')).status, 401);
  assert.equal((await call('/api/admin/settings')).status, 401);
  const adm = (await call('/api/dev/login', { handle: 'admin1' })).j.token;
  for (const p of ['/api/admin/sources', '/api/admin/users', '/api/admin/suggestions', '/api/admin/settings']) assert.equal((await call(p, undefined, adm)).status, 200);
  assert.equal((await call('/api/admin/sources', undefined, (await call('/api/dev/login', { handle: 'mia' })).j.token)).status, 403);
  const queue = await call('/api/review/queue', undefined, adm);
  assert.equal(queue.status, 200);
});

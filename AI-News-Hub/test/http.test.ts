import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { makeServer } from '../src/server.ts';
import { setup } from './helpers.ts';
const x = setup(), srv = makeServer(x.s, true), closed = makeServer(x.s, false);
await Promise.all([srv, closed].map(v => new Promise<void>(r => v.listen(0, '127.0.0.1', () => r()))));
after(() => { srv.close(); closed.close(); });
const at = (v: typeof srv) => `http://127.0.0.1:${(v.address() as AddressInfo).port}`;
const call = async (path: string, body?: unknown, token?: string, base = at(srv)) => { const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, h: r.headers, j: await r.json() as any }; };
test('HTTP: 로그인부터 승인까지', async () => {
  const mia = (await call('/api/dev/login', { handle: 'mia' })).j.token, adm = (await call('/api/dev/login', { handle: 'admin1' })).j.token, art = (await call(`/api/articles/${x.a1}`)).j, c = art.claims[1];
  const p = await call(`/api/articles/${x.a1}/suggestions`, { claim_id: c.id, base_version: 1, type: 'number', proposed_text: '14개 도시다.', rationale: '공지', policy_ack: true, evidence: [{ url: 'https://official.example.com', grade: 'A' }] }, mia); assert.equal(p.status, 200);
  assert.equal((await call(`/api/review/suggestions/${p.j.id}/start`, {}, mia)).status, 403); await call(`/api/review/suggestions/${p.j.id}/start`, {}, adm);
  assert.equal((await call(`/api/review/suggestions/${p.j.id}/approve`, { checklist: { evidence: true, compare: true, harm: true }, reason: '확인' }, adm)).status, 200); assert.equal((await call('/api/me', undefined, mia)).j.points.pending, 250);
});
test('HTTP: 인증, 형식, 크기, 주소 보호', async () => {
  assert.equal((await call('/api/me')).status, 401); assert.equal((await call('/api/me', undefined, 'bad')).status, 401); assert.equal((await call('/api/admin/audit')).status, 401);
  assert.equal((await call('/api/dev/login', { handle: 'admin1' }, undefined, at(closed))).status, 404);
  assert.equal((await fetch(at(srv) + '/api/reports', { method: 'POST', body: 'x', headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await fetch(at(srv) + '/api/reports', { method: 'POST', body: '[1]', headers: { 'content-type': 'application/json' } })).status, 400);
  assert.equal((await call('/api/reports', { x: 'a'.repeat(70000) })).status, 413); assert.equal((await call('/..%2fsrc%2fdb.ts')).status, 404); assert.match((await call('/api/articles')).h.get('content-security-policy')!, /default-src 'self'/);
  const st = await new Promise(r => request({ port: (srv.address() as AddressInfo).port, host: '127.0.0.1', path: '/api/articles', headers: { host: 'evil.example' } }, q => { q.resume(); r(q.statusCode); }).end()); assert.equal(st, 421);
});

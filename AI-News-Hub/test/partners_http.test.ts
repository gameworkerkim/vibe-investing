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
  assert.match(page.j, /id="lang"/); assert.match(page.j, /data-i18n="hero-title"/); for (const l of ['ko', 'en', 'zh']) assert.match(page.j, new RegExp(`data-lang="${l}"`)); assert.match(page.j, /viewport-fit=cover/);
  assert.equal(js.status, 200); assert.equal(css.status, 200);
  for (const l of ['ko', 'en', 'zh']) assert.match(js.j, new RegExp(`\\n  ${l}: \\{`));
});

test('HTTP: LLM 가격표 6개 구간이 3개 언어에서 같은 금액이고 연 환산이 맞다', async () => {
  const page = (await call('/LLMLab')).j as string, js = (await call('/partners.js')).j as string;
  const blocks = js.split(/\n  (?=(?:ko|en|zh): \{)/).slice(1);
  assert.equal(blocks.length, 3);
  const num = (s: string) => Number(s.replace(/[^\d.]/g, ''));
  const want = [999.95, 4995, 9995, 29995, 49995, 99995];
  const keys = [...page.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]);
  for (const b of blocks) {
    const get = (k: string) => b.match(new RegExp(`(?:'${k}'|\\b${k}): '([^']*)'`))?.[1];
    for (const k of keys) assert.ok(get(k), `번역 없음: ${k}`);
    want.forEach((p, i) => {
      assert.equal(num(get(`row${i + 1}-price`)!), p);
      assert.equal(num(get(`row${i + 1}-year`)!), Math.round(p * 1200) / 100);
      const total = Math.round((p + num(get(`news${i + 1}-add`)!)) * 100) / 100;
      assert.equal(num(get(`news${i + 1}-total`)!), total);
      assert.equal(num(get(`news${i + 1}-year`)!), Math.round(total * 1200) / 100);
    });
  }
  assert.ok(want[5] * 12 * 0.9 >= 1_000_000);
});

test('HTTP: 소개 페이지 문구가 3개 언어에 모두 있다', async () => {
  const html = (await call('/teaser.html')).j as string;
  const { T, GAME, PAIRS } = await import('../public/teaser-i18n.js' as string);
  const keys = [...html.matchAll(/data-t="([^"]+)"/g)].map(m => m[1]);
  assert.ok(keys.length > 25);
  for (const l of ['ko', 'en', 'zh']) {
    for (const k of keys) assert.ok(T[l][k], `번역 없음: ${l} ${k}`);
    assert.deepEqual(Object.keys(T[l]), Object.keys(T.ko)); assert.equal(GAME[l].lines.length, 5); assert.equal(PAIRS[l].length, PAIRS.ko.length);
  }
  for (const f of ['/motion.js', '/teaser-i18n.js', '/flag-kr.svg', '/flag-us.svg', '/flag-cn.svg', '/terms/zh', '/privacy', '/privacy/en', '/privacy/zh']) assert.equal((await call(f)).status, 200);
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

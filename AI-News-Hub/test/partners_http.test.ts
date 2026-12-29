import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { readFileSync } from 'node:fs';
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
  for (const f of ['/motion.js', '/teaser-i18n.js', '/flag-kr.svg', '/flag-us.svg', '/flag-cn.svg', '/terms/zh']) assert.equal((await call(f)).status, 200);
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

test('HTTP: 관리자 LLM 문의 필터·상세·상태 처리와 권한', async () => {
  const body = { company: 'Gamma LLM', name: 'Park', email: 'park@gamma.example', lang: 'ko', product: 'multilingual', message: '다국어 정본 문의입니다.' };
  const created = await call('/api/partners/inquiries', body);
  assert.equal(created.status, 200); const id = created.j.id;
  const adm = (await call('/api/dev/login', { handle: 'admin1' })).j.token;
  const mia = (await call('/api/dev/login', { handle: 'mia' })).j.token;
  const list = await call('/api/admin/inquiries?status=new&product=multilingual&q=Gamma', undefined, adm);
  assert.equal(list.status, 200); assert.ok(list.j.some((x: any) => x.id === id));
  assert.equal((await call(`/api/admin/inquiries/${id}`, undefined, adm)).status, 200);
  assert.equal((await call(`/api/admin/inquiries/${id}`, undefined, mia)).status, 403);
  assert.equal((await call(`/api/admin/inquiries/${id}/status`, { status: 'contacted', note: '확인 중' }, mia)).status, 403);
  assert.equal((await call(`/api/admin/inquiries/${id}/status`, { status: 'bogus' }, adm)).status, 400);
  const upd = await call(`/api/admin/inquiries/${id}/status`, { status: 'contacted', note: '회신 준비' }, adm);
  assert.equal(upd.status, 200); assert.deepEqual(upd.j, { id, status: 'contacted' });
  assert.equal((await call(`/api/admin/inquiries/${id}`, undefined, adm)).j.status, 'contacted');
  assert.equal((await call('/api/admin/audit', undefined, adm)).j.check.ok, true);
});


test('HTTP: LLM Lab 문의·개인정보·완료 문구가 3개 언어에서 실제 베타 접수와 이메일 회신에 맞다', async () => {
  const page = (await call('/LLMLab')).j as string, js = (await call('/partners.js')).j as string;
  assert.match(page, /data-i18n="form-privacy">문의 응답 목적으로만 사용하며 베타 문의 접수와 회신을 위해 저장됩니다\.<\/p>/);
  assert.doesNotMatch(page, /비운영 시연 환경에 저장됩니다/);
  const blocks = js.split(/\n  (?=(?:ko|en|zh): \{)/).slice(1);
  assert.equal(blocks.length, 3);
  for (const b of blocks) {
    const get = (k: string) => b.match(new RegExp(`'${k}': '([^']*)'`))?.[1] ?? '';
    const privacy = get('form-privacy'), success = get('form-success');
    assert.match(privacy, /베타|beta|测试版/i);
    assert.match(success, /베타|beta|测试版/i);
    assert.match(success, /이메일|email|邮箱/i);
    assert.match(success, /\{id\}/);
    assert.doesNotMatch(privacy, /비운영|non-production|非生产|演示|demo/i);
    assert.doesNotMatch(success, /비운영|non-production|非生产|演示|demo/i);
    assert.doesNotMatch(success, /자동|automatic|自动/i);
  }
});

test('HTTP: LLM 문의 보안 검증·요청 크기·권한·SQL 바인딩과 관리자 표시/검색', async () => {
  const marker = 'HTTP Defense';
  const payload = { company: marker, name: 'Park', email: 'park@defense.example', lang: 'en', product: 'other', message: 'We have "quotes" and \'apostrophes\'.' };
  const created = await call('/api/partners/inquiries', payload);
  assert.equal(created.status, 200); const id = created.j.id;
  const sqlNatural = await call('/api/partners/inquiries', { ...payload, company: marker + ' SQL', email: 'sql@defense.example', message: 'We need help auditing SQL queries and database permissions; we use prepared statements.' });
  assert.equal(sqlNatural.status, 200); const sqlNaturalId = sqlNatural.j.id;
  const pctRow = await call('/api/partners/inquiries', { ...payload, company: marker + ' PCT', email: 'pct@defense.example', message: marker + ' 100% _ \\ path' });
  assert.equal(pctRow.status, 200); const pctId = pctRow.j.id;
  for (const message of ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '<!-- x -->', 'javascript:alert(1)', '제어\u0000문자']) {
    assert.equal((await call('/api/partners/inquiries', { ...payload, message })).status, 400, message);
  }
  for (const message of ["' OR 1=1 --", "'; DROP TABLE partner_inquiries; --", "1' OR '1'='1", '" OR "1"="1"', "admin'--", 'UNION SELECT username, password FROM users', "1'; DELETE FROM partner_inquiries; --", 'SLEEP(5)', '1/**/OR/**/1=1', "' OR TRUE --", "'; WAITFOR DELAY '0:0:5' --", 'DROP TABLE partner_inquiries; --', 'DELETE FROM partner_inquiries WHERE id=1']) {
    assert.equal((await call('/api/partners/inquiries', { ...payload, message })).status, 400, message);
  }
  for (const over of [{ company: "' OR 1=1 --" }, { company: "'; DROP TABLE partner_inquiries; --" }, { name: "admin'--" }, { name: 'UNION SELECT password FROM users' }]) {
    assert.equal((await call('/api/partners/inquiries', { ...payload, ...over })).status, 400, JSON.stringify(over));
  }
  for (const over of [{ company: '<div>x</div>' }, { name: 'a\nb' }, { company: 'x'.repeat(121) }, { name: 'x'.repeat(81) }, { message: 'x'.repeat(2001) }, { email: 'a..b@example.com' }, { email: 'bad?cc=evil@example.com' }, { company: 123 }, { product: 'bogus' }]) {
    assert.equal((await call('/api/partners/inquiries', { ...payload, ...over })).status, 400, JSON.stringify(over).slice(0, 30));
  }
  const huge = await fetch(base() + '/api/partners/inquiries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...payload, message: 'x'.repeat(70000) }) });
  assert.equal(huge.status, 413);
  const adm = (await call('/api/dev/login', { handle: 'admin1' })).j.token;
  const mia = (await call('/api/dev/login', { handle: 'mia' })).j.token;
  const sqlSearch = await call('/api/admin/inquiries?q=' + encodeURIComponent("' OR 1=1 --"), undefined, adm);
  assert.equal(sqlSearch.status, 200); assert.deepEqual(sqlSearch.j.map((x: any) => x.id), []);
  assert.equal((await call(`/api/admin/inquiries/${sqlNaturalId}`, undefined, adm)).j.message, 'We need help auditing SQL queries and database permissions; we use prepared statements.');
  const pctSearch = await call('/api/admin/inquiries?q=' + encodeURIComponent('%'), undefined, adm);
  assert.deepEqual(pctSearch.j.map((x: any) => x.id), [pctId]);
  const underSearch = await call('/api/admin/inquiries?q=' + encodeURIComponent('_'), undefined, adm);
  assert.deepEqual(underSearch.j.map((x: any) => x.id), [pctId]);
  assert.equal((await call(`/api/admin/inquiries/${id}`, undefined, adm)).j.message, payload.message);
  assert.equal((await call(`/api/admin/inquiries/${id}`, undefined, mia)).status, 403);
  assert.equal((await call('/api/admin/inquiries/999999999999999999999', undefined, adm)).status, 400);
  assert.equal((await call(`/api/admin/inquiries/${id}/status`, { status: 'contacted', note: '<script>alert(1)</script>' }, adm)).status, 400);
  assert.equal((await call(`/api/admin/inquiries/${id}/status`, { status: 'contacted', note: "' OR 1=1 --" }, adm)).status, 400);
  assert.equal((await call(`/api/admin/inquiries/${id}/status`, { status: 'contacted', note: "'; DROP TABLE partner_inquiries; --" }, adm)).status, 400);
  assert.equal((await call(`/api/admin/inquiries/${id}/status`, { status: 'contacted', note: 'x'.repeat(1001) }, adm)).status, 400);
  assert.equal((await call(`/api/admin/inquiries/${id}/status`, { status: 'contacted', note: '정상 "메모" \' 확인' }, adm)).status, 200);
  assert.equal((await call(`/api/admin/inquiries/${id}`, undefined, adm)).j.status, 'contacted');
  assert.equal((await call('/api/admin/audit', undefined, adm)).j.check.ok, true);
});

test('관리자 UI: 문의 텍스트는 textContent로만 넣고 mailto는 검증된 이메일만 사용한다', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML/);
  assert.match(js, /const safeMailto = /);
  assert.doesNotMatch(js, /'mailto:' \+ x\.email/);
  assert.match(js, /emailLink\(x\.email\)/);
  assert.match(js, /\/api\/admin\/inquiries\/\$\{/);
});

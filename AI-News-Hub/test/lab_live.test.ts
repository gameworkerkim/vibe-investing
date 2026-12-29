import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_INCLUDED } from '../src/worker_lab.ts';
import { entityIdFor } from '../src/lab_live.ts';
import { kstDay, kstMonth, seedLiveContent, setupLab } from './lab_helpers.ts';

test('Lab 실데이터: 2.4절 매핑 — 상태·정정·근거·철회·권리 종료가 스키마대로 나온다', async () => {
  const s = await setupLab(); seedLiveContent(s.em);
  const { secret: key } = await s.issue({ environment: 'live', tier: 'up_to_50m' });
  const c1 = await s.checked('GET', '/claims/{claim_id}', '/claims/clm_1', key, 200);
  assert.equal(c1.json.verification_status, 'announced'); assert.equal(c1.json.corrected, false); assert.equal(c1.json.correction, null);
  assert.equal(c1.json.evidence.length, 1); assert.equal(c1.json.evidence[0].grade, 'B'); assert.equal(c1.json.evidence[0].url, 'https://news.example.com/1');
  assert.equal(c1.json.attribution.source_name, '예시통신'); assert.deepEqual(c1.json.rights.permitted_uses, { search: true, display: true, training: false });
  assert.equal(c1.json.provenance.model, 'mock-model'); assert.equal(c1.headers.get('etag'), '"clm_1.v1"');
  assert.deepEqual(c1.json.entity_ids, [await entityIdFor('노바라인')]);
  await s.checked('GET', '/claims/{claim_id}', '/claims/clm_1', key, 304, { headers: { 'if-none-match': '"clm_1.v1"' } });
  const c3 = await s.checked('GET', '/claims/{claim_id}', '/claims/clm_3', key, 200);
  assert.equal(c3.json.verification_status, 'announced', 'corrected + grade A evidence → announced'); assert.equal(c3.json.corrected, true);
  assert.equal(c3.json.correction.previous_text, '노바라인은 12개 도시에서 공연한다.'); assert.equal(c3.json.correction.reason_code, 'factual_error'); assert.equal(c3.json.version, 2);
  assert.equal(c3.json.evidence.length, 2); assert.equal(c3.json.evidence[1].type, 'official_announcement'); assert.equal(c3.json.evidence[1].grade, 'A');
  const v3 = await s.checked('GET', '/claims/{claim_id}/versions', '/claims/clm_3/versions', key, 200);
  assert.deepEqual(v3.json.data.map((v: any) => [v.version, v.text, v.change_type, v.reason_code]), [[1, '노바라인은 12개 도시에서 공연한다.', 'claim.created', 'initial_publication'], [2, '노바라인은 14개 도시에서 공연한다.', 'claim.corrected', 'factual_error']]);
  const c4 = await s.checked('GET', '/claims/{claim_id}', '/claims/clm_4', key, 200);
  assert.equal(c4.json.verification_status, 'cross_checked', 'corrected + two independent grade B hosts → cross_checked'); assert.equal(c4.json.corrected, true);
  assert.equal(c4.json.evidence.length, 3); assert.equal(new Set(c4.json.evidence.map((e: any) => e.independence_group)).size, 3);
  for (const [id, why] of [['clm_2', 'unverified'], ['clm_6', 'corrected with one grade B host is held back'], ['clm_9', 'draft article'], ['clm_999', 'unknown'], ['clm_01', 'bad id']]) await s.checked('GET', '/claims/{claim_id}', `/claims/${id}`, key, 404, {}).catch(e => assert.fail(`${id} (${why}): ${e.message}`));
  const typo = s.em.db.prepare("SELECT type FROM suggestions WHERE id=3").get() as any; assert.equal(typo.type, 'typo');
  const gone7 = await s.checked('GET', '/claims/{claim_id}', '/claims/clm_7', key, 410);
  assert.equal(gone7.json.tombstone.state, 'retracted'); assert.equal(gone7.json.tombstone.required_action, 'stop_using'); assert.equal(gone7.json.tombstone.reason_code, 'editorial_retraction');
  const gone8 = await s.checked('GET', '/claims/{claim_id}', '/claims/clm_8', key, 410);
  assert.equal(gone8.json.tombstone.state, 'withdrawn'); assert.equal(gone8.json.tombstone.required_action, 'delete_copies'); assert.equal(gone8.json.tombstone.reason_code, 'rights_revoked');
  assert.equal((await s.lab('/api/v1/claims/clm_7/versions', { key })).json.data.length, 0, 'a retracted claim has no readable history');
  const a1 = await s.checked('GET', '/articles/{article_id}', '/articles/art_1', key, 200);
  assert.deepEqual(a1.json.claims.map((c: any) => c.id), ['clm_1', 'clm_3', 'clm_4'], 'unverified claims stay out of the article'); assert.equal(a1.json.corrected, true); assert.equal(a1.json.version, 3);
  assert.equal(a1.json.published_at, '2026-12-20T01:00:00.000Z'); assert.equal(a1.json.source_published_at, '2026-12-19T09:00:00.000Z'); assert.equal(a1.headers.get('etag'), '"art_1.v3"');
  const a2 = await s.checked('GET', '/articles/{article_id}', '/articles/art_2', key, 200);
  assert.deepEqual(a2.json.claims.map((c: any) => c.id), ['clm_5'], 'the held-back correction is not in the article either');
  assert.equal((await s.checked('GET', '/articles/{article_id}', '/articles/art_3', key, 410)).json.tombstone.kind, 'article');
  assert.equal((await s.checked('GET', '/articles/{article_id}', '/articles/art_4', key, 410)).json.tombstone.required_action, 'delete_copies');
  await s.checked('GET', '/articles/{article_id}', '/articles/art_5', key, 404);
  const ents = await s.checked('GET', '/entities', '/entities?q=' + encodeURIComponent('노바라인'), key, 200);
  assert.equal(ents.json.data.length, 1); assert.match(ents.json.data[0].id, /^ent_[0-9a-f]{20}$/); assert.equal(ents.json.data[0].names[0].text, '노바라인'); assert.equal(ents.json.data[0].type, 'artist');
  const entId = ents.json.data[0].id;
  const ent = await s.checked('GET', '/entities/{entity_id}', `/entities/${entId}`, key, 200); assert.equal(ent.json.updated_at, '2026-12-20T01:00:00.000Z');
  await s.checked('GET', '/entities/{entity_id}', '/entities/ent_88', key, 404, {});
  const ec = await s.checked('GET', '/entities/{entity_id}/claims', `/entities/${entId}/claims`, key, 200);
  assert.deepEqual(ec.json.data.map((c: any) => c.id), ['clm_1', 'clm_3', 'clm_4'], 'retracted and draft articles of the artist contribute nothing');
  const search = await s.checked('POST', '/search', '/search', key, 200, { body: { query: '노바라인 도시 공연', limit: 5 } });
  assert.equal(search.json.data[0].claim.id, 'clm_3'); assert.ok(search.json.data.every((h: any) => h.entity_ids.length === 1));
  const unknownWord = await s.checked('POST', '/search', '/search', key, 200, { body: { query: 'zzzz' } }); assert.deepEqual(unknownWord.json.data, []);
  const escaped = await s.checked('POST', '/search', '/search', key, 200, { body: { query: '100%_x' } }); assert.deepEqual(escaped.json.data, [], 'LIKE wildcards in the query are escaped');
});

test('Lab 실데이터: 고객 둘은 서로의 계정·사용량·키를 볼 수 없고, 과금 집계가 클라이언트의 계산과 정확히 맞는다', async () => {
  const s = await setupLab(); seedLiveContent(s.em);
  const a = await s.issue({ customer: '고객 A', environment: 'live', tier: 'up_to_50m' }), b = await s.issue({ customer: '고객 B', environment: 'live', tier: 'up_to_10m', overage_policy: 'block' });
  const a2 = await s.issue({ customer: '고객 A', environment: 'live', label: '둘째' });
  const calls: [string, number][] = [['/claims/clm_1', 200], ['/claims/clm_1', 304], ['/claims/clm_3', 200], ['/claims/clm_7', 410], ['/claims/clm_2', 404], ['/articles/art_1', 200], ['/entities?q=' + encodeURIComponent('하린'), 200], ['/claims/clm_1/versions', 200], ['/account', 200], ['/usage?month=' + kstMonth(s.clock.now), 200]];
  let billable = 0, unbilled = 0;
  for (const [path, want] of calls) {
    const r = await s.lab('/api/v1' + path, { key: a.secret, headers: want === 304 ? { 'if-none-match': '"clm_1.v1"' } : {} });
    assert.equal(r.status, want, path);
    if (r.status === 200 && !/^\/(account|usage)/.test(path)) billable++; else if (r.status < 400) unbilled++;
  }
  await s.lab('/api/v1/claims/clm_5', { key: a2.secret }); billable++;
  await s.lab('/api/v1/claims/clm_5', { key: b.secret });
  const usageA = await s.checked('GET', '/usage', '/usage?month=' + kstMonth(s.clock.now), a.secret, 200);
  assert.equal(usageA.json.totals.billable_queries, billable, 'exactly the 200 query-class answers are billed'); assert.equal(usageA.json.totals.unbilled_requests, unbilled, 'a /usage answer is counted after it is sent, so it does not include itself');
  assert.equal(usageA.json.included.queries, TIER_INCLUDED.up_to_50m); assert.equal(usageA.json.overage.queries, 0); assert.equal(usageA.json.days.length, 1); assert.equal(usageA.json.days[0].date, kstDay(s.clock.now));
  const usageB = await s.checked('GET', '/usage', '/usage?month=' + kstMonth(s.clock.now), b.secret, 200);
  assert.equal(usageB.json.totals.billable_queries, 1, 'customer B only sees its own query');
  const accA = await s.checked('GET', '/account', '/account', a.secret, 200), accB = await s.checked('GET', '/account', '/account', b.secret, 200);
  assert.equal(accA.json.environment, 'live'); assert.equal(accA.json.tier, 'up_to_50m'); assert.equal(accA.json.overage_policy, 'bill'); assert.equal(accA.json.limits.query_requests_per_minute, 300); assert.equal(accA.json.contract_scope.service, 'verified_feed');
  assert.equal(accB.json.overage_policy, 'block'); assert.equal(accB.json.included_per_month.queries, TIER_INCLUDED.up_to_10m); assert.notEqual(accA.json.customer_id, accB.json.customer_id);
  const keysA = await s.checked('GET', '/keys', '/keys', a.secret, 200); assert.deepEqual(keysA.json.data.map((k: any) => k.id).sort(), [a.id, a2.id].sort());
  assert.equal((await s.lab('/api/v1/keys', { key: b.secret })).json.data.length, 1);
  assert.equal((await s.lab(`/api/v1/keys/${a.id}`, { key: b.secret, method: 'DELETE' })).status, 404, 'B cannot revoke A');
  assert.equal((await s.lab('/api/v1/account', { key: a.secret })).status, 200);
  /* Usage log: one line per authenticated request, with the billed count and returned ids. */
  const log = await s.lab(`/api/v1/usage/logs/${kstDay(s.clock.now)}`, { key: a.secret });
  assert.equal(log.status, 200); assert.equal(log.headers.get('content-type'), 'application/gzip');
  const text = await new Response(new Blob([log.bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const events = text.trim().split('\n').map(l => JSON.parse(l));
  assert.equal(events.length, calls.length + 5, 'every answer of customer A before this download, errors and 304 included, is one event');
  assert.equal(events.reduce((n, e) => n + e.billable_count, 0), billable, 'the log adds up to the billed total');
  assert.ok(events.every(e => /^req_/.test(e.request_id) && e.channel === 'api' && [a.id, a2.id].includes(e.key_id) && Array.isArray(e.items)));
  assert.ok(events.some(e => e.operation === 'getClaim' && e.items.includes('clm_1.v1') && e.billable_count === 1));
  assert.ok(events.some(e => e.operation === 'gone' && e.status_code === 410 && e.billable_count === 0));
  assert.equal((await s.lab('/api/v1/usage/logs/2099-01-01', { key: a.secret })).status, 404);
  assert.equal((await s.lab('/api/v1/usage/logs/' + kstDay(s.clock.now), { key: a.secret, headers: {} })).status, 200);
});

test('Lab 분당 제한: 구간별 조회 한도와 관리 호출 30회를 넘기면 429와 Retry-After, 429는 집계되지 않는다', async () => {
  const s = await setupLab({ now: Date.UTC(2026, 11, 30, 12, 0, 10) }); seedLiveContent(s.em);
  const a = await s.issue({ customer: '한도 고객', environment: 'live', tier: 'up_to_10m' }), t = await s.issue({ customer: '시험 고객', environment: 'test' });
  for (let i = 0; i < 30; i++) assert.equal((await s.lab('/api/v1/account', { key: a.secret })).status, 200, `management call ${i + 1}`);
  const limited = await s.checked('GET', '/account', '/account', a.secret, 429);
  assert.equal(limited.json.error.code, 'RATE_LIMITED'); assert.equal(limited.json.error.retryable, true); assert.equal(limited.headers.get('retry-after'), '50');
  assert.equal((await s.lab('/api/v1/claims/clm_1', { key: a.secret })).status, 200, 'query class has its own counter');
  for (let i = 1; i < 60; i++) assert.equal((await s.lab('/api/v1/claims/clm_1', { key: a.secret })).status, 200, `query call ${i + 1}`);
  assert.equal((await s.lab('/api/v1/claims/clm_1', { key: a.secret })).status, 429, 'up_to_10m allows 60 query calls a minute');
  s.clock.now += 60_000;
  assert.equal((await s.lab('/api/v1/account', { key: a.secret })).status, 200, 'the next minute starts fresh');
  const usage = (await s.lab('/api/v1/usage?month=' + kstMonth(s.clock.now), { key: a.secret })).json.totals;
  assert.equal(usage.billable_queries, 60); assert.equal(usage.unbilled_requests, 31, '429 answers are neither billed nor counted');
  assert.equal(s.em.db.prepare("SELECT count(*) n FROM lab_usage_events WHERE status_code=429").get()!.n, 0);
  for (let i = 0; i < 60; i++) await s.lab('/api/v1/entities/ent_88', { key: t.secret });
  assert.equal((await s.lab('/api/v1/entities/ent_88', { key: t.secret })).status, 429, 'test keys share the limits');
  assert.equal(s.em.db.prepare("SELECT count(*) n FROM lab_rate_minutes").get()!.n <= 4, true, 'old minute rows are swept');
});

test('Lab 포함량 차단: block 고객은 월 포함량에 닿으면 403 VOLUME_CAP_REACHED, bill 고객과 시험 키는 계속 응답한다', async () => {
  const s = await setupLab(); seedLiveContent(s.em);
  const block = await s.issue({ customer: '차단 고객', environment: 'live', tier: 'up_to_10m', overage_policy: 'block' }), bill = await s.issue({ customer: '과금 고객', environment: 'live', tier: 'up_to_10m' }), t = await s.issue({ customer: '시험 고객' });
  const row = (id: string) => s.em.db.prepare('SELECT id FROM lab_api_keys WHERE public_id=?').get(id) as any;
  for (const k of [block, bill]) s.em.db.prepare('INSERT INTO lab_usage_daily(key_id,date,billable_queries) VALUES(?,?,?)').run(row(k.id).id, kstDay(s.clock.now), TIER_INCLUDED.up_to_10m - 1);
  assert.equal((await s.lab('/api/v1/claims/clm_1', { key: block.secret })).status, 200, 'the last included query answers');
  const capped = await s.checked('GET', '/claims/{claim_id}', '/claims/clm_1', block.secret, 403);
  assert.equal(capped.json.error.code, 'VOLUME_CAP_REACHED');
  assert.equal((await s.lab('/api/v1/account', { key: block.secret })).status, 200, 'management calls still answer');
  const u = (await s.lab('/api/v1/usage?month=' + kstMonth(s.clock.now), { key: block.secret })).json;
  assert.equal(u.totals.billable_queries, TIER_INCLUDED.up_to_10m); assert.equal(u.overage.queries, 0);
  assert.equal((await s.lab('/api/v1/claims/clm_1', { key: bill.secret })).status, 200);
  assert.equal((await s.lab('/api/v1/claims/clm_1', { key: bill.secret })).status, 200, 'bill customers go over and are billed');
  assert.equal((await s.lab('/api/v1/usage?month=' + kstMonth(s.clock.now), { key: bill.secret })).json.overage.queries, 1);
  s.em.db.prepare('INSERT INTO lab_usage_daily(key_id,date,billable_queries) VALUES(?,?,?)').run(row(t.id).id, kstDay(s.clock.now), 10 ** 9);
  assert.equal((await s.lab('/api/v1/entities/ent_88', { key: t.secret })).status, 200, 'test keys are never capped');
});

test('Lab 키 회전: Idempotency-Key 필수, 같은 요청은 비밀값 없이 재생, 다른 요청은 422, 진행 중은 409, 겹침 0은 즉시 해지', async () => {
  const s = await setupLab(); seedLiveContent(s.em);
  const a = await s.issue({ customer: '회전 고객', environment: 'live', tier: 'up_to_50m', expires_in_days: 30 }), other = await s.issue({ customer: '남', environment: 'live' });
  const idem = { 'idempotency-key': 'rot-0001-abcdefghijkl' };
  assert.equal((await s.lab(`/api/v1/keys/${a.id}/rotate`, { key: a.secret, body: { overlap_seconds: 3600 } })).json.error.code, 'INVALID_PARAMETER', 'header required');
  assert.equal((await s.lab(`/api/v1/keys/${a.id}/rotate`, { key: a.secret, body: { overlap_seconds: 3600 }, headers: { 'idempotency-key': 'short' } })).status, 400);
  assert.equal((await s.lab(`/api/v1/keys/${a.id}/rotate`, { key: a.secret, body: { overlap_seconds: -1 }, headers: idem })).status, 400);
  assert.equal((await s.lab(`/api/v1/keys/${a.id}/rotate`, { key: a.secret, body: { overlap_seconds: 1, extra: true }, headers: { 'idempotency-key': 'rot-0002-abcdefghijkl' } })).status, 400);
  assert.equal((await s.lab(`/api/v1/keys/${other.id}/rotate`, { key: a.secret, body: { overlap_seconds: 0 }, headers: { 'idempotency-key': 'rot-0003-abcdefghijkl' } })).status, 404, 'another customer\'s key is invisible');
  const first = await s.checked('POST', '/keys/{key_id}/rotate', `/keys/${a.id}/rotate`, a.secret, 201, { body: { overlap_seconds: 3600 }, headers: idem });
  assert.match(first.json.secret, /^anh_live_[A-Za-z0-9_-]{43}$/); assert.equal(first.json.replaces.key_id, a.id); assert.deepEqual(first.json.scopes, ['feed:read', 'usage:read', 'keys:manage']); assert.equal(first.json.environment, 'live');
  assert.equal(first.json.replaces.expires_at, new Date(s.clock.now + 3600_000).toISOString()); assert.equal(first.json.expires_at, new Date(s.clock.now + 30 * 86400_000).toISOString(), 'the new key gets the old key\'s lifetime');
  assert.equal((await s.lab('/api/v1/account', { key: a.secret })).status, 200, 'the old key still works during the overlap');
  assert.equal((await s.lab('/api/v1/account', { key: first.json.secret })).status, 200);
  const replay = await s.checked('POST', '/keys/{key_id}/rotate', `/keys/${a.id}/rotate`, a.secret, 201, { body: { overlap_seconds: 3600 }, headers: idem });
  assert.equal(replay.json.secret, null); assert.equal(replay.json.id, first.json.id); assert.equal(replay.headers.get('idempotency-replayed'), 'true');
  assert.equal((await s.lab('/api/v1/keys', { key: a.secret })).json.data.length, 2, 'the replay did not create a third key');
  const reused = await s.checked('POST', '/keys/{key_id}/rotate', `/keys/${a.id}/rotate`, a.secret, 422, { body: { overlap_seconds: 7200 }, headers: idem });
  assert.equal(reused.json.error.code, 'IDEMPOTENCY_KEY_REUSED');
  s.em.db.prepare("INSERT INTO lab_idempotency(customer_id,idem_key,request_hash,status,created_at) VALUES((SELECT customer_id FROM lab_api_keys WHERE public_id=?),'rot-0004-abcdefghijkl',?,'in_progress',?)").run(a.id, 'f'.repeat(64), new Date(s.clock.now).toISOString());
  const busy = await s.lab(`/api/v1/keys/${a.id}/rotate`, { key: a.secret, body: { overlap_seconds: 0 }, headers: { 'idempotency-key': 'rot-0004-abcdefghijkl' } });
  assert.ok([409, 422].includes(busy.status), 'a running first call blocks the second');
  s.clock.now += 3601_000;
  assert.equal((await s.lab('/api/v1/account', { key: a.secret })).status, 401, 'the old key expired after the overlap');
  const newKey = first.json.secret as string;
  const hard = await s.checked('POST', '/keys/{key_id}/rotate', `/keys/${first.json.id}/rotate`, newKey, 201, { body: { overlap_seconds: 0 }, headers: { 'idempotency-key': 'rot-0005-abcdefghijkl' } });
  assert.equal((await s.lab('/api/v1/account', { key: newKey })).status, 401, 'overlap 0 revokes the old key at once');
  assert.equal((await s.lab('/api/v1/account', { key: hard.json.secret })).status, 200);
  s.clock.now += 25 * 3600_000;
  const late = await s.lab(`/api/v1/keys/${first.json.id}/rotate`, { key: hard.json.secret, body: { overlap_seconds: 3600 }, headers: idem });
  assert.equal(late.status, 404, 'after 24 hours the Idempotency-Key is free again and the request runs: the replaced key is gone');
  const dump = JSON.stringify(s.em.db.prepare('SELECT * FROM lab_idempotency').all()) + JSON.stringify(s.em.db.prepare('SELECT * FROM lab_api_keys').all());
  for (const sec of [a.secret, first.json.secret, hard.json.secret]) assert.ok(!dump.includes(sec), 'no secret is stored');
});

test('Lab D1 질의 수: 결과가 1건이든 수십 건이든 요청당 질의 수가 같다', async () => {
  const s = await setupLab(); seedLiveContent(s.em);
  const run = (sql: string, ...p: unknown[]) => s.em.db.prepare(sql).run(...p as any[]);
  for (let i = 0; i < 40; i++) {
    run("INSERT INTO articles(id,source_id,source_url,title,lang,topic,artist,source_published_at,generated_at,model,status,version,created_at) VALUES(?,1,?,?,'ko','K-POP','다수','2026-12-19T09:00:00Z','2026-12-20T01:00:00.000Z','mock-model','published',1,'2026-12-20T01:00:00.000Z')", 100 + i, `https://news.example.com/${100 + i}`, `기사 ${i}`);
    run("INSERT INTO article_versions(article_id,version,claims_json,reason,actor_id,created_at) VALUES(?,1,'[]','AI 초안을 검토 후 게시',1,'2026-12-20T01:00:00.000Z')", 100 + i);
    run("INSERT INTO claims(id,article_id,seq,text,version,status,checked_at) VALUES(?,?,1,?,1,'announced','2026-12-20T01:00:00.000Z')", 100 + i, 100 + i, `다수 문장 ${i} 공연 도시`);
  }
  const { secret: key } = await s.issue({ environment: 'live', tier: 'global' });
  const real = s.env.DB, counter = { n: 0 };
  (s.env as any).DB = new Proxy(real, { get(t, p) { if (p === 'prepare') return (sql: string) => { counter.n++; return t.prepare(sql); }; const v = (t as any)[p]; return typeof v === 'function' ? v.bind(t) : v; } });
  const count = async (path: string, body?: unknown) => { counter.n = 0; const r = await s.lab('/api/v1' + path, { key, body }); assert.equal(r.status, 200, path); return { n: counter.n, items: Array.isArray(r.json.data) ? r.json.data.length : r.json.claims?.length ?? 1 }; };
  const one = await count(`/entities/${await entityIdFor('하린')}/claims`), many = await count(`/entities/${await entityIdFor('다수')}/claims?limit=100`);
  assert.equal(one.items, 1); assert.equal(many.items, 40); assert.equal(one.n, many.n, `entity claims: ${one.n} vs ${many.n} queries`);
  const s1 = await count('/search', { query: '하린 솔로' }), s40 = await count('/search', { query: '공연 도시', limit: 20 });
  assert.ok(s40.items >= 20); assert.equal(s1.n, s40.n, `search: ${s1.n} vs ${s40.n} queries`);
  const a1 = await count('/articles/art_2'), a40 = await count('/articles/art_1');
  assert.equal(a1.n, a40.n);
  assert.ok(many.n <= 10, `entity claims use ${many.n} queries`);
});

test('Lab 관리자: 실데이터 키 발급은 구간·초과 정책을 기록하고, 고객당 활성 키 10개와 입력값을 검사한다', async () => {
  const s = await setupLab();
  const bad = async (body: Record<string, unknown>, why: string) => { const r = await s.admin('/api/admin/lab/keys', { customer: '검사 고객', label: 'x', scopes: ['feed:read'], ...body }); assert.equal(r.status, 400, why + ': ' + JSON.stringify(r.json)); };
  await bad({ environment: 'prod' }, 'environment'); await bad({ environment: 'live', tier: 'platinum' }, 'tier'); await bad({ environment: 'live', overage_policy: 'warn' }, 'policy'); await bad({ expires_in_days: 366 }, 'expiry');
  const first = await s.issue({ customer: '계약 고객', environment: 'live', tier: 'up_to_100m', overage_policy: 'block' });
  assert.equal(first.environment, 'live'); assert.match(first.secret, /^anh_live_/); assert.equal(first.customer.tier, 'up_to_100m'); assert.equal(first.customer.overage_policy, 'block');
  const second = await s.issue({ customer: '계약 고객', environment: 'live', tier: 'global', overage_policy: 'bill', label: '변경' });
  assert.equal(second.customer.tier, 'global', 'naming other terms on a live issue updates the customer');
  const audit = s.em.db.prepare("SELECT action,detail FROM audit_log WHERE action IN('lab.customer.update','lab.key.create') ORDER BY id").all() as any[];
  assert.deepEqual(audit.map(a => a.action), ['lab.key.create', 'lab.customer.update', 'lab.key.create']);
  assert.deepEqual(JSON.parse(audit[1].detail).to, { tier: 'global', overage_policy: 'bill' });
  const quiet = await s.issue({ customer: '계약 고객', environment: 'live', label: '조건 없이' });
  assert.equal(quiet.customer.tier, 'global', 'an issue without terms keeps the customer\'s terms');
  assert.equal((await s.lab('/api/v1/account', { key: quiet.secret })).json.tier, 'global');
  for (let i = 3; i < 10; i++) await s.issue({ customer: '계약 고객', environment: 'live', label: `k${i}` });
  const eleventh = await s.admin('/api/admin/lab/keys', { customer: '계약 고객', label: '11', scopes: ['feed:read'], environment: 'live' });
  assert.equal(eleventh.status, 400); assert.match(eleventh.json.error.message, /10개/);
  assert.equal((await s.admin('/api/admin/lab/keys', { customer: '계약 고객', label: 't', scopes: ['feed:read'], environment: 'test' })).status, 200, 'the limit is per environment');
  const list = await s.admin('/api/admin/lab/keys');
  assert.equal(list.json.keys.filter((k: any) => k.environment === 'live').length, 10); assert.equal(list.json.customers[0].overage_policy, 'bill');
  const live = list.json.keys.find((k: any) => k.environment === 'live');
  assert.ok(!('secret' in live) && live.prefix.startsWith('anh_live_'));
});

test('Lab 샘플 이전: /api/public/sample-claims가 파트너 페이지의 샘플을 주고, 옛 주소는 Deprecation·Sunset·Link를 보낸다', async () => {
  const s = await setupLab(); seedLiveContent(s.em);
  const fresh = await s.lab('/api/public/sample-claims');
  assert.equal(fresh.status, 200); assert.ok(Array.isArray(fresh.json) && fresh.json.length >= 1 && fresh.json.length <= 20); assert.equal(fresh.headers.get('cache-control'), 'public, max-age=300');
  assert.deepEqual(Object.keys(fresh.json[0]).sort(), ['claim_id', 'correction_history', 'language', 'license', 'sources', 'status', 'supersedes', 'value', 'version', 'checked_at'].sort());
  const legacy = await s.lab('/api/v1/claims');
  assert.equal(legacy.status, 200); assert.equal(legacy.headers.get('deprecation'), 'true'); assert.equal(legacy.headers.get('sunset'), 'Fri, 31 Dec 2027 00:00:00 GMT'); assert.match(legacy.headers.get('link') ?? '', /successor-version/);
  assert.deepEqual(legacy.json.map((c: any) => c.claim_id), fresh.json.map((c: any) => c.claim_id));
  assert.ok(/fetch\('\/api\/public\/sample-claims'/.test((await import('node:fs')).readFileSync(new URL('../public/partners.js', import.meta.url), 'utf8')));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { A, B, CHECK, approve, fails, prop, setup } from './helpers.ts';

test('흐름: 제안, 승인, 새 버전, 포인트 예정과 확정', () => {
  const x = setup(), { s } = x, { id } = prop(s, x.mia, x.a1);
  approve(s, x.admin, id);
  const a = s.article(null, x.a1);
  assert.equal(a.status, 'corrected'); assert.equal(a.version, 2); assert.equal(a.claims[1].status, 'corrected'); assert.equal(a.claims[1].version, 2);
  assert.equal(a.history[0].suggestion_id, id); assert.match(a.history[0].old_text, /12개/);
  assert.deepEqual({ ...s.balance(x.mia.id) }, { pending: 250, confirmed: 0 });
  assert.equal(s.confirmDue(x.admin).confirmed, 0); x.tick(24 * 7);
  assert.equal(s.confirmDue(x.admin).confirmed, 1); assert.equal(s.confirmDue(x.admin).confirmed, 0);
  assert.deepEqual({ ...s.balance(x.mia.id) }, { pending: 0, confirmed: 250 });
  assert.deepEqual(s.me(x.mia).notifications.map(n => /승인|배지/.exec(n.message)?.[0]), ["배지", "승인"]);
});
test('상태: 두 번 승인해도 한 번만 반영하고 지급', () => {
  const x = setup(), { id } = prop(x.s, x.mia, x.a1); approve(x.s, x.admin, id);
  fails(() => x.s.review(x.admin, id, 'approve', CHECK), 'BAD_STATE'); fails(() => x.s.review(x.admin, id, 'start', {}), 'BAD_STATE');
  assert.equal(x.s.balance(x.mia.id).pending, 250); assert.equal(x.s.article(null, x.a1).version, 2);
});
test('상태: 네 프로세스가 동시에 승인해도 한 번만 반영', async () => {
  const p = join(mkdtempSync(join(tmpdir(), 'kv-')), 't.sqlite'), x = setup(p), { id } = prop(x.s, x.mia, x.a1), at = Date.now() + 1500;
  x.s.review(x.admin, id, 'start', {});
  const out = await Promise.all([1, 2, 3, 4].map(() => new Promise<string>((ok, no) => execFile(process.execPath, ['--no-warnings', 'test/approve-worker.ts', p, String(id), String(at)], (e, o) => e ? no(e) : ok(o.trim())))));
  assert.deepEqual(out.sort(), ['BAD_STATE', 'BAD_STATE', 'BAD_STATE', 'OK']); assert.equal(x.s.ledger(x.admin).length, 1); assert.equal(x.s.article(null, x.a1).version, 2); assert.equal(x.s.verifyAudit().ok, true);
});
test('상태: 검토 중 문장이 바뀌면 승인을 막는다', () => {
  const x = setup(), p1 = prop(x.s, x.mia, x.a1), p2 = prop(x.s, x.jihun, x.a1); approve(x.s, x.admin, p1.id);
  x.s.review(x.admin, p2.id, 'start', {}); assert.equal(x.s.reviewDetail(x.admin, p2.id).stale, true);
  fails(() => x.s.review(x.admin, p2.id, 'approve', CHECK), 'STALE_BASE'); assert.equal(x.s.balance(x.jihun.id).pending, 0);
  assert.equal(x.s.reviewDetail(x.admin, p2.id).status, 'in_review');
  fails(() => prop(x.s, x.jihun, x.a1, { base_version: 1 }), 'STALE_BASE');
});
test('상태: 기사 전이와 게시 조건', () => {
  const x = setup(), { s, admin } = x, base = { title: '제목', lang: 'ko', topic: 'K-POP', source_published_at: '2026-12-26T00:00:00Z', notes: '한 문장이다.' };
  const id = s.addArticle(admin, { ...base, source_id: 2, source_url: 'https://unknown.example.org/1' }).id, ok = { checklist: { duplicate: true, source: true, risk: true } };
  fails(() => s.articleAction(admin, id, 'publish', ok), 'BAD_STATE'); s.articleAction(admin, id, 'submit', {});
  fails(() => s.articleAction(admin, id, 'publish', ok), 'RIGHTS_UNCONFIRMED');
  fails(() => s.articleAction(admin, id, 'hold', {}), 'INVALID'); s.articleAction(admin, id, 'hold', { reason: '권리 확인' }); s.articleAction(admin, id, 'resume', {}); s.articleAction(admin, id, 'reject', { reason: '권리 없음' });
  fails(() => s.addArticle(admin, { ...base, source_id: 1, source_url: 'https://news.example.com/1' }), 'DUPLICATE_SOURCE');
  const d = s.addArticle(admin, { ...base, source_id: 1, source_url: 'https://news.example.com/9' }).id; s.articleAction(admin, d, 'submit', {}); fails(() => s.articleAction(admin, d, 'publish', {}), 'INVALID');
  fails(() => s.articleAction(admin, d, 'constructor', {}), 'NOT_FOUND');
});
test('권한: 역할별 차단과 본인 결정 차단', () => {
  const x = setup(), { s } = x, crit = prop(s, x.mia, x.a1).id;
  fails(() => prop(s, null as any, x.a1), 'LOGIN_REQUIRED'); fails(() => s.queue(x.mia), 'FORBIDDEN'); fails(() => s.ledger(x.rev), 'FORBIDDEN'); fails(() => s.dashboard(x.rev), 'FORBIDDEN');
  fails(() => s.articleAction(x.rev, x.a1, 'retract', { reason: 'x' }), 'FORBIDDEN'); fails(() => s.listArticles({ scope: 'all' }, x.rev), 'FORBIDDEN');
  s.review(x.rev, crit, 'start', {}); for (const k of ['approve', 'reject', 'hold']) fails(() => s.review(x.rev, crit, k, CHECK), 'FORBIDDEN');
  const own = prop(s, x.admin, x.a1).id; fails(() => s.review(x.admin, own, 'start', {}), 'FORBIDDEN');
  const maj = prop(s, x.jihun, x.a1, { type: 'work' }).id; approve(s, x.rev, maj);
});
test('이의 제기: 기한, 새 근거, 1회, 다른 결정자', () => {
  const x = setup(), { s } = x, rej = (u = x.mia) => { const id = prop(s, u, x.a1).id; s.review(x.admin, id, 'start', {}); s.review(x.admin, id, 'reject', { reason: '근거 부족' }); return id; };
  const id = rej(), ap = { reason: '새 공지가 있습니다.', evidence: [A(900)] };
  fails(() => s.appeal(x.jihun, id, ap), 'FORBIDDEN'); fails(() => s.appeal(x.mia, id, { reason: '다시' }), 'INVALID');
  s.appeal(x.mia, id, ap); fails(() => s.review(x.admin, id, 'overturn', CHECK), 'FORBIDDEN'); s.review(x.admin2, id, 'overturn', CHECK);
  assert.equal(s.balance(x.mia.id).pending, 250);
  const id2 = rej(x.jihun); s.appeal(x.jihun, id2, { ...ap, evidence: [A(901)] }); s.review(x.admin2, id2, 'uphold', { reason: '기존 판단 유지' }); fails(() => s.appeal(x.jihun, id2, { ...ap, evidence: [A(902)] }), 'BAD_STATE');
  const id3 = rej(x.jihun); x.tick(24 * 7 + 1); fails(() => s.appeal(x.jihun, id3, { ...ap, evidence: [A(903)] }), 'APPEAL_EXPIRED');
});
test('근거: 등급과 독립성, 일정은 A 필수', () => {
  const x = setup(), { s } = x, go = (type: string, evidence: any[], extra = {}) => { const id = prop(s, evidence.length > 1 ? x.mia : x.jihun, x.a1, { type, evidence }).id; s.review(x.admin, id, 'start', {}); return () => s.review(x.admin, id, 'approve', { ...CHECK, ...extra }); };
  fails(() => prop(s, x.mia, x.a1, { evidence: [] }), 'INVALID');
  fails(go('number', [B('one.example')]), 'EVIDENCE_REQUIRED'); fails(go('number', [{ url: 'https://fan.example/1', grade: 'C' }]), 'EVIDENCE_REQUIRED');
  fails(go('number', [B('one.example'), { url: 'https://www.one.example/2', grade: 'B' }]), 'EVIDENCE_REQUIRED');
  fails(go('number', [B('one.example'), B('two.example')]), 'INVALID'); fails(go('schedule', [B('one.example'), B('two.example')], { independent_confirmed: true }), 'EVIDENCE_REQUIRED');
  go('number', [B('one.example'), B('two.example')], { independent_confirmed: true })(); assert.equal(s.balance(x.mia.id).pending, 200);
});
test('근거: 위험한 주소와 잘못된 입력을 거부', () => {
  const x = setup();
  for (const url of ['javascript:alert(1)', 'data:text/html,x', 'https://a:b@example.com/', 'abc']) fails(() => prop(x.s, x.mia, x.a1, { evidence: [{ url, grade: 'A' }] }), 'INVALID');
  fails(() => prop(x.s, x.mia, x.a1, { type: '__proto__' }), 'INVALID'); fails(() => prop(x.s, x.mia, x.a1, { policy_ack: false }), 'INVALID'); fails(() => prop(x.s, x.mia, x.a1, { proposed_text: 'x'.repeat(1001) }), 'INVALID');
  assert.equal(x.db.get('SELECT count(*) n FROM suggestions')!.n, 0);
});
test('보류: 제안자가 근거를 보완하고 재검토', () => {
  const x = setup(), { s } = x, id = prop(s, x.mia, x.a1, { evidence: [B('one.example')] }).id;
  fails(() => s.addEvidence(x.mia, id, { evidence: [A(50)] }), 'BAD_STATE'); s.review(x.admin, id, 'start', {}); s.review(x.admin, id, 'hold', { reason: '공식 근거 필요' });
  fails(() => s.addEvidence(x.jihun, id, { evidence: [A(50)] }), 'FORBIDDEN'); s.addEvidence(x.mia, id, { evidence: [A(50)] }); approve(s, x.admin, id);
});
test('어뷰징: 중복, 하루 한도, 동시 제출, 정지', () => {
  const x = setup(), { s } = x, t = '노바라인은 내년 봄 14개 도시에서 첫 월드투어를 연다.';
  prop(s, x.mia, x.a1, { proposed_text: t }); fails(() => prop(s, x.jihun, x.a1, { proposed_text: '노바라인은 내년 봄 14개 도시에서 첫 월드투어를 연다' }), 'DUPLICATE_SUGGESTION');
  assert.deepEqual(s.queue(x.admin)[0].flags, []); prop(s, x.jihun, x.a1); prop(s, x.yuki, x.a1); assert.deepEqual(s.queue(x.admin)[0].flags, ['동시 제출']);
  for (let i = 0; i < 4; i++) prop(s, x.mia, x.a1); fails(() => prop(s, x.mia, x.a1), 'DAILY_LIMIT'); x.tick(12); prop(s, x.mia, x.a1);
  const { token } = s.login('jihun'); s.suspend(x.admin, x.jihun.id, { reason: '허위 계정' }); fails(() => s.auth(token), 'SESSION_EXPIRED'); fails(() => prop(s, s.row('users', x.jihun.id) as any, x.a1), 'SUSPENDED');
});
test('포인트: 대조 그룹 미지급, 하루 상한, 검토자에게 그룹 비공개', () => {
  const x = setup(), { s } = x; const y = prop(s, x.yuki, x.a1).id; const d = JSON.stringify([s.queue(x.rev), s.reviewDetail(x.rev, y)]); assert.doesNotMatch(d, /cohort|control|yuki/);
  approve(s, x.admin, y); assert.equal(s.balance(x.yuki.id).pending, 0);
  for (let i = 0; i < 3; i++) approve(s, x.admin, prop(s, x.mia, x.a1).id); assert.equal(s.balance(x.mia.id).pending, 500);
  assert.ok(s.auditList(x.admin).rows.some(r => r.action === 'points.capped'));
});
test('포인트: 되돌림은 예정과 확정을 각각 회수', () => {
  for (const wait of [false, true]) {
    const x = setup(), { s } = x, id = prop(s, x.mia, x.a1).id; approve(s, x.admin, id); if (wait) { x.tick(24 * 8); s.confirmDue(x.admin); }
    s.revert(x.admin, id, { reason: '잘못된 승인' }); assert.deepEqual({ ...s.balance(x.mia.id) }, { pending: 0, confirmed: 0 }); assert.match(s.article(null, x.a1).claims[1].text, /12개/);
    x.tick(24 * 8); assert.equal(s.confirmDue(x.admin).confirmed, 0); fails(() => s.revert(x.admin, id, { reason: '다시' }), 'BAD_STATE');
  }
});
test('포인트: 조정은 잔액, 중복, 본인을 확인', () => {
  const x = setup(), { s } = x, r = { user_id: x.mia.id, reason: '보정', request_id: 'request-1' };
  fails(() => s.adjust(x.admin, { ...r, amount: -1 }), 'INSUFFICIENT'); s.adjust(x.admin, { ...r, amount: 50 }); fails(() => s.adjust(x.admin, { ...r, amount: 50 }), 'DUPLICATE_REQUEST');
  fails(() => s.adjust(x.admin, { ...r, amount: 1.5, request_id: 'request-2' }), 'INVALID'); fails(() => s.adjust(x.admin, { ...r, user_id: x.admin.id, amount: 5, request_id: 'request-3' }), 'FORBIDDEN'); assert.equal(s.balance(x.mia.id).confirmed, 50);
});
test('기록: 원장, 감사, 버전은 수정할 수 없고 변조를 찾는다', () => {
  const x = setup(), { s, db } = x; approve(s, x.admin, prop(s, x.mia, x.a1).id);
  for (const t of ['point_ledger', 'audit_log', 'article_versions']) { assert.throws(() => db.run(`DELETE FROM ${t}`), /append-only/); assert.throws(() => db.run(`UPDATE ${t} SET created_at=created_at`), /append-only/); }
  assert.equal(s.verifyAudit().ok, true); db.raw.exec("DROP TRIGGER audit_log_no_update; UPDATE audit_log SET detail='{}' WHERE id=3"); assert.deepEqual([s.verifyAudit().ok, s.verifyAudit().broken_at], [false, 3]);
});
test('기록: 처리 중 실패하면 전체를 되돌린다', () => {
  const x = setup(), { s } = x, id = prop(s, x.mia, x.a1).id; s.review(x.admin, id, 'start', {}); s.award = () => { throw new Error('저장 실패'); };
  assert.throws(() => s.review(x.admin, id, 'approve', CHECK), /저장 실패/); assert.equal(s.article(null, x.a1).version, 1); assert.equal(s.reviewDetail(x.admin, id).status, 'in_review'); assert.equal(s.verifyAudit().ok, true);
});
test('공개 범위: 초안, 미확인, 철회 비노출과 API 항목', () => {
  const x = setup(), { s } = x; assert.equal(s.publicClaims().length, 2); approve(s, x.admin, prop(s, x.mia, x.a1).id);
  const c = s.publicClaims().find(r => r.status === 'corrected')!; for (const k of ['claim_id', 'sources', 'checked_at', 'language', 'version', 'status', 'correction_history']) assert.ok(k in c, k);
  assert.match(c.supersedes, /12개/); assert.deepEqual(c.license, { search: true, training: false }); assert.doesNotMatch(JSON.stringify(c), /mia/);
  s.articleAction(x.admin, x.a1, 'retract', { reason: '권리 요청' }); fails(() => s.article(null, x.a1), 'NOT_FOUND'); assert.equal(s.listArticles({}).length, 1); assert.equal(s.publicClaims().length, 1);
});
test('신고: 접수, 중복 차단, 처리 사유', () => {
  const x = setup(), { s } = x, r = { target_type: 'article', target_id: x.a1, category: 'privacy', detail: '사생활 내용' }, { id } = s.report(x.mia, r);
  fails(() => s.report(x.mia, r), 'DUPLICATE_REPORT'); assert.equal(s.dashboard(x.admin).high_reports, 1); fails(() => s.resolveReport(x.admin, id, {}), 'INVALID'); s.resolveReport(x.admin, id, { resolution: '해당 없음' }); fails(() => s.resolveReport(x.admin, id, { resolution: 'x' }), 'BAD_STATE');
});
test('지표: 그룹별 제출률, 승인율, 재방문율, 소요 시간', () => {
  const x = setup(), { s } = x; assert.equal(s.metrics(x.admin).points.submit_rate, null);
  s.article(x.mia, x.a1); s.article(x.jihun, x.a1); s.article(x.yuki, x.a1); const id = prop(s, x.mia, x.a1).id; x.tick(5); approve(s, x.admin, id, { recurrence: true }); x.tick(24); s.article(x.mia, x.a1);
  const m = s.metrics(x.admin); assert.deepEqual(m.points, { viewers: 2, suggestions: 1, submit_rate: 0.5, evidence_rate: 1, approval_rate: 1, revisit_rate: 0.5, median_fix_hours: 5, recurrence_rate: 1 }); assert.equal(m.control.submit_rate, 0);
});
const many = (x: ReturnType<typeof setup>, u: any, art: number, n: number, extra = {}) => { const ids: number[] = []; for (let i = 0; i < n; i++) { const { id } = prop(x.s, u, art, { seq: 0, ...extra }); approve(x.s, x.admin, id); ids.push(id); x.tick(24); } return ids; };
const got = (x: ReturnType<typeof setup>, u: any) => x.s.badges(u.id).filter(b => b.earned).map(b => b.key);
test('배지: 경계값, 오탈자 제외, 분야와 언어 조건', () => {
  const x = setup(), { s } = x; many(x, x.mia, x.a1, 1, { type: 'typo', evidence: [] }); assert.deepEqual(got(x, x.mia), []);
  many(x, x.mia, x.a1, 4); assert.deepEqual(got(x, x.mia), ['first']); many(x, x.mia, 2, 1); assert.deepEqual(got(x, x.mia), ['first', 'checker']);
  many(x, x.mia, 2, 8); assert.equal(s.badges(x.mia.id)[2].progress, 9); many(x, x.mia, 2, 1); assert.deepEqual(got(x, x.mia), ['first', 'checker', 'culture']);
  const en = s.addArticle(x.admin, { source_id: x.src, source_url: 'https://news.example.com/en', title: 'Tour', lang: 'en', topic: 'K-POP', source_published_at: '2026-12-26T00:00:00Z', notes: 'A tour was announced.' }).id;
  s.articleAction(x.admin, en, 'submit', {}); s.articleAction(x.admin, en, 'publish', { checklist: { duplicate: true, source: true, risk: true } }); many(x, x.mia, en, 1); assert.equal(got(x, x.mia).length, 4);
});
test('배지: 승인 취소 시 다시 계산, 알림 1회, 포인트와 독립', () => {
  const x = setup(), { s } = x, [id] = many(x, x.yuki, x.a1, 1); assert.deepEqual(got(x, x.yuki), ['first']); assert.equal(s.balance(x.yuki.id).pending, 0);
  many(x, x.yuki, 2, 1); assert.equal(s.me(x.yuki).notifications.filter(n => n.message.includes('첫 정정')).length, 1);
  const y = setup(), [k] = many(y, y.mia, y.a1, 1); y.s.revert(y.admin, k, { reason: '잘못된 승인' }); assert.deepEqual(got(y, y.mia), []); assert.match(y.s.me(y.mia).notifications[0].message, /조건이 풀렸습니다/); assert.equal(id, 1);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup, fails, prop, approve, CHECK } from './helpers.ts';

test('관리자: 출처, 구성원, 설정, 승인 제안 조회', () => {
  const x = setup();
  for (const fn of ['adminSources', 'adminUsers', 'adminSettings', 'adminSuggestions', 'listInquiries']) {
    fails(() => (x.s as any)[fn](x.mia), 'FORBIDDEN');
  }
  const src = x.s.adminSources(x.admin), users = x.s.adminUsers(x.admin), set = x.s.adminSettings(x.admin);
  assert.equal(src.length, 2);
  assert.equal(src.find(s => s.name === '예시통신').articles, 2);
  assert.equal(src.find(s => !s.rights_confirmed).rights_confirmed, 0);
  assert.equal(users.length, 6);
  assert.equal(users.find(u => u.handle === 'admin1').role, 'admin');
  assert.equal(set.policy.base, 200);
  assert.equal(set.badges.length, 4);
  const p = prop(x.s, x.mia, x.a1); approve(x.s, x.admin, p.id);
  const aps = x.s.adminSuggestions(x.admin);
  assert.equal(aps.length, 1);
  assert.equal(aps[0].status, 'approved');
  assert.equal(aps[0].title, '노바라인, 첫 월드투어 일정 공개');
});

test('LLM 고객사 문의: 검증, 저장, 감사 기록, 관리자 조회', () => {
  const x = setup();
  const body = { company: 'Example AI', name: 'Kim', email: 'kim@example.com', lang: 'en', product: 'k_culture_feed', message: 'Interested in the 8-week pilot.' };
  const { id } = x.s.createInquiry(body);
  assert.ok(id > 0);
  const rows = x.s.listInquiries(x.admin);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].company, 'Example AI');
  assert.equal(rows[0].lang, 'en');
  assert.equal(rows[0].status, 'new');
  assert.equal(x.s.verifyAudit().ok, true);
  assert.ok(x.s.auditList(x.admin).rows.some(r => r.action === 'partner.inquiry'));
  fails(() => x.s.createInquiry({ ...body, email: 'not-an-email' }), 'INVALID');
  fails(() => x.s.createInquiry({ ...body, product: 'unknown' }), 'INVALID');
  fails(() => x.s.createInquiry({ ...body, company: '' }), 'INVALID');
  const fallback = x.s.createInquiry({ ...body, lang: 'jp' });
  assert.equal(x.s.listInquiries(x.admin).find(r => r.id === fallback.id).lang, 'ko');
});

test('관리자: 이용 정지 대상은 활성 계정이고 본인은 정지 불가', () => {
  const x = setup();
  fails(() => x.s.suspend(x.admin, x.admin.id, { reason: 'test' }), 'INVALID');
  x.s.suspend(x.admin, x.mia.id, { reason: '중복 제출 확인' });
  assert.equal(x.s.adminUsers(x.admin).find(u => u.id === x.mia.id).status, 'suspended');
  const suspended = x.s.auth(x.s.login('mia').token);
  fails(() => x.s.suggest(suspended, x.a1, { claim_id: x.s.article(null, x.a1).claims[0].id, base_version: 1, type: 'fact', proposed_text: 'x', rationale: 'y', policy_ack: true }), 'SUSPENDED');
});

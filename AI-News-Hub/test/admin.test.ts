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

test('LLM 문의 처리: 상태 변경, 필터, 권한, 입력 검증, 감사 기록', () => {
  const x = setup();
  const body = { company: 'Beta LLM', name: 'Lee', email: 'Lee@Beta.example', lang: 'zh', product: 'evaluation', message: '평가 서비스 문의입니다.' };
  const { id } = x.s.createInquiry(body);
  const { id: id2 } = x.s.createInquiry({ ...body, company: 'Alpha AI', email: 'kim@alpha.example', lang: 'en', product: 'k_culture_feed', message: 'We want a trial.' });
  assert.equal(x.s.listInquiries(x.admin, { product: 'evaluation' })[0].id, id);
  assert.equal(x.s.listInquiries(x.admin, { lang: 'en' })[0].id, id2);
  assert.equal(x.s.listInquiries(x.admin, { status: 'new' }).length, 2);
  assert.equal(x.s.listInquiries(x.admin, { q: 'Beta' })[0].id, id);
  assert.equal(x.s.getInquiry(x.admin, id).email, 'lee@beta.example');
  fails(() => x.s.listInquiries(x.mia, {}), 'FORBIDDEN');
  fails(() => x.s.getInquiry(x.mia, id), 'FORBIDDEN');
  fails(() => x.s.getInquiry(x.admin, 999), 'NOT_FOUND');
  fails(() => x.s.updateInquiryStatus(x.mia, id, { status: 'contacted' }), 'FORBIDDEN');
  fails(() => x.s.updateInquiryStatus(x.admin, id, { status: 'bogus' }), 'INVALID');
  fails(() => x.s.updateInquiryStatus(x.admin, id, { status: 'closed', note: 'x'.repeat(1001) }), 'INVALID');
  fails(() => x.s.updateInquiryStatus(x.admin, 999, { status: 'closed' }), 'NOT_FOUND');
  fails(() => x.s.listInquiries(x.admin, { status: 'bogus' }), 'INVALID');
  fails(() => x.s.listInquiries(x.admin, { product: 'bogus' }), 'INVALID');
  fails(() => x.s.listInquiries(x.admin, { lang: 'jp' }), 'INVALID');
  /* 바뀐 것이 없는 저장은 거절되고 감사 로그에도 남지 않는다 */
  fails(() => x.s.updateInquiryStatus(x.admin, id, { status: 'new' }), 'INVALID');
  fails(() => x.s.updateInquiryStatus(x.admin, id, { status: 'new', note: '   ' }), 'INVALID');
  assert.equal(x.s.auditList(x.admin).rows.filter(r => r.action === 'partner.inquiry.status').length, 0);
  assert.deepEqual(x.s.updateInquiryStatus(x.admin, id, { status: 'contacted', note: '이메일 답변 준비' }), { id, status: 'contacted' });
  assert.equal(x.s.getInquiry(x.admin, id).status, 'contacted');
  const audits = x.s.auditList(x.admin).rows.filter(r => r.action === 'partner.inquiry.status');
  assert.equal(audits.length, 1); assert.equal(audits[0].target, `inquiry:${id}`);
  const detail = JSON.parse(audits[0].detail);
  assert.equal(detail.from, 'new'); assert.equal(detail.to, 'contacted'); assert.equal(detail.note, '이메일 답변 준비');
  assert.equal(x.s.listInquiries(x.admin, { status: 'contacted' }).length, 1);
  /* 같은 상태라도 메모가 있으면 기록으로 남긴다 */
  assert.deepEqual(x.s.updateInquiryStatus(x.admin, id, { status: 'contacted', note: '두 번째 연락' }), { id, status: 'contacted' });
  assert.equal(x.s.auditList(x.admin).rows.filter(r => r.action === 'partner.inquiry.status').length, 2);
  fails(() => x.s.createInquiry({ ...body, email: 'bad?cc=evil@example.com' }), 'INVALID');
});

test('LLM 문의 보안: 정상 한·영·중·인용부호·특수문자·SQL 관련 자연어 저장과 검색', () => {
  const x = setup();
  const samples = [
    { company: '한빛 "AI" (주)', name: '김민수', email: 'min@hanbit.example', lang: 'ko', product: 'k_culture_feed', message: '"K-컬처 검증 피드" 가격이 1,000달러 < 2,000달러인지 문의드립니다.\n작은따옴표 \'도 포함합니다.' },
    { company: "O'Brien & Co.", name: 'Jane "JJ" Doe', email: 'jane.one+tag@sub-beta.example', lang: 'en', product: 'evaluation', message: 'We\'re "evaluating" the API; is < pricing tier > available? Our team needs help auditing SQL queries and database permissions.' },
    { company: '星河科技（"测试"）', name: '李雷', email: 'lilei@xinghe.example', lang: 'zh', product: 'news_grounding', message: '咨询“新闻 Grounding API”的价格与接入方式；我们希望了解 SQL 注入防护和数据库安全方案。' },
    { company: 'SQL Guard', name: 'Choi', email: 'sql@guard.example', lang: 'ko', product: 'other', message: 'SQL 인젝션을 막기 위해 파라미터 바인딩과 감사 로그를 문의합니다.' },
    { company: 'Percent LLC', name: 'Park_Kim', email: 'park@percent.example', lang: 'ko', product: 'other', message: '할인 100% _ 경로 \\ 확인' },
  ];
  const ids = samples.map(s => x.s.createInquiry(s).id);
  assert.equal(x.s.listInquiries(x.admin).length, samples.length);
  for (let i = 0; i < samples.length; i++) {
    const row = x.s.getInquiry(x.admin, ids[i]);
    assert.equal(row.company, samples[i].company);
    assert.equal(row.name, samples[i].name);
    assert.equal(row.email, samples[i].email);
    assert.equal(row.message, samples[i].message);
  }
  assert.deepEqual(x.s.listInquiries(x.admin, { q: "' OR 1=1 --" }).map(r => r.id), []);
  assert.deepEqual(x.s.listInquiries(x.admin, { q: '%' }).map(r => r.id), [ids[4]]);
  assert.deepEqual(x.s.listInquiries(x.admin, { q: '_' }).map(r => r.id), [ids[4]]);
  assert.deepEqual(x.s.listInquiries(x.admin, { q: '\\' }).map(r => r.id), [ids[4]]);
  assert.equal((x.db.get('SELECT count(*) n FROM partner_inquiries') as any).n, samples.length);
  assert.equal(x.s.verifyAudit().ok, true);
});

test('LLM 문의 검증: 실행 코드·마크업·제어문자·과다 입력·타입 거절과 우회 데이터의 안전한 조회', () => {
  const x = setup();
  const ok = { company: 'Safe AI', name: 'Kim', email: 'kim@safe.example', lang: 'ko', product: 'other', message: '정상 문의입니다.' };
  const badTexts = [
    '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '<svg/onload=alert(1)>',
    '<iframe src="https://evil.example"></iframe>', '<!-- comment -->', '<div onclick="alert(1)">x</div>',
    'data:text/html,<script>alert(1)</script>', '<custom onerror=alert(1)>',
    '제어\u0000문자', '제어\u0007문자', '제어\u001b문자',
  ];
  for (const message of badTexts) fails(() => x.s.createInquiry({ ...ok, message }), 'INVALID');
  const sqliTexts = [
    "' OR 1=1 --", "'; DROP TABLE partner_inquiries; --", "1' OR '1'='1", '" OR "1"="1"',
    "admin'--", 'UNION SELECT username, password FROM users', "1'; DELETE FROM partner_inquiries; --",
    'SLEEP(5)', '1 OR 1=1', '1/**/OR/**/1=1', "' OR TRUE --", "'; WAITFOR DELAY '0:0:5' --", 'DROP TABLE partner_inquiries; --', 'DELETE FROM partner_inquiries WHERE id=1',
  ];
  /* SQL 문자열은 실행되지 않고 글자 그대로 저장된다 */
  { const y = setup(); for (const message of sqliTexts) { const { id } = y.s.createInquiry({ ...ok, message }); assert.equal(y.s.getInquiry(y.admin, id).message, message); }
    assert.equal(y.s.listInquiries(y.admin).length, sqliTexts.length); assert.equal(y.s.auditList(y.admin).check.ok, true);
    for (const message of ['We need true or false questions for evaluation.', '"APT." #1 on Billboard: how do you verify it?', '베타랩스(서울) -- 8주 실증 문의드립니다.', 'Our stack is JavaScript: React and Node.', 'facial expression (표정) 데이터도 있나요?']) assert.equal(y.s.getInquiry(y.admin, y.s.createInquiry({ ...ok, message }).id).message, message);
    for (const [email, saved] of [["o'brien@example.com"], ['kim_@example.com'], ['a+b@example.co.kr'], ['kim@한국.kr', 'kim@xn--3e0b707e.kr']]) assert.equal(y.s.getInquiry(y.admin, y.s.createInquiry({ ...ok, email }).id).email, saved ?? email); }
  for (const company of ['<script>alert(1)</script>', 'a\nb', 'a\tb', 'x\u0000y']) fails(() => x.s.createInquiry({ ...ok, company }), 'INVALID');
  for (const name of ['<img src=x onerror=alert(1)>', 'a\nb']) fails(() => x.s.createInquiry({ ...ok, name }), 'INVALID');
  fails(() => x.s.createInquiry({ ...ok, company: 'x'.repeat(121) }), 'INVALID');
  fails(() => x.s.createInquiry({ ...ok, name: 'x'.repeat(81) }), 'INVALID');
  fails(() => x.s.createInquiry({ ...ok, email: 'x'.repeat(190) + '@example.com' }), 'INVALID');
  fails(() => x.s.createInquiry({ ...ok, message: 'x'.repeat(2001) }), 'INVALID');
  fails(() => x.s.createInquiry({ ...ok, company: 123 as any }), 'INVALID');
  fails(() => x.s.createInquiry({ ...ok, name: {} as any }), 'INVALID');
  fails(() => x.s.createInquiry({ ...ok, message: ['x'] as any }), 'INVALID');
  fails(() => x.s.createInquiry({ ...ok, lang: { ko: true } as any }), 'INVALID');
  fails(() => x.s.createInquiry({ ...ok, product: 1 as any }), 'INVALID');
  for (const email of ['bad?cc=evil@example.com', 'a..b@example.com', '.a@example.com', 'a@-example.com', 'a@example', 'a@b.c', 'a b@example.com', 'a@example..com']) {
    fails(() => x.s.createInquiry({ ...ok, email }), 'INVALID');
  }
  assert.equal(x.s.listInquiries(x.admin).length, 0);
  const { id } = x.s.createInquiry({ ...ok, message: '줄1\n줄2\t탭' });
  assert.equal(x.s.getInquiry(x.admin, id).message, '줄1\n줄2\t탭');
  const auditBefore = x.s.auditList(x.admin).rows.length;
  fails(() => x.s.updateInquiryStatus(x.admin, id, { status: 'contacted', note: '<script>alert(1)</script>' }), 'INVALID');
  fails(() => x.s.updateInquiryStatus(x.admin, id, { status: 'contacted', note: 'x'.repeat(1001) }), 'INVALID');
  fails(() => x.s.updateInquiryStatus(x.admin, id, { status: 'contacted', note: 1 as any }), 'INVALID');
  fails(() => x.s.updateInquiryStatus(x.admin, id, { status: 1 as any }), 'INVALID');
  fails(() => x.s.updateInquiryStatus(x.admin, id, { status: 'closed', note: '제어\u0000' }), 'INVALID');
  assert.equal(x.s.getInquiry(x.admin, id).status, 'new');
  assert.equal(x.s.auditList(x.admin).rows.length, auditBefore);
  fails(() => x.s.listInquiries(x.admin, { q: 'x'.repeat(101) }), 'INVALID');
  fails(() => x.s.getInquiry(x.admin, 0), 'INVALID');
  fails(() => x.s.updateInquiryStatus(x.admin, 1e20, { status: 'closed' }), 'INVALID');
  assert.deepEqual(x.s.updateInquiryStatus(x.admin, id, { status: 'contacted', note: 'SQL 문의 검토 후 "회신" 준비' }), { id, status: 'contacted' });
  assert.equal(x.s.getInquiry(x.admin, id).status, 'contacted');
  const detail = JSON.parse(x.s.auditList(x.admin).rows.find(r => r.action === 'partner.inquiry.status')!.detail);
  assert.equal(detail.note, 'SQL 문의 검토 후 "회신" 준비');
  const ts = '2026-12-30T00:00:00.000Z', bypassId = 99;
  x.db.run('INSERT INTO partner_inquiries(id,company,name,email,lang,product,message,status,created_at) VALUES(?,?,?,?,?,?,?,?,?)',
    bypassId, '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', 'bypass@example.com', 'en', 'other', '<svg onload=alert(1)>', 'new', ts);
  const bypass = x.s.getInquiry(x.admin, bypassId);
  assert.equal(bypass.company, '<script>alert(1)</script>');
  assert.equal(bypass.name, '<img src=x onerror=alert(1)>');
  assert.equal(bypass.message, '<svg onload=alert(1)>');
  assert.deepEqual(x.s.listInquiries(x.admin, { q: '<svg' }).map(r => r.id), [bypassId]);
  assert.equal(x.s.verifyAudit().ok, true);
});

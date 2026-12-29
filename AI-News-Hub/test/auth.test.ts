import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup, fails } from './helpers.ts';

const EMAIL = 'owner@example.test', PW = 'test-password-123';

test('로컬 이메일 인증: 자격 증명 저장, 로그인, 로그아웃', () => {
  const x = setup();
  const r = x.s.setLocalCredential('admin1', 'admin', EMAIL, PW);
  assert.equal(r.handle, 'admin1');
  const row = x.db.get('SELECT password_hash FROM local_credentials WHERE email=?', EMAIL)!;
  assert.match(row.password_hash, /^scrypt\$/);
  assert.ok(!row.password_hash.includes(PW));
  assert.equal(x.db.get('SELECT * FROM local_credentials WHERE password_hash=?', PW), undefined);
  const login = x.s.loginWithPassword(EMAIL.toUpperCase(), PW);
  assert.ok(login.token.length >= 32);
  assert.equal(login.user.role, 'admin');
  assert.equal(login.user.email, EMAIL);
  const u = x.s.auth(login.token);
  assert.equal(u?.handle, 'admin1');
  assert.equal(x.s.me(u).email, EMAIL);
  assert.ok(x.s.auditList(x.admin).rows.some(a => a.action === 'auth.login'));
  assert.deepEqual(x.s.logout(u), { ok: true });
  fails(() => x.s.auth(login.token), 'SESSION_EXPIRED');
  fails(() => x.s.loginWithPassword(EMAIL, 'wrong-password'), 'LOGIN_FAILED');
  fails(() => x.s.loginWithPassword('nobody@example.test', PW), 'LOGIN_FAILED');
  assert.equal(x.s.setLocalCredential('admin1', 'admin', EMAIL, 'new-password-456').email, EMAIL);
  fails(() => x.s.loginWithPassword(EMAIL, PW), 'LOGIN_FAILED');
  assert.equal(x.s.loginWithPassword(EMAIL, 'new-password-456').user.handle, 'admin1');
});

test('로컬 이메일 인증: 잘못된 자격 증명과 정지 계정', () => {
  const x = setup();
  fails(() => x.s.setLocalCredential('admin1', 'admin', 'not-an-email', PW), 'INVALID');
  fails(() => x.s.setLocalCredential('admin1', 'admin', EMAIL, 'short'), 'INVALID');
  x.s.setLocalCredential('mia', 'contributor', 'mia@example.test', PW);
  x.s.suspend(x.admin, x.mia.id, { reason: 'test' });
  fails(() => x.s.loginWithPassword('mia@example.test', PW), 'SUSPENDED');
});

test('로컬 이메일 인증: 연속 실패 잠금과 시간 경과 후 해제', () => {
  const x = setup();
  x.s.setLocalCredential('admin1', 'admin', EMAIL, PW);
  for (let i = 0; i < 5; i++) fails(() => x.s.loginWithPassword(EMAIL, 'wrong-password'), 'LOGIN_FAILED');
  fails(() => x.s.loginWithPassword(EMAIL, PW), 'TOO_MANY_ATTEMPTS');
  x.tick(0.2);
  const ok = x.s.loginWithPassword(EMAIL, PW);
  assert.equal(ok.user.role, 'admin');
});

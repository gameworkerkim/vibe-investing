import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const migration = readdirSync(new URL('../migrations/', import.meta.url)).filter(f => f.endsWith('.sql')).sort().map(f => readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8')).join('\n');
const supabaseSql = readFileSync(new URL('../supabase/migrations/0001_login_logs.sql', import.meta.url), 'utf8');

test('D1 마이그레이션: 스키마, 인덱스, 추가 전용 트리거, 로컬 테이블 제외', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  db.exec(migration);
  const tables = (db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as { name: string }[]).map(r => r.name);
  for (const t of ['users', 'sources', 'articles', 'claims', 'article_versions', 'suggestions', 'evidence', 'appeals', 'reports', 'point_ledger', 'notifications', 'events', 'audit_log', 'partner_inquiries', 'lab_customers', 'lab_api_keys', 'lab_usage_daily']) assert.ok(tables.includes(t), t);
  assert.ok(!tables.includes('local_credentials'));
  assert.ok(!tables.includes('sessions'));
  const cols = (db.prepare('PRAGMA table_info(users)').all() as { name: string }[]).map(r => r.name);
  assert.ok(cols.includes('supabase_user_id'));
  assert.ok(cols.includes('email'));
  const idx = (db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all() as { name: string }[]).map(r => r.name);
  assert.ok(idx.includes('uq_users_supabase'));
  assert.ok(idx.includes('uq_open_suggestion'));
  assert.ok(idx.includes('uq_audit_prev'));
  assert.ok(idx.includes('uq_lab_customers_name'));
  assert.throws(() => db.prepare("INSERT INTO lab_api_keys(public_id,customer_id,environment,prefix,key_hash,label,scopes,created_by,created_at,expires_at) VALUES('key_x',1,'prod','p','h','l','[]',0,'2026-12-30T00:00:00.000Z','2027-01-30T00:00:00.000Z')").run(), /CHECK|FOREIGN/);
  assert.ok(tables.includes('_tx_assert'));
  db.prepare("INSERT INTO audit_log(actor_id,action,target,detail,prev_hash,hash,created_at) VALUES(0,'t','t','{}','genesis','h','2026-12-29T00:00:00.000Z')").run();
  assert.throws(() => db.prepare("UPDATE audit_log SET action='x'").run(), /append-only/);
  assert.throws(() => db.prepare('DELETE FROM audit_log').run(), /append-only/);
  db.close();
});

test('Supabase 마이그레이션: login_logs, RLS, 소유자 조회 정책, 정리 함수', () => {
  assert.match(supabaseSql, /create table if not exists public\.login_logs/i);
  assert.match(supabaseSql, /alter table public\.login_logs enable row level security/i);
  assert.match(supabaseSql, /revoke all on public\.login_logs from anon, authenticated/i);
  assert.match(supabaseSql, /create policy "login_logs_select_own"/i);
  assert.match(supabaseSql, /using \(user_id = auth\.uid\(\)\)/i);
  assert.match(supabaseSql, /cleanup_login_logs/);
  assert.doesNotMatch(supabaseSql, /create policy[^;]*for insert/i);
  assert.doesNotMatch(supabaseSql, /grant insert on public\.login_logs to (anon|authenticated)/i);
});

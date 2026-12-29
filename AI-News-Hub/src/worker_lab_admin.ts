/* Administrator side of the LLM Lab keys: issue, list and revoke. Only test
   keys can be issued until live data exists. The secret is returned once and
   only its SHA-256 hash is stored; the audit log records the key id, never the key. */
import { AppError, bad, plainText } from './rules.ts';
import type { AppUser, Row, WorkerEnv } from './worker_types.ts';
import { all, auditStmts, get, runBatch, withRetry } from './worker_domain.ts';
import { SCOPES, TIERS, type KeyRow, type Scope, keyPrefix, keyView, newSecret, publicId, sha256Hex } from './worker_lab.ts';

const DAY = 86400_000;
const KEY_SELECT = 'SELECT k.id,k.public_id,k.customer_id,k.environment,k.prefix,k.label,k.scopes,k.created_at,k.expires_at,k.revoked_at,k.last_used_at,c.public_id AS customer_public_id,c.name AS customer_name,c.tier,c.status AS customer_status FROM lab_api_keys k JOIN lab_customers c ON c.id=k.customer_id';
const view = (k: KeyRow, nowMs: number): Row => ({ ...keyView(k, nowMs), prefix: k.prefix, customer: { id: k.customer_public_id, name: k.customer_name, tier: k.tier, status: k.customer_status } });

export async function listLabKeys(env: WorkerEnv, nowMs: number): Promise<{ customers: Row[]; keys: Row[] }> {
  const [customers, keys] = await Promise.all([
    all(env, 'SELECT public_id AS id,name,tier,status,created_at FROM lab_customers ORDER BY lower(name)'),
    all<KeyRow>(env, `${KEY_SELECT} ORDER BY k.id DESC`),
  ]);
  return { customers, keys: keys.map(k => view(k, nowMs)) };
}

export async function createLabKey(env: WorkerEnv, actor: AppUser, b: Row, nowMs: number): Promise<Row> {
  const name = plainText(b.customer, '고객사 이름', 80), label = plainText(b.label ?? '기본 키', '키 라벨', 80);
  const environment = b.environment ?? 'test';
  if (environment !== 'test') throw bad('라이브 키는 아직 발급하지 않습니다. 지금은 시험 키만 만들 수 있습니다.');
  const scopes = Array.isArray(b.scopes) ? [...new Set(b.scopes)] : [];
  if (!scopes.length || scopes.some(s => !(SCOPES as readonly string[]).includes(s))) throw bad('권한은 feed:read, usage:read, keys:manage 등 정해진 값 중에서 하나 이상 골라 주세요.');
  const days = b.expires_in_days ?? 90;
  if (!Number.isSafeInteger(days) || days < 1 || days > 365) throw bad('유효 기간은 1일에서 365일 사이여야 합니다.');
  const tier = b.tier ?? 'up_to_10m';
  if (!(TIERS as readonly string[]).includes(tier)) throw bad('요금 구간 값을 확인해 주세요.');
  const nowIso = new Date(nowMs).toISOString(), expiresAt = new Date(nowMs + days * DAY).toISOString();
  let customer = await get(env, 'SELECT id,public_id,name FROM lab_customers WHERE lower(name)=?', name.toLowerCase());
  if (!customer) {
    await env.DB.prepare('INSERT OR IGNORE INTO lab_customers(public_id,name,tier,status,created_at) VALUES(?,?,?,?,?)').bind(publicId('cus'), name, tier, 'active', nowIso).run();
    customer = await get(env, 'SELECT id,public_id,name FROM lab_customers WHERE lower(name)=?', name.toLowerCase());
    if (!customer) throw new AppError(500, 'INTERNAL', '고객사를 저장하지 못했습니다.');
  }
  const secret = newSecret('test'), id = publicId('key'), hash = await sha256Hex(secret);
  await withRetry(async () => {
    const audits = await auditStmts(env, actor.id, [{ action: 'lab.key.create', target: `key:${id}`, detail: { customer: customer!.public_id, environment, scopes: scopes as Scope[], label, expires_at: expiresAt } }], nowIso);
    await runBatch(env, [
      { sql: 'INSERT INTO lab_api_keys(public_id,customer_id,environment,prefix,key_hash,label,scopes,created_by,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?)', params: [id, customer!.id, environment, keyPrefix(secret), hash, label, JSON.stringify(scopes), actor.id, nowIso, expiresAt] },
      ...audits,
    ]);
  });
  const row = await get<KeyRow>(env, `${KEY_SELECT} WHERE k.public_id=?`, id);
  if (!row) throw new AppError(500, 'INTERNAL', '키를 저장하지 못했습니다.');
  return { ...view(row, nowMs), secret };
}

export async function revokeLabKey(env: WorkerEnv, actor: AppUser, keyId: string, nowMs: number): Promise<Row> {
  const row = await get<KeyRow>(env, `${KEY_SELECT} WHERE k.public_id=?`, keyId);
  if (!row) throw new AppError(404, 'NOT_FOUND', '키를 찾을 수 없습니다.');
  if (row.revoked_at) throw new AppError(409, 'ALREADY_REVOKED', '이미 해지된 키입니다.');
  const nowIso = new Date(nowMs).toISOString();
  await withRetry(async () => {
    const audits = await auditStmts(env, actor.id, [{ action: 'lab.key.revoke', target: `key:${row.public_id}`, detail: { customer: row.customer_public_id, environment: row.environment } }], nowIso);
    await runBatch(env, [{ sql: 'UPDATE lab_api_keys SET revoked_at=? WHERE id=? AND revoked_at IS NULL', params: [nowIso, row.id] }, ...audits]);
  });
  const after = await get<KeyRow>(env, `${KEY_SELECT} WHERE k.public_id=?`, keyId);
  return view(after ?? { ...row, revoked_at: nowIso }, nowMs);
}
